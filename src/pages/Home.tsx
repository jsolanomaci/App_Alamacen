import { useState } from 'react';
import { Camera, ChevronDown, CheckCircle2, ScanLine, FileText, Package, User } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { DB } from '../lib/db';
import { Email } from '../lib/email';
import type { StatusKey, ToastType } from '../lib/types';
import { compressImage, todayISO } from '../lib/utils';
import { StatusButton } from '../components/StatusButton';
import { ScannerModal } from '../components/ScannerModal';
import { Toast } from '../components/Toast';

export function Home() {
  const { t, lang } = useTranslation();
  
  const [orderId, setOrderId] = useState('');
  const [dealer, setDealer] = useState('');
  const [operator, setOperator] = useState('');
  const [date, setDate] = useState(todayISO());
  const [barcode, setBarcode] = useState('');
  const [status, setStatus] = useState<StatusKey | ''>('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  
  const [manualOpen, setManualOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: ToastType } | null>(null);
  const [resetDialogVisible, setResetDialogVisible] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const dealers = DB.getDealers();

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setPhotoDataUrl(compressed);
      setErrors(prev => ({ ...prev, photo: '' }));
    } catch (error) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPhotoDataUrl(ev.target?.result as string);
        setErrors(prev => ({ ...prev, photo: '' }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!orderId.trim()) newErrors.orderId = t('errorOrderId');
    if (!dealer) newErrors.dealer = t('errorDealer');
    if (!operator.trim()) newErrors.operator = t('errorOperator');
    if (!barcode.trim()) newErrors.barcode = t('errorBarcode');
    if (!status) newErrors.status = t('errorStatus');
    if (!photoDataUrl) newErrors.photo = t('errorPhoto');
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setToast({ msg: t('toastError'), type: 'error' });
      return;
    }

    const record = DB.saveRecord({
      orderId: orderId.trim(),
      dealer,
      operator: operator.trim(),
      date: date || todayISO(),
      barcode: barcode.trim(),
      status: status as StatusKey,
      statusLabel: t(`status${status.charAt(0).toUpperCase() + status.slice(1)}` as any),
      photoUrl: photoDataUrl,
    });

    setToast({ msg: t('toastSuccess'), type: 'success' });
    try { Email.send(record, lang); } catch (err) { console.warn(err); }
    setTimeout(() => setResetDialogVisible(true), 600);
  };

  const resetForm = (sameOrder: boolean) => {
    setBarcode('');
    setStatus('');
    setPhotoDataUrl('');
    setErrors({});
    setResetDialogVisible(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    if (!sameOrder) {
      setOrderId('');
      setDealer('');
      setOperator('');
      setManualOpen(false);
    }
  };

  return (
    <div className="main-content">
      <form id="registrationForm" onSubmit={handleSubmit} noValidate>
        {/* 1. Control */}
        <section className="form-card">
          <div className="card-header">
            <FileText size={16} strokeWidth={2.5} />
            <h2 className="card-title">{t('sectionControl')}</h2>
          </div>
          <div className="form-grid">
            <div className="form-group full-width">
              <label className="form-label req">{t('labelOrderId')}</label>
              <input
                type="text"
                className={`form-input ${errors.orderId ? 'error' : ''}`}
                placeholder={t('placeholderOrderId')}
                value={orderId}
                onChange={e => { setOrderId(e.target.value); setErrors(prev => ({ ...prev, orderId: '' })); }}
              />
              <span className="field-error">{errors.orderId}</span>
            </div>
            <div className="form-group">
              <label className="form-label req">{t('labelDealer')}</label>
              <select
                className={`form-select ${errors.dealer ? 'error' : ''}`}
                value={dealer}
                onChange={e => { setDealer(e.target.value); setErrors(prev => ({ ...prev, dealer: '' })); }}
              >
                <option value="">{t('selectDealer')}</option>
                {dealers.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <span className="field-error">{errors.dealer}</span>
            </div>
            <div className="form-group">
              <label className="form-label req">{t('labelOperator')}</label>
              <input
                type="text"
                className={`form-input ${errors.operator ? 'error' : ''}`}
                placeholder={t('placeholderOperator')}
                value={operator}
                onChange={e => { setOperator(e.target.value); setErrors(prev => ({ ...prev, operator: '' })); }}
              />
              <span className="field-error">{errors.operator}</span>
            </div>
            <div className="form-group">
              <label className="form-label">{t('labelDate')}</label>
              <input
                type="date"
                className="form-input"
                value={date}
                onChange={e => setDate(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* 2. Identificación */}
        <section className="form-card">
          <div className="card-header">
            <Package size={16} strokeWidth={2.5} />
            <h2 className="card-title">{t('sectionProduct')}</h2>
          </div>

          {barcode ? (
            <div className="barcode-result">
              <div className="barcode-icon"><CheckCircle2 size={16} /></div>
              <span className="barcode-value">{barcode}</span>
              <button type="button" className="clear-btn" onClick={() => { setBarcode(''); setManualOpen(false); }}>✕</button>
            </div>
          ) : (
            <button type="button" className="scan-btn" onClick={() => setScannerOpen(true)}>
              <ScanLine size={18} />
              <span>{t('btnScan')}</span>
            </button>
          )}
          <span className="field-error" style={{ display: 'block', marginTop: 8 }}>{errors.barcode}</span>

          <div className="manual-toggle">
            <button type="button" className={`toggle-manual-btn ${manualOpen ? 'active' : ''}`} onClick={() => setManualOpen(!manualOpen)}>
              <ChevronDown size={12} className="toggle-arrow" />
              <span>{t('btnManualEntry')}</span>
            </button>
          </div>
          
          {manualOpen && (
            <div className="manual-entry">
              <label className="form-label">{t('labelManualBarcode')}</label>
              <input
                type="text"
                className={`form-input ${errors.barcode && !barcode ? 'error' : ''}`}
                placeholder={t('placeholderManualBarcode')}
                value={barcode}
                onChange={e => { setBarcode(e.target.value); setErrors(prev => ({ ...prev, barcode: '' })); }}
              />
            </div>
          )}
        </section>

        {/* 3. Estado */}
        <section className="form-card">
          <div className="card-header">
            <User size={16} strokeWidth={2.5} />
            <h2 className="card-title">{t('sectionStatus')}</h2>
          </div>
          <div className="status-grid">
            {(['critical', 'damaged', 'acceptable', 'good', 'excellent'] as StatusKey[]).map(st => (
              <StatusButton
                key={st}
                status={st}
                selectedStatus={status}
                onClick={(s) => { setStatus(s); setErrors(prev => ({ ...prev, status: '' })); }}
              />
            ))}
          </div>
          <span className="field-error" style={{ display: 'block', marginTop: 10 }}>{errors.status}</span>
        </section>

        {/* 4. Foto */}
        <section className="form-card">
          <div className="card-header">
            <Camera size={16} strokeWidth={2.5} />
            <h2 className="card-title">{t('sectionPhoto')}</h2>
          </div>
          <div className="photo-area">
            {photoDataUrl ? (
              <div className="photo-preview">
                <img src={photoDataUrl} alt="Foto de la pieza" />
                <button type="button" className="remove-photo-btn" onClick={() => setPhotoDataUrl('')}>✕</button>
              </div>
            ) : (
              <label className={`photo-upload-btn ${errors.photo ? 'error' : ''}`}>
                <Camera size={18} />
                <span>{t('btnTakePhoto')}</span>
                <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handlePhoto} />
              </label>
            )}
            <span className="field-error">{errors.photo}</span>
          </div>
        </section>

        <div className="submit-area">
          <button type="submit" className="submit-btn">
            <CheckCircle2 size={18} strokeWidth={2.5} />
            <span>{t('btnSubmit')}</span>
          </button>
        </div>
      </form>

      {scannerOpen && (
        <ScannerModal
          onClose={() => setScannerOpen(false)}
          onScan={(code) => { setBarcode(code); setScannerOpen(false); setErrors(prev => ({ ...prev, barcode: '' })); }}
        />
      )}

      {resetDialogVisible && (
        <div className="dialog-overlay">
          <div className="dialog-box">
            <div className="dialog-check"><CheckCircle2 size={22} /></div>
            <div className="dialog-title">{t('toastSuccess')}</div>
            <div className="dialog-subtitle">{t('confirmReset')}</div>
            <span className="dialog-order">{orderId}</span>
            <div className="dialog-btns">
              <button className="dialog-btn primary" onClick={() => resetForm(true)}>{t('btnYes')}</button>
              <button className="dialog-btn secondary" onClick={() => resetForm(false)}>{t('btnNo')}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
