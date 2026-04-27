export type Lang = 'es' | 'en' | 'fr';

export type StatusKey = 'critical' | 'damaged' | 'acceptable' | 'good' | 'excellent';

/** Claves de traducción que corresponden a etiquetas de estado */
export type StatusLabelKey =
  | 'statusCritical'
  | 'statusDamaged'
  | 'statusAcceptable'
  | 'statusGood'
  | 'statusExcellent';

/** Claves de traducción que corresponden a sub-etiquetas de estado */
export type StatusSubKey =
  | 'statusCriticalSub'
  | 'statusDamagedSub'
  | 'statusAcceptableSub'
  | 'statusGoodSub'
  | 'statusExcellentSub';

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
  photoUrl: string;
}

/** Resumen agregado de un pedido (para el Dashboard agrupado) */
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
