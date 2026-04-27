import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { Scanner } from '../lib/scanner';

interface ScannerModalProps {
  onScan: (code: string) => void;
  onClose: () => void;
}

export function ScannerModal({ onScan, onClose }: ScannerModalProps) {
  const { t } = useTranslation();
  const isStarted = useRef(false);

  useEffect(() => {
    if (!isStarted.current) {
      isStarted.current = true;
      Scanner.start('reader', onScan, (err) => {
        console.warn(err);
      });
    }
    return () => {
      Scanner.stop();
    };
  }, [onScan]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{t('scannerTitle')}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>
        <div id="reader" style={{ width: '100%' }}></div>
        <p className="scanner-hint">{t('scannerHint')}</p>
      </div>
    </div>
  );
}
