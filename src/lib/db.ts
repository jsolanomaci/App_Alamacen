import type { Settings, WarehouseRecord, OrderSummary } from './types';
import { generateId } from './utils';

class Database {
  private readonly RECORDS_KEY = 'wh_records';
  private readonly SETTINGS_KEY = 'wh_settings';

  private readonly defaultSettings: Settings = {
    language: 'es',
    emailRecipients: 'almacen@empresa.com',
    dealers: 'A,B,C,D',
  };

  // ── Configuración ───────────────────────────────────────────────────────

  getSettings(): Settings {
    try {
      const stored = localStorage.getItem(this.SETTINGS_KEY);
      return stored
        ? { ...this.defaultSettings, ...JSON.parse(stored) }
        : { ...this.defaultSettings };
    } catch {
      return { ...this.defaultSettings };
    }
  }

  saveSettings(settings: Settings): void {
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event('settings-updated'));
  }

  getDealers(): string[] {
    return this.getSettings()
      .dealers.split(',')
      .map((d) => d.trim())
      .filter(Boolean);
  }

  getEmailRecipients(): string[] {
    return this.getSettings()
      .emailRecipients.split(',')
      .map((e) => e.trim())
      .filter(Boolean);
  }

  // ── Registros ───────────────────────────────────────────────────────────

  getAllRecords(): WarehouseRecord[] {
    try {
      return JSON.parse(
        localStorage.getItem(this.RECORDS_KEY) ?? '[]'
      ) as WarehouseRecord[];
    } catch {
      return [];
    }
  }

  saveRecord(
    record: Omit<WarehouseRecord, 'id' | 'timestamp'>
  ): WarehouseRecord {
    const records = this.getAllRecords();
    const saved: WarehouseRecord = {
      ...record,
      id: generateId(),
      timestamp: new Date().toISOString(),
    };
    records.unshift(saved);
    localStorage.setItem(this.RECORDS_KEY, JSON.stringify(records));
    window.dispatchEvent(new Event('records-updated'));
    return saved;
  }

  deleteRecord(id: string): void {
    const records = this.getAllRecords().filter((r) => r.id !== id);
    localStorage.setItem(this.RECORDS_KEY, JSON.stringify(records));
    window.dispatchEvent(new Event('records-updated'));
  }

  clearAllRecords(): void {
    localStorage.removeItem(this.RECORDS_KEY);
    window.dispatchEvent(new Event('records-updated'));
  }

  getByOrderId(orderId: string): WarehouseRecord[] {
    return this.getAllRecords().filter((r) => r.orderId === orderId);
  }

  /**
   * Devuelve un resumen por pedido, ordenado por fecha de última pieza (desc).
   * Se usa en el Dashboard agrupado.
   */
  getOrderSummaries(): OrderSummary[] {
    const records = this.getAllRecords();

    // Agrupar por orderId
    const map = new Map<string, WarehouseRecord[]>();
    for (const r of records) {
      const group = map.get(r.orderId) ?? [];
      group.push(r);
      map.set(r.orderId, group);
    }

    const summaries: OrderSummary[] = [];
    for (const [orderId, group] of map) {
      // Operarios únicos (preserva orden de aparición)
      const operators = [...new Set(group.map((r) => r.operator))];

      // Estado más frecuente
      const statusCounts = group.reduce<Record<string, number>>((acc, r) => {
        acc[r.status] = (acc[r.status] ?? 0) + 1;
        return acc;
      }, {});
      const topStatus = (
        Object.entries(statusCounts).sort((a, b) => b[1] - a[1])[0][0]
      ) as WarehouseRecord['status'];
      const topStatusLabel =
        group.find((r) => r.status === topStatus)?.statusLabel ?? topStatus;

      // Fecha más reciente
      const lastDate = group
        .map((r) => r.date)
        .sort()
        .reverse()[0];

      summaries.push({
        orderId,
        dealer: group[0].dealer,
        pieceCount: group.length,
        operators,
        lastDate,
        topStatus,
        topStatusLabel,
        records: group,
      });
    }

    // Ordenar por fecha descendente
    return summaries.sort((a, b) => b.lastDate.localeCompare(a.lastDate));
  }

  // ── Exportación ─────────────────────────────────────────────────────────

  exportCSV(records: WarehouseRecord[]): void {
    const headers = [
      'ID',
      'Timestamp',
      'OrderID',
      'Dealer',
      'Operator',
      'Date',
      'Barcode',
      'Status',
      'PhotoURL',
    ];
    const rows = records.map((r) => [
      r.id,
      r.timestamp,
      r.orderId,
      r.dealer,
      r.operator,
      r.date,
      r.barcode,
      r.status,
      r.photoUrl ? '[IMAGE]' : '',
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `warehouse_records_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const DB = new Database();
