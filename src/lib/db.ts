import type { Settings, WarehouseRecord } from './types';
import { generateId } from './utils';

class Database {
  private RECORDS_KEY = 'wh_records';
  private SETTINGS_KEY = 'wh_settings';

  private defaultSettings: Settings = {
    language: 'es',
    emailRecipients: 'almacen@empresa.com',
    dealers: 'A,B,C,D',
  };

  getSettings(): Settings {
    try {
      const stored = localStorage.getItem(this.SETTINGS_KEY);
      return stored ? { ...this.defaultSettings, ...JSON.parse(stored) } : { ...this.defaultSettings };
    } catch {
      return { ...this.defaultSettings };
    }
  }

  saveSettings(settings: Settings): void {
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event('settings-updated'));
  }

  getDealers(): string[] {
    const s = this.getSettings();
    return s.dealers.split(',').map((d) => d.trim()).filter(Boolean);
  }

  getEmailRecipients(): string[] {
    const s = this.getSettings();
    return s.emailRecipients.split(',').map((e) => e.trim()).filter(Boolean);
  }

  getAllRecords(): WarehouseRecord[] {
    try {
      return JSON.parse(localStorage.getItem(this.RECORDS_KEY) ?? '[]') as WarehouseRecord[];
    } catch {
      return [];
    }
  }

  saveRecord(record: Omit<WarehouseRecord, 'id' | 'timestamp'>): WarehouseRecord {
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

  exportCSV(records: WarehouseRecord[]): void {
    const headers = ['ID', 'Timestamp', 'OrderID', 'Dealer', 'Operator', 'Date', 'Barcode', 'Status', 'PhotoURL'];
    const rows = records.map((r) => [
      r.id, r.timestamp, r.orderId, r.dealer, r.operator,
      r.date, r.barcode, r.status, r.photoUrl ? '[IMAGE]' : '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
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
