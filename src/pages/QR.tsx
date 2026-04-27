import { useEffect, useState } from 'react';
import { Link as LinkIcon, WifiOff } from 'lucide-react';


export function QR() {
  const [url, setUrl] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const STORAGE_KEY = 'taw_custom_qr_url';

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.async = true;
    script.onload = initQR;
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateQR = (targetUrl: string) => {
    const container = document.getElementById('qrcode');
    if (container) {
      container.innerHTML = '';
      // @ts-ignore
      new QRCode(container, {
        text: targetUrl,
        width: 240, height: 240,
        colorDark: '#000000', colorLight: '#ffffff',
        // @ts-ignore
        correctLevel: QRCode.CorrectLevel.M
      });
    }
  };

  const initQR = () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const loc = window.location;
    const autoUrl = loc.protocol === 'file:' ? null : loc.origin + '/';

    if (saved) {
      setUrl(saved);
      setCustomUrl(saved);
      setIsPublic(true);
      generateQR(saved);
    } else if (autoUrl) {
      setUrl(autoUrl);
      const isPub = !/localhost|127\.|192\.168\.|10\.\d+\.\d+\.|172\.(1[6-9]|2\d|3[01])\./.test(autoUrl);
      setIsPublic(isPub);
      generateQR(autoUrl);
    } else {
      setUrl('Sin URL detectada');
      setIsPublic(false);
    }
  };

  const handleSave = () => {
    let val = customUrl.trim();
    if (!val) return;
    if (!val.startsWith('http')) val = 'https://' + val;
    localStorage.setItem(STORAGE_KEY, val);
    setUrl(val);
    setIsPublic(true);
    generateQR(val);
  };

  const handleClear = () => {
    localStorage.removeItem(STORAGE_KEY);
    setCustomUrl('');
    initQR();
  };

  return (
    <div style={{ maxWidth: 540, margin: '0 auto', padding: '32px 16px', textAlign: 'center' }}>
      <div className="qr-card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, padding: 32, boxShadow: '0 8px 40px rgba(0,0,0,.35)' }}>
        
        <div className={`qr-badge ${isPublic ? 'ready' : 'local'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, borderRadius: 99, padding: '6px 14px', fontSize: 12, fontWeight: 600, marginBottom: 20, background: isPublic ? 'rgba(16,185,129,.12)' : 'rgba(245,158,11,.10)', color: isPublic ? '#10b981' : '#f59e0b', border: `1px solid ${isPublic ? 'rgba(16,185,129,.3)' : 'rgba(245,158,11,.3)'}` }}>
          <span className="qr-badge-dot" style={{ width: 7, height: 7, borderRadius: '50%', background: isPublic ? '#10b981' : '#f59e0b' }}></span>
          <span>{isPublic ? 'QR listo para escanear' : 'Solo funciona en esta WiFi'}</span>
        </div>

        <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Acceso desde el móvil</h2>
        <p style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.65, marginBottom: 28 }}>
          Muestra este código al operario.<br/>Solo tiene que apuntar la cámara y ya está.
        </p>

        {!isPublic && (
          <div style={{ background: 'rgba(245,158,11,.08)', border: '1px solid rgba(245,158,11,.22)', borderRadius: 12, padding: 14, marginBottom: 20, textAlign: 'left' }}>
            <p style={{ fontSize: 13, color: '#f59e0b', margin: 0, lineHeight: 1.6 }}>⚠️ <strong>Solo funciona en esta WiFi.</strong> Para que funcione desde cualquier red, pega la URL de Vercel en el recuadro de abajo.</p>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'rgba(255,255,255,.05)', border: '1px solid var(--border-2)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, wordBreak: 'break-all' }}>
          <LinkIcon size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: 'var(--accent)', fontFamily: 'monospace', fontWeight: 600 }}>{url}</span>
        </div>

        <div id="qrcode" style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          {/* QR Canvas injected here */}
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '24px 0' }} />

        <div style={{ background: 'rgba(255,255,255,.03)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, textAlign: 'left', marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <WifiOff size={15} style={{ color: 'var(--accent)' }} />
            URL pública (funciona desde cualquier red)
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6, marginBottom: 14 }}>
            Si has subido la app a Vercel, pega aquí la URL. El QR la usará siempre y funcionará desde cualquier móvil en cualquier lugar.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="url"
              className="form-input"
              style={{ flex: 1, height: 42, background: 'rgba(255,255,255,.06)' }}
              placeholder="https://tu-app.vercel.app"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
            />
            <button
              onClick={handleSave}
              style={{ height: 42, padding: '0 16px', background: 'var(--accent)', border: 'none', borderRadius: 9, color: '#000', fontWeight: 700, cursor: 'pointer' }}
            >Guardar</button>
            {localStorage.getItem(STORAGE_KEY) && (
              <button
                onClick={handleClear}
                style={{ height: 42, padding: '0 14px', background: 'rgba(239,68,68,.12)', border: '1px solid rgba(239,68,68,.25)', borderRadius: 9, color: '#ef4444', fontWeight: 600, cursor: 'pointer' }}
              >Quitar</button>
            )}
          </div>
          {localStorage.getItem(STORAGE_KEY) && (
             <div style={{ fontSize: 11, color: '#10b981', marginTop: 8 }}>✓ URL guardada — el QR ahora funciona desde cualquier red</div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' }}>
          {[
            'El supervisor abre esta pantalla en el PC del almacén',
            'El operario escanea el código QR con la cámara de su móvil',
            'La aplicación se abre directamente — sin apps, sin instalaciones'
          ].map((text, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,.03)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 14px' }}>
              <div style={{ minWidth: 28, height: 28, background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: '#000' }}>{i + 1}</div>
              <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>{text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
