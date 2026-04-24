// ── TAW App · db.js  (compiled from src/db.ts) ───────────────────────────────
// Source of truth: TAW app/src/db.ts

const DB = {
  RECORDS_KEY: 'wh_records',
  SETTINGS_KEY: 'wh_settings',

  defaultSettings: {
    language: 'es',
    emailRecipients: 'almacen@empresa.com',
    dealers: 'A,B,C,D',
  },

  // ── Settings ────────────────────────────────────────────────────────────────

  getSettings() {
    try {
      const stored = localStorage.getItem(this.SETTINGS_KEY);
      return stored
        ? { ...this.defaultSettings, ...JSON.parse(stored) }
        : { ...this.defaultSettings };
    } catch {
      return { ...this.defaultSettings };
    }
  },

  saveSettings(settings) {
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
  },

  getDealers() {
    return this.getSettings().dealers.split(',').map(d => d.trim()).filter(Boolean);
  },

  getEmailRecipients() {
    return this.getSettings().emailRecipients.split(',').map(e => e.trim()).filter(Boolean);
  },

  // ── Records ─────────────────────────────────────────────────────────────────

  getAllRecords() {
    try {
      return JSON.parse(localStorage.getItem(this.RECORDS_KEY) ?? '[]');
    } catch {
      return [];
    }
  },

  saveRecord(record) {
    const records = this.getAllRecords();
    const saved = {
      ...record,
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      timestamp: new Date().toISOString(),
    };
    records.unshift(saved);
    localStorage.setItem(this.RECORDS_KEY, JSON.stringify(records));
    return saved;
  },

  deleteRecord(id) {
    const records = this.getAllRecords().filter(r => r.id !== id);
    localStorage.setItem(this.RECORDS_KEY, JSON.stringify(records));
  },

  clearAllRecords() {
    localStorage.removeItem(this.RECORDS_KEY);
  },

  getByOrderId(orderId) {
    return this.getAllRecords().filter(r => r.orderId === orderId);
  },

  // ── CSV Export ───────────────────────────────────────────────────────────────

  exportCSV(records) {
    const headers = ['ID', 'Timestamp', 'OrderID', 'Dealer', 'Operator', 'Date', 'Barcode', 'Status', 'PhotoURL'];
    const rows = records.map(r => [
      r.id, r.timestamp, r.orderId, r.dealer, r.operator,
      r.date, r.barcode, r.status, r.photoUrl ? '[IMAGE]' : '',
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
  },
};
