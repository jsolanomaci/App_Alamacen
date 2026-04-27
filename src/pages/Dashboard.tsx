import { useState, useEffect } from 'react';
import { Download, Search, Trash2, ChevronDown, Users, Package, BarChart2 } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { DB } from '../lib/db';
import type { OrderSummary, WarehouseRecord } from '../lib/types';
import { Toast } from '../components/Toast';
import { cn } from '../lib/utils';

// ── Subcomponente: fila de acordeón por pedido ──────────────────────────────
interface OrderRowProps {
  summary: OrderSummary;
  isOpen: boolean;
  onToggle: () => void;
  onDelete: (id: string) => void;
  onExport: (records: WarehouseRecord[]) => void;
  t: (key: any) => string;
}

function OrderRow({ summary, isOpen, onToggle, onDelete, onExport, t }: OrderRowProps) {
  const statusColors: Record<string, string> = {
    critical:   'var(--s-critical)',
    damaged:    'var(--s-damaged)',
    acceptable: 'var(--s-acceptable)',
    good:       'var(--s-good)',
    excellent:  'var(--s-excellent)',
  };

  return (
    <div className={cn('order-accordion', isOpen && 'open')}>
      {/* Cabecera del pedido (siempre visible) */}
      <button className="accordion-header" onClick={onToggle} type="button">
        <div className="accordion-main">
          <span className="order-badge">{summary.orderId}</span>
          <span className="accordion-dealer">{summary.dealer}</span>
        </div>
        <div className="accordion-meta">
          <span className="accordion-stat">
            <Package size={12} />
            {summary.pieceCount} {summary.pieceCount === 1 ? t('confirmResetPieces') : t('confirmResetPiecesPlural')}
          </span>
          <span className="accordion-stat">
            <Users size={12} />
            {summary.operators.length}
          </span>
          <span
            className="status-badge"
            style={{ backgroundColor: `${statusColors[summary.topStatus]}22`, color: statusColors[summary.topStatus], border: `1px solid ${statusColors[summary.topStatus]}44` }}
          >
            {summary.topStatusLabel}
          </span>
          <span className="accordion-date">{summary.lastDate}</span>
          <ChevronDown size={14} className="accordion-arrow" />
        </div>
      </button>

      {/* Detalle expandido — tabla de piezas */}
      {isOpen && (
        <div className="accordion-body">
          <div className="accordion-operators">
            <Users size={12} style={{ color: 'var(--text-2)' }} />
            <span>{summary.operators.join(', ')}</span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('colBarcode')}</th>
                  <th>{t('colOperator')}</th>
                  <th>{t('colDate')}</th>
                  <th>{t('colStatus')}</th>
                  <th>{t('colPhoto')}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {summary.records.map(r => (
                  <tr key={r.id}>
                    <td className="barcode-cell">{r.barcode}</td>
                    <td>{r.operator}</td>
                    <td>{r.date}</td>
                    <td>
                      <span
                        className="status-badge"
                        style={{ backgroundColor: `${statusColors[r.status]}22`, color: statusColors[r.status], border: `1px solid ${statusColors[r.status]}44` }}
                      >
                        {r.statusLabel}
                      </span>
                    </td>
                    <td>
                      {r.photoUrl && (
                        <img
                          src={r.photoUrl}
                          alt={t('colPhoto')}
                          className="thumb"
                          onClick={() => window.open(r.photoUrl, '_blank')}
                        />
                      )}
                    </td>
                    <td>
                      <button className="del-btn" onClick={() => onDelete(r.id)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="accordion-footer">
            <button className="export-btn" onClick={() => onExport(summary.records)}>
              <Download size={13} />
              <span>{t('dashExportOrder')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Componente principal Dashboard ──────────────────────────────────────────
export function Dashboard() {
  const { t } = useTranslation();

  const [summaries, setSummaries] = useState<OrderSummary[]>([]);
  const [search, setSearch]       = useState('');
  const [openOrders, setOpenOrders] = useState<Set<string>>(new Set());
  const [toast, setToast]         = useState<{ msg: string; type: 'success' | 'error' | 'warning' } | null>(null);

  const loadData = () => setSummaries(DB.getOrderSummaries());

  useEffect(() => {
    loadData();
    window.addEventListener('records-updated', loadData);
    return () => window.removeEventListener('records-updated', loadData);
  }, []);

  // Filtrar por búsqueda (orderId o dealer)
  const filtered = summaries.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.orderId.toLowerCase().includes(q) ||
      s.dealer.toLowerCase().includes(q) ||
      s.operators.some(op => op.toLowerCase().includes(q))
    );
  });

  // Totales para las estadísticas
  const totalPieces     = summaries.reduce((n, s) => n + s.pieceCount, 0);
  const topStatusLabel  = summaries.length
    ? (() => {
        const counts: Record<string, number> = {};
        for (const s of summaries) counts[s.topStatusLabel] = (counts[s.topStatusLabel] ?? 0) + s.pieceCount;
        return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      })()
    : '—';

  const toggleOrder = (orderId: string) => {
    setOpenOrders(prev => {
      const next = new Set(prev);
      next.has(orderId) ? next.delete(orderId) : next.add(orderId);
      return next;
    });
  };

  const handleDelete = (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      DB.deleteRecord(id);
      setToast({ msg: t('btnDelete'), type: 'success' });
    }
  };

  const handleExport = (records: WarehouseRecord[]) => DB.exportCSV(records);
  const handleExportAll = () => DB.exportCSV(DB.getAllRecords());

  return (
    <div className="dash-content">

      {/* Hero */}
      <div className="dash-hero">
        <h1 className="dash-title">{t('dashTitle')}</h1>
        <p className="dash-subtitle">{filtered.length} {t('dashOrders').toLowerCase()}</p>
      </div>

      {/* Estadísticas */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{summaries.length}</div>
          <div className="stat-label">{t('dashOrders')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalPieces}</div>
          <div className="stat-label">{t('dashParts')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ fontSize: 15, lineHeight: 1.4 }}>{topStatusLabel}</div>
          <div className="stat-label">{t('dashMostFrequent')}</div>
        </div>
      </div>

      {/* Controles */}
      <div className="controls-row">
        <div className="search-wrap">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder={t('dashFilterPlaceholder')}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="export-btn" onClick={handleExportAll}>
          <Download size={14} />
          <span>{t('dashExportCSV')}</span>
        </button>
      </div>

      {/* Lista de pedidos con acordeón */}
      {filtered.length === 0 ? (
        <div className="no-data">
          <BarChart2 size={40} strokeWidth={1.5} />
          <span className="no-data-text">{t('dashNoData')}</span>
        </div>
      ) : (
        <div className="orders-list">
          {filtered.map(summary => (
            <OrderRow
              key={summary.orderId}
              summary={summary}
              isOpen={openOrders.has(summary.orderId)}
              onToggle={() => toggleOrder(summary.orderId)}
              onDelete={handleDelete}
              onExport={handleExport}
              t={t}
            />
          ))}
        </div>
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
