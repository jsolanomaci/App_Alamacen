import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hexagon, Lock, Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function Login() {
  const { user, loading, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [error, setError]       = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Si ya está autenticado → ir al dashboard
  useEffect(() => {
    if (!loading && user) navigate('/dashboard', { replace: true });
  }, [user, loading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError('');
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err.message ?? 'Error al iniciar sesión');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return null;

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <Hexagon size={28} strokeWidth={2} style={{ color: 'var(--accent)' }} />
          <span className="login-brand">Registro Almacén</span>
        </div>

        <h1 className="login-title">Acceso Administrador</h1>
        <p className="login-subtitle">Solo el personal autorizado puede acceder al panel de control.</p>

        <form onSubmit={handleSubmit} noValidate className="login-form">
          <div className="login-field">
            <label className="form-label">Email</label>
            <div className="login-input-wrap">
              <Mail size={15} className="login-input-icon" />
              <input
                type="email"
                className="form-input login-input"
                placeholder="admin@empresa.com"
                value={email}
                autoComplete="email"
                onChange={e => { setEmail(e.target.value); setError(''); }}
              />
            </div>
          </div>

          <div className="login-field">
            <label className="form-label">Contraseña</label>
            <div className="login-input-wrap">
              <Lock size={15} className="login-input-icon" />
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-input login-input login-input--pwd"
                placeholder="••••••••"
                value={password}
                autoComplete="current-password"
                onChange={e => { setPassword(e.target.value); setError(''); }}
              />
              <button
                type="button"
                className="login-eye-btn"
                onClick={() => setShowPwd(p => !p)}
                tabIndex={-1}
              >
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="submit-btn login-submit"
            disabled={submitting || !email || !password}
          >
            {submitting ? <span className="btn-spinner" /> : <Lock size={16} />}
            <span>{submitting ? 'Iniciando sesión…' : 'Entrar al Dashboard'}</span>
          </button>
        </form>

        <p className="login-footer">
          Los operarios de almacén acceden mediante el código QR sin necesidad de login.
        </p>
      </div>
    </div>
  );
}
