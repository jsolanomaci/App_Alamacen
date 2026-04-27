import { useState, useEffect } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { DB } from '../lib/db';
import type { Settings as SettingsType } from '../lib/types';
import { Toast } from '../components/Toast';
import { Trash2, Save, Mail, Users } from 'lucide-react';

export function Settings() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<SettingsType>(DB.getSettings());
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'warning' } | null>(null);

  useEffect(() => {
    setSettings(DB.getSettings());
  }, []);

  const handleSave = () => {
    DB.saveSettings(settings);
    setToast({ msg: t('settingsSaved'), type: 'success' });
  };

  const handleClear = () => {
    if (window.confirm(t('settingsClearConfirm'))) {
      DB.clearAllRecords();
      setToast({ msg: t('settingsDataCleared'), type: 'success' });
    }
  };

  return (
    <div className="settings-content">
      <h1 className="settings-title">{t('settingsTitle')}</h1>

      <section className="settings-section">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <Mail size={16} style={{ color: 'var(--accent)' }} />
          <h2 className="settings-section-title">{t('settingsEmailTitle')}</h2>
        </div>
        <p className="settings-hint">{t('settingsEmailHint')}</p>
        <textarea
          className="settings-textarea"
          placeholder={t('settingsEmailPlaceholder')}
          value={settings.emailRecipients}
          onChange={(e) => setSettings({ ...settings, emailRecipients: e.target.value })}
        />
      </section>

      <section className="settings-section">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <Users size={16} style={{ color: 'var(--accent)' }} />
          <h2 className="settings-section-title">{t('settingsDealersTitle')}</h2>
        </div>
        <p className="settings-hint">{t('settingsDealersHint')}</p>
        <textarea
          className="settings-textarea"
          placeholder={t('settingsDealersPlaceholder')}
          value={settings.dealers}
          onChange={(e) => setSettings({ ...settings, dealers: e.target.value })}
        />
      </section>

      <button className="save-btn" onClick={handleSave} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Save size={18} />
        {t('settingsSave')}
      </button>

      <div className="settings-divider"></div>

      <section className="settings-section" style={{ borderColor: 'rgba(239,68,68,.3)' }}>
        <h3 className="danger-zone-title">{t('settingsClearData')}</h3>
        <p className="danger-zone-desc">{t('settingsClearDesc')}</p>
        <button className="danger-btn" onClick={handleClear}>
          <Trash2 size={16} />
          {t('settingsClearData')}
        </button>
      </section>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
