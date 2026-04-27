import { useState, useEffect } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { DB } from '../lib/db';
import type { WarehouseRecord } from '../lib/types';
import { Toast } from '../components/Toast';

export function Dashboard() {
  const { t } = useTranslation();
  const [records, setRecords] = useState<WarehouseRecord[]>([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'warning' } | null>(null);

  const loadRecords = () => setRecords(DB.getAllRecords());

  useEffect(() => {
    loadRecords();
    window.addEventListener('records-updated', loadRecords);
    return () => window.removeEventListener('records-updated', loadRecords);
  }, []);

  const uniqueOrders = Array.from(new Set(records.map(r => r.orderId)));
  const filteredRecords = records.filter(r => {
    const matchFilter = filter ? r.orderId === filter : true;
    const matchSearch = search ? r.orderId.toLowerCase().includes(search.toLowerCase()) || r.barcode.toLowerCase().includes(search.toLowerCase()) : true;
    return matchFilter && matchSearch;
  });

  const handleDelete = (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      DB.deleteRecord(id);
      setToast({ msg: 'Registro eliminado', type: 'success' });
    }
  };

  const handleExport = () => {
    DB.exportCSV(filteredRecords);
  };

  const getTopStatus = () => {
    if (!records.length) return '—';
    const counts = records.reduce((acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    const topLabel = records.find(r => r.status === top)?.statusLabel;
    return topLabel || '—';
  };

  return (
    <div className="dash-content">
      <div className="dash-hero">
        <h1 className="dash-title">{t('dashTitle')}</h1>
        <p className="dash-subtitle">{filteredRecords.length} registros encontrados</p>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{uniqueOrders.length}</div>
          <div className="stat-label">{t('colOrderId')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{records.length}</div>
          <div className="stat-label">Piezas</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ fontSize: 16, lineHeight: 1.4 }}>{getTopStatus()}</div>
          <div className="stat-label">Estado más frecuente</div>
        </div>
      </div>

      <div className="controls-row">
        <input
          type="text"
          className="search-input"
          placeholder={t('dashFilterPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="filter-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">{t('dashAll')}</option>
          {uniqueOrders.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <button className="export-btn" onClick={handleExport}>
          <Download size={14} />
          <span>{t('dashExportCSV')}</span>
        </button>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="no-data">
          <Search size={40} strokeWidth={1.5} />
          <span className="no-data-text">{t('dashNoData')}</span>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('colOrderId')}</th>
                <th>{t('colDealer')}</th>
                <th>{t('colOperator')}</th>
                <th>{t('colDate')}</th>
                <th>{t('colBarcode')}</th>
                <th>{t('colStatus')}</th>
                <th>{t('colPhoto')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map(r => (
                <tr key={r.id}>
                  <td><span className="order-badge">{r.orderId}</span></td>
                  <td>{r.dealer}</td>
                  <td>{r.operator}</td>
                  <td>{r.date}</td>
                  <td className="barcode-cell">{r.barcode}</td>
                  <td>
                    <span className="status-badge" style={{ backgroundColor: `var(--s-${r.status})`, color: '#000' }}>
                      {r.statusLabel}
                    </span>
                  </td>
                  <td>
                    {r.photoUrl && (
                      <img src={r.photoUrl} alt="Foto" className="thumb" onClick={() => window.open(r.photoUrl, '_blank')} />
                    )}
                  </td>
                  <td>
                    <button className="del-btn" onClick={() => handleDelete(r.id)}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
