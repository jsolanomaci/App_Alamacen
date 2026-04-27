import { Link, useLocation } from 'react-router-dom';
import { Settings, QrCode, LayoutDashboard, ArrowLeft, Hexagon } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import type { Lang } from '../lib/types';
import { cn } from '../lib/utils';

export function Header() {
  const { t, lang, setLang } = useTranslation();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <header className="app-header">
      <Link to="/" className="header-logo">
        <Hexagon size={18} strokeWidth={2.5} style={{ color: 'var(--accent)' }} />
        <span className="logo-text">{t('appTitle')}</span>
      </Link>
      
      <div className="lang-switcher">
        {(['es', 'en', 'fr'] as Lang[]).map((l) => (
          <button
            key={l}
            className={cn('lang-btn', lang === l && 'active')}
            onClick={() => setLang(l)}
          >
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      
      <nav className="header-nav">
        {!isHome ? (
          <Link to="/" className="nav-btn">
            <ArrowLeft size={14} strokeWidth={2.5} />
            <span className="nav-label">{t('btnBack')}</span>
          </Link>
        ) : (
          <Link to="/dashboard" className="nav-btn">
            <LayoutDashboard size={14} strokeWidth={2.5} />
            <span className="nav-label">{t('navDashboard')}</span>
          </Link>
        )}
        <Link to="/qr" className="nav-btn">
          <QrCode size={14} strokeWidth={2.5} />
          <span className="nav-label">QR</span>
        </Link>
        <Link to="/settings" className="nav-btn">
          <Settings size={14} strokeWidth={2.5} />
          <span className="nav-label">{t('navSettings')}</span>
        </Link>
      </nav>
    </header>
  );
}
