import type { Lang, WarehouseRecord } from './types';
import { DB } from './db';

interface EmailLabels {
  title: string;
  order: string;
  dealer: string;
  operator: string;
  date: string;
  barcode: string;
  status: string;
  note: string;
}

const EMAIL_LABELS: Record<Lang, EmailLabels> = {
  es: {
    title: 'Nuevo registro de pieza',
    order: 'Pedido',
    dealer: 'Dealer',
    operator: 'Operario',
    date: 'Fecha',
    barcode: 'Código',
    status: 'Estado',
    note: 'Ver el Dashboard para más detalles.',
  },
  en: {
    title: 'New part record',
    order: 'Order',
    dealer: 'Dealer',
    operator: 'Operator',
    date: 'Date',
    barcode: 'Barcode',
    status: 'Status',
    note: 'See the Dashboard for more details.',
  },
  fr: {
    title: 'Nouvel enregistrement pièce',
    order: 'Commande',
    dealer: 'Fournisseur',
    operator: 'Opérateur',
    date: 'Date',
    barcode: 'Code-Barres',
    status: 'État',
    note: 'Voir le tableau de bord pour plus de détails.',
  },
};

export const Email = {
  send(record: WarehouseRecord, lang: Lang = 'es'): void {
    const recipients = DB.getEmailRecipients();
    if (!recipients.length) return;

    const subject = encodeURIComponent(`[Almacén] Pedido ${record.orderId} — ${record.dealer}`);
    const body = encodeURIComponent(this._buildBody(record, lang));
    const mailto = `mailto:${recipients.join(',')}?subject=${subject}&body=${body}`;

    window.open(mailto, '_blank');
  },

  _buildBody(r: WarehouseRecord, lang: Lang): string {
    const l = EMAIL_LABELS[lang] ?? EMAIL_LABELS.es;
    return [
      l.title,
      '──────────────────',
      `${l.order}: ${r.orderId}`,
      `${l.dealer}: ${r.dealer}`,
      `${l.operator}: ${r.operator}`,
      `${l.date}: ${r.date}`,
      `${l.barcode}: ${r.barcode}`,
      `${l.status}: ${r.statusLabel}`,
      '──────────────────',
      l.note,
    ].join('\n');
  },
};
