import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './LoginPage.css';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      const from = location.state?.from?.pathname || '/';
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!email || !password) {
      setError('Por favor, preencha todos os campos');
      setLoading(false);
      return;
    }

    const result = await login(email, password);

    if (result.success) {
      const from = location.state?.from?.pathname || '/';
      navigate(from, { replace: true });
    } else {
      setError(result.error || 'Erro ao fazer login');
      setLoading(false);
    }
  };

  const fillAdminCredentials = () => {
    setEmail('admin@flexmessenger.com');
    setPassword('admin123');
    setError('');
  };

  const fillAgentCredentials = () => {
    setEmail('agent@flexmessenger.com');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-header">
          <h1>Flex Messenger</h1>
          <p>Sistema de Atendimento WhatsApp</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              disabled={loading}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Senha</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="login-footer">
          <div className="demo-credentials">
            <strong>Credenciais de teste:</strong>
            <div className="demo-buttons">
              <button
                type="button"
                className="demo-button"
                onClick={fillAdminCredentials}
                disabled={loading}
              >
                <span className="demo-button-label">👑 Administrador</span>
                <span className="demo-button-email">admin@flexmessenger.com</span>
              </button>
              <button
                type="button"
                className="demo-button"
                onClick={fillAgentCredentials}
                disabled={loading}
              >
                <span className="demo-button-label">👤 Agente</span>
                <span className="demo-button-email">agent@flexmessenger.com</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
