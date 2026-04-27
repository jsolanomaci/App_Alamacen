export type Lang = 'es' | 'en' | 'fr';

export type StatusKey = 'critical' | 'damaged' | 'acceptable' | 'good' | 'excellent';

export type StatusLabelKey =
  | 'statusCritical'
  | 'statusDamaged'
  | 'statusAcceptable'
  | 'statusGood'
  | 'statusExcellent';

export type StatusSubKey =
  | 'statusCriticalSub'
  | 'statusDamagedSub'
  | 'statusAcceptableSub'
  | 'statusGoodSub'
  | 'statusExcellentSub';

export type ToastType = 'success' | 'error' | 'warning';

/** Estado de sincronización con Supabase */
export type SyncStatus = 'synced' | 'pending' | 'error';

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
  photoUrl: string;
  syncStatus: SyncStatus;
}

/** Item en la cola offline (localStorage) — la foto se guarda como base64 */
export interface PendingItem {
  id: string;
  timestamp: string;
  orderId: string;
  dealer: string;
  operator: string;
  date: string;
  barcode: string;
  status: StatusKey;
  statusLabel: string;
  photoBase64: string;
}

/** Resumen agregado de un pedido para el Dashboard agrupado */
export interface OrderSummary {
  orderId: string;
  dealer: string;
  pieceCount: number;
  operators: string[];
  lastDate: string;
  topStatus: StatusKey;
  topStatusLabel: string;
  records: WarehouseRecord[];
}
