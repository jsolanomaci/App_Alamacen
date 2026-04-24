// ── Shared domain types ──────────────────────────────────────────────────────

export type Lang = 'es' | 'en' | 'fr';

export type StatusKey = 'critical' | 'damaged' | 'acceptable' | 'good' | 'excellent';

export type ToastType = 'success' | 'error' | 'warning';

export interface Settings {
  language: Lang;
  emailRecipients: string;
  dealers: string;
}

export interface WarehouseRecord {
  id: string;
  timestamp: string;
  orderId: string;
  dealer: string;
  operator: string;
  date: string;
  barcode: string;
  status: StatusKey;
  statusLabel: string;
  statusEmoji?: string;
  photoUrl: string;
}

export interface StatusConfig {
  color: string;
  labelKey: string;
  subKey: string;
}
