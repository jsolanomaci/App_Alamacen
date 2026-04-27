import { useState, useEffect, useCallback } from 'react';
import { Download, Search, Trash2, ChevronDown, Users, Package, BarChart2, LogOut, RefreshCw, WifiOff } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { useAuth } from '../hooks/useAuth';
import { DB } from '../lib/db';
import type { OrderSummary, WarehouseRecord } from '../lib/types';
import { Toast } from '../components/Toast';
import { cn } from '../lib/utils';

// ── Fila acordeón ───────────────────────────────────────────────────────────
function OrderRow({ summary, isOpen, onToggle, onDelete, onExport, t }: {
  summary: OrderSummary; isOpen: boolean;
  onToggle: () => void; onDelete: (id: string) => void;
  onExport: (records: WarehouseRecord[]) => void;
  t: (k: any) => string;
}) {
  const clr: Record<string, string> = {
    critical: 'var(--s-critical)', damaged: 'var(--s-damaged)',
    acceptable: 'var(--s-acceptable)', good: 'var(--s-good)', excellent: 'var(--s-excellent)',
  };
  const badgeStyle = (s: string) => ({ backgroundColor: `${clr[s]}22`, color: clr[s], border: `1px solid ${clr[s]}44` });

  return (
    <div className={cn('order-accordion', isOpen && 'open')}>
      <button className="accordion-header" onClick={onToggle} type="button">
        <div className="accordion-main">
          <span className="order-badge">{summary.orderId}</span>
          <span className="accordion-dealer">{summary.dealer}</span>
        </div>
        <div className="accordion-meta">
          <span className="accordion-stat"><Package size={12} />{summary.pieceCount} {summary.pieceCount === 1 ? t('confirmResetPieces') : t('confirmResetPiecesPlural')}</span>
          <span className="accordion-stat"><Users size={12} />{summary.operators.length}</span>
          <span className="status-badge" style={badgeStyle(summary.topStatus)}>{summary.topStatusLabel}</span>
          <span className="accordion-date">{summary.lastDate}</span>
          <ChevronDown size={14} className="accordion-arrow" />
        </div>
      </button>

      {isOpen && (
        <div className="accordion-body">
          <div className="accordion-operators"><Users size={12} style={{ color: 'var(--text-2)' }} /><span>{summary.operators.join(', ')}</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>{t('colBarcode')}</th><th>{t('colOperator')}</th><th>{t('colDate')}</th>
                <th>{t('colStatus')}</th><th>{t('colPhoto')}</th><th></th>
              </tr></thead>
              <tbody>
                {summary.records.map(r => (
                  <tr key={r.id} className={r.syncStatus === 'pending' ? 'row-pending' : ''}>
                    <td className="barcode-cell">{r.barcode}</td>
                    <td>{r.operator}</td>
                    <td>{r.date}</td>
                    <td><span className="status-badge" style={badgeStyle(r.status)}>{r.statusLabel}</span></td>
                    <td>{r.photoUrl && !r.photoUrl.startsWith('data:') && (
                      <img src={r.photoUrl} alt={t('colPhoto')} className="thumb" onClick={() => window.open(r.photoUrl, '_blank')} />
                    )}{r.syncStatus === 'pending' && <WifiOff size={13} style={{ color: 'var(--s-acceptable)' }} />}</td>
                    <td><button className="del-btn" onClick={() => onDelete(r.id)}><Trash2 size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="accordion-footer">
            <button className="export-btn" onClick={() => onExport(summary.records)}><Download size={13} /><span>{t('dashExportOrder')}</span></button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Dashboard principal ─────────────────────────────────────────────────────
export function Dashboard() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();

  const [summaries, setSummaries] = useState<OrderSummary[]>([]);
  const [search, setSearch]       = useState('');
  const [openOrders, setOpenOrders] = useState<Set<string>>(new Set());
  const [loading, setLoading]     = useState(true);
  const [syncing, setSyncing]     = useState(false);
  const [pendingCount, setPendingCount] = useState(DB.getPendingCount());
  const [toast, setToast]         = useState<{ msg: string; type: 'success' | 'error' | 'warning' } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await DB.getOrderSummaries();
      setSummaries(data);
    } catch (err: any) {
      setToast({ msg: err.message ?? 'Error cargando datos', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const onUpdate = () => { loadData(); setPendingCount(DB.getPendingCount()); };
    window.addEventListener('records-updated', onUpdate);
    window.addEventListener('pending-updated', () => setPendingCount(DB.getPendingCount()));
    return () => {
      window.removeEventListener('records-updated', onUpdate);
      window.removeEventListener('pending-updated', () => setPendingCount(DB.getPendingCount()));
    };
  }, [loadData]);

  const filtered = summaries.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return s.orderId.toLowerCase().includes(q) || s.dealer.toLowerCase().includes(q) ||
      s.operators.some(op => op.toLowerCase().includes(q));
  });

  const totalPieces = summaries.reduce((n, s) => n + s.pieceCount, 0);
  const topStatusLabel = summaries.length
    ? (() => { const c: Record<string, number> = {}; for (const s of summaries) c[s.topStatusLabel] = (c[s.topStatusLabel] ?? 0) + s.pieceCount; return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; })()
    : '—';

  const toggleOrder = (id: string) => setOpenOrders(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try { await DB.deleteRecord(id); setToast({ msg: t('btnDelete'), type: 'success' }); }
    catch (err: any) { setToast({ msg: err.message, type: 'error' }); }
  };

  const handleSync = async () => {
    setSyncing(true);
    try { await DB.syncPendingRecords(); setToast({ msg: 'Sincronización completada', type: 'success' }); }
    catch { setToast({ msg: 'Error al sincronizar', type: 'error' }); }
    finally { setSyncing(false); }
  };

  return (
    <div className="dash-content">
      <div className="dash-hero">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 className="dash-title">{t('dashTitle')}</h1>
            <p className="dash-subtitle">{filtered.length} {t('dashOrders').toLowerCase()}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {pendingCount > 0 && (
              <button className="sync-btn" onClick={handleSync} disabled={syncing} title="Sincronizar registros pendientes">
                <WifiOff size={13} />
                <span>{pendingCount} pendiente{pendingCount > 1 ? 's' : ''}</span>
                <RefreshCw size={12} className={syncing ? 'spin' : ''} />
              </button>
            )}
            <div className="admin-badge">{user?.email}</div>
            <button className="logout-btn" onClick={signOut} title="Cerrar sesión"><LogOut size={14} /></button>
          </div>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card"><div className="stat-value">{summaries.length}</div><div className="stat-label">{t('dashOrders')}</div></div>
        <div className="stat-card"><div className="stat-value">{totalPieces}</div><div className="stat-label">{t('dashParts')}</div></div>
        <div className="stat-card"><div className="stat-value" style={{ fontSize: 15, lineHeight: 1.4 }}>{topStatusLabel}</div><div className="stat-label">{t('dashMostFrequent')}</div></div>
      </div>

      <div className="controls-row">
        <div className="search-wrap">
          <Search size={14} className="search-icon" />
          <input type="text" className="search-input" placeholder={t('dashFilterPlaceholder')} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="export-btn" onClick={() => DB.getAllRecords().then(r => DB.exportCSV(r))}><Download size={14} /><span>{t('dashExportCSV')}</span></button>
      </div>

      {loading ? (
        <div className="no-data"><RefreshCw size={32} className="spin" style={{ color: 'var(--accent)' }} /></div>
      ) : filtered.length === 0 ? (
        <div className="no-data"><BarChart2 size={40} strokeWidth={1.5} /><span className="no-data-text">{t('dashNoData')}</span></div>
      ) : (
        <div className="orders-list">
          {filtered.map(s => (
            <OrderRow key={s.orderId} summary={s} isOpen={openOrders.has(s.orderId)}
              onToggle={() => toggleOrder(s.orderId)} onDelete={handleDelete}
              onExport={records => DB.exportCSV(records)} t={t} />
          ))}
        </div>
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
