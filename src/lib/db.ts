import type { Settings, WarehouseRecord, OrderSummary, PendingItem, StatusKey } from './types';
import { supabase } from './supabase';
import { uploadPhoto } from './storage';
import { generateId } from './utils';

// ── Tipo de fila en Supabase (snake_case) ───────────────────────────────────
interface DBRow {
  id: string;
  timestamp: string;
  order_id: string;
  dealer: string;
  operator: string;
  date: string;
  barcode: string;
  status: string;
  status_label: string;
  photo_url: string;
}

function rowToRecord(row: DBRow): WarehouseRecord {
  return {
    id: row.id,
    timestamp: row.timestamp,
    orderId: row.order_id,
    dealer: row.dealer,
    operator: row.operator,
    date: row.date,
    barcode: row.barcode,
    status: row.status as StatusKey,
    statusLabel: row.status_label,
    photoUrl: row.photo_url ?? '',
    syncStatus: 'synced',
  };
}

function recordToRow(r: WarehouseRecord): Omit<DBRow, never> {
  return {
    id: r.id,
    timestamp: r.timestamp,
    order_id: r.orderId,
    dealer: r.dealer,
    operator: r.operator,
    date: r.date,
    barcode: r.barcode,
    status: r.status,
    status_label: r.statusLabel,
    photo_url: r.photoUrl,
  };
}

// ── Clase principal ─────────────────────────────────────────────────────────
class Database {
  private readonly SETTINGS_KEY  = 'wh_settings';
  private readonly PENDING_KEY   = 'wh_pending_queue';

  private readonly defaultSettings: Settings = {
    language: 'es',
    emailRecipients: 'almacen@empresa.com',
    dealers: 'A,B,C,D',
  };

  constructor() {
    // Sincronizar automáticamente cuando el dispositivo recupere conexión
    window.addEventListener('online', () => {
      this.syncPendingRecords().catch(console.warn);
    });
  }

  // ── Configuración (localStorage, siempre sync) ──────────────────────────

  getSettings(): Settings {
    try {
      const stored = localStorage.getItem(this.SETTINGS_KEY);
      return stored ? { ...this.defaultSettings, ...JSON.parse(stored) } : { ...this.defaultSettings };
    } catch { return { ...this.defaultSettings }; }
  }

  saveSettings(settings: Settings): void {
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event('settings-updated'));
  }

  getDealers(): string[] {
    return this.getSettings().dealers.split(',').map(d => d.trim()).filter(Boolean);
  }

  getEmailRecipients(): string[] {
    return this.getSettings().emailRecipients.split(',').map(e => e.trim()).filter(Boolean);
  }

  // ── Cola offline ────────────────────────────────────────────────────────

  getPendingQueue(): PendingItem[] {
    try {
      return JSON.parse(localStorage.getItem(this.PENDING_KEY) ?? '[]') as PendingItem[];
    } catch { return []; }
  }

  getPendingCount(): number {
    return this.getPendingQueue().length;
  }

  private savePendingQueue(queue: PendingItem[]): void {
    localStorage.setItem(this.PENDING_KEY, JSON.stringify(queue));
    window.dispatchEvent(new Event('pending-updated'));
  }

  private addToPendingQueue(item: PendingItem): void {
    const queue = this.getPendingQueue();
    queue.unshift(item);
    this.savePendingQueue(queue);
  }

  private removeFromPendingQueue(id: string): void {
    const queue = this.getPendingQueue().filter(p => p.id !== id);
    this.savePendingQueue(queue);
  }

  // ── Guardar registro (online → Supabase / offline → cola) ──────────────

  async saveRecord(
    data: Omit<WarehouseRecord, 'id' | 'timestamp' | 'syncStatus'>
  ): Promise<WarehouseRecord> {
    const id        = generateId();
    const timestamp = new Date().toISOString();

    if (!navigator.onLine) {
      // Guardar en cola offline con la foto como base64
      const pending: PendingItem = {
        id, timestamp,
        orderId:     data.orderId,
        dealer:      data.dealer,
        operator:    data.operator,
        date:        data.date,
        barcode:     data.barcode,
        status:      data.status,
        statusLabel: data.statusLabel,
        photoBase64: data.photoUrl,   // base64 mientras está offline
      };
      this.addToPendingQueue(pending);
      window.dispatchEvent(new Event('records-updated'));
      return { ...data, id, timestamp, syncStatus: 'pending' };
    }

    try {
      // 1. Subir foto a Storage
      let photoUrl = '';
      if (data.photoUrl) {
        photoUrl = await uploadPhoto(data.photoUrl, id);
      }

      // 2. Insertar en Supabase
      const record: WarehouseRecord = { ...data, id, timestamp, photoUrl, syncStatus: 'synced' };
      const { error } = await supabase
        .from('warehouse_records')
        .insert(recordToRow(record));

      if (error) throw error;

      window.dispatchEvent(new Event('records-updated'));
      return record;
    } catch (err) {
      // Si falla aunque haya conexión → guardar en cola igualmente
      console.warn('[DB] saveRecord falló, guardando en cola:', err);
      const pending: PendingItem = {
        id, timestamp,
        orderId: data.orderId, dealer: data.dealer, operator: data.operator,
        date: data.date, barcode: data.barcode,
        status: data.status, statusLabel: data.statusLabel,
        photoBase64: data.photoUrl,
      };
      this.addToPendingQueue(pending);
      window.dispatchEvent(new Event('records-updated'));
      return { ...data, id, timestamp, syncStatus: 'error' };
    }
  }

  // ── Sincronizar cola cuando hay conexión ────────────────────────────────

  async syncPendingRecords(): Promise<void> {
    const queue = this.getPendingQueue();
    if (!queue.length) return;

    for (const item of queue) {
      try {
        let photoUrl = '';
        if (item.photoBase64) {
          photoUrl = await uploadPhoto(item.photoBase64, item.id);
        }

        const record: WarehouseRecord = {
          id:          item.id,
          timestamp:   item.timestamp,
          orderId:     item.orderId,
          dealer:      item.dealer,
          operator:    item.operator,
          date:        item.date,
          barcode:     item.barcode,
          status:      item.status,
          statusLabel: item.statusLabel,
          photoUrl,
          syncStatus:  'synced',
        };

        const { error } = await supabase
          .from('warehouse_records')
          .insert(recordToRow(record));

        if (error) throw error;
        this.removeFromPendingQueue(item.id);
      } catch (err) {
        console.warn(`[DB] No se pudo sincronizar ${item.id}:`, err);
        // Dejar en cola para el próximo intento
      }
    }

    window.dispatchEvent(new Event('records-updated'));
    window.dispatchEvent(new Event('pending-updated'));
  }

  // ── Leer registros (Supabase + cola offline) ────────────────────────────

  async getAllRecords(): Promise<WarehouseRecord[]> {
    const pending = this.getPendingQueue().map(p => ({
      id: p.id, timestamp: p.timestamp, orderId: p.orderId,
      dealer: p.dealer, operator: p.operator, date: p.date,
      barcode: p.barcode, status: p.status, statusLabel: p.statusLabel,
      photoUrl: p.photoBase64, syncStatus: 'pending' as const,
    }));

    try {
      const { data, error } = await supabase
        .from('warehouse_records')
        .select('*')
        .order('timestamp', { ascending: false });

      if (error) throw error;
      const synced = (data as DBRow[]).map(rowToRecord);
      return [...pending, ...synced];
    } catch {
      // Sin conexión → devolver solo la cola
      return pending;
    }
  }

  async getByOrderId(orderId: string): Promise<WarehouseRecord[]> {
    const all = await this.getAllRecords();
    return all.filter(r => r.orderId === orderId);
  }

  async getOrderSummaries(): Promise<OrderSummary[]> {
    const records = await this.getAllRecords();
    const map = new Map<string, WarehouseRecord[]>();

    for (const r of records) {
      const group = map.get(r.orderId) ?? [];
      group.push(r);
      map.set(r.orderId, group);
    }

    const summaries: OrderSummary[] = [];
    for (const [orderId, group] of map) {
      const operators = [...new Set(group.map(r => r.operator))];
      const counts = group.reduce<Record<string, number>>((acc, r) => {
        acc[r.status] = (acc[r.status] ?? 0) + 1;
        return acc;
      }, {});
      const topStatus = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] as StatusKey;
      const topStatusLabel = group.find(r => r.status === topStatus)?.statusLabel ?? topStatus;
      const lastDate = group.map(r => r.date).sort().reverse()[0];
      summaries.push({ orderId, dealer: group[0].dealer, pieceCount: group.length, operators, lastDate, topStatus, topStatusLabel, records: group });
    }

    return summaries.sort((a, b) => b.lastDate.localeCompare(a.lastDate));
  }

  // ── Eliminar ────────────────────────────────────────────────────────────

  async deleteRecord(id: string): Promise<void> {
    const { error } = await supabase.from('warehouse_records').delete().eq('id', id);
    if (error) throw error;
    window.dispatchEvent(new Event('records-updated'));
  }

  async clearAllRecords(): Promise<void> {
    await supabase.from('warehouse_records').delete().neq('id', '');
    localStorage.removeItem(this.PENDING_KEY);
    window.dispatchEvent(new Event('records-updated'));
    window.dispatchEvent(new Event('pending-updated'));
  }

  // ── Exportar CSV (sync, datos ya cargados) ──────────────────────────────

  exportCSV(records: WarehouseRecord[]): void {
    const headers = ['ID', 'Timestamp', 'OrderID', 'Dealer', 'Operator', 'Date', 'Barcode', 'Status', 'SyncStatus', 'PhotoURL'];
    const rows = records.map(r => [
      r.id, r.timestamp, r.orderId, r.dealer, r.operator,
      r.date, r.barcode, r.status, r.syncStatus, r.photoUrl ? '[IMAGE]' : '',
    ]);
    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `warehouse_records_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const DB = new Database();
