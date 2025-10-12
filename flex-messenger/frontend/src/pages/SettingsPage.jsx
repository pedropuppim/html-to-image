import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';

function SettingsPage() {
  const { api, user: currentUser } = useAuth();
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await api.get('/settings');
      setSettings(response.data);

      // Set first tab as active
      const groups = Object.keys(response.data);
      if (groups.length > 0 && !activeTab) {
        setActiveTab(groups[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast.error('Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (key, value) => {
    setSaving(true);
    try {
      await api.put(`/settings/${key}`, { value: String(value) });
      toast.success('Configuração salva com sucesso!');
      loadSettings(); // Reload to get fresh data
    } catch (error) {
      console.error('Erro ao salvar configuração:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar configuração');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (setting) => {
    switch (setting.type) {
      case 'boolean':
        return (
          <div key={setting.key} style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '15px',
              background: '#fafafa',
              borderRadius: '8px',
              cursor: 'pointer',
              border: '2px solid #e0e0e0',
              transition: 'all 0.3s ease'
            }}>
              <div>
                <div style={{ fontWeight: '600', marginBottom: '4px' }}>{setting.label || setting.key}</div>
                {setting.description && (
                  <div style={{ fontSize: '13px', color: '#666' }}>{setting.description}</div>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '14px', color: '#666' }}>
                  {setting.value === 'true' ? 'Sim' : 'Não'}
                </span>
                <input
                  type="checkbox"
                  checked={setting.value === 'true'}
                  onChange={(e) => handleSave(setting.key, e.target.checked)}
                  disabled={saving}
                  style={{
                    width: '44px',
                    height: '24px',
                    cursor: saving ? 'not-allowed' : 'pointer'
                  }}
                />
              </div>
            </label>
          </div>
        );

      case 'number':
        return (
          <div key={setting.key} style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
              {setting.label || setting.key}
            </label>
            {setting.description && (
              <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>
                {setting.description}
              </div>
            )}
            <input
              type="number"
              value={setting.value || ''}
              onChange={(e) => handleSave(setting.key, e.target.value)}
              disabled={saving}
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                fontSize: '14px',
                transition: 'all 0.3s ease'
              }}
            />
          </div>
        );

      case 'list':
        const options = setting.options ? (typeof setting.options === 'string' ? JSON.parse(setting.options) : setting.options) : {};
        return (
          <div key={setting.key} style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
              {setting.label || setting.key}
            </label>
            {setting.description && (
              <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>
                {setting.description}
              </div>
            )}
            <select
              value={setting.value || ''}
              onChange={(e) => handleSave(setting.key, e.target.value)}
              disabled={saving}
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                fontSize: '14px',
                cursor: saving ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              {Object.entries(options).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        );

      case 'text':
      default:
        return (
          <div key={setting.key} style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
              {setting.label || setting.key}
            </label>
            {setting.description && (
              <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>
                {setting.description}
              </div>
            )}
            <textarea
              value={setting.value || ''}
              onChange={(e) => handleSave(setting.key, e.target.value)}
              onBlur={(e) => handleSave(setting.key, e.target.value)}
              disabled={saving}
              rows={setting.key.includes('message') ? 4 : 2}
              style={{
                width: '100%',
                padding: '12px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                fontSize: '14px',
                fontFamily: 'inherit',
                resize: 'vertical',
                transition: 'all 0.3s ease'
              }}
            />
          </div>
        );
    }
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="container">
        <div className="card">
          <p style={{ textAlign: 'center', color: '#666' }}>
            Acesso negado. Apenas administradores podem gerenciar configurações.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <p>Carregando configurações...</p>
        </div>
      </div>
    );
  }

  const groups = Object.keys(settings);

  return (
    <div className="container">
      <div className="card">
        <h2 style={{ marginBottom: '30px' }}>Configurações do Sistema</h2>

        {groups.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
            Nenhuma configuração encontrada
          </p>
        ) : (
          <>
            {/* Tabs */}
            <div style={{
              display: 'flex',
              borderBottom: '2px solid #e0e0e0',
              marginBottom: '30px',
              gap: '5px'
            }}>
              {groups.map(group => (
                <button
                  key={group}
                  onClick={() => setActiveTab(group)}
                  style={{
                    padding: '12px 24px',
                    border: 'none',
                    background: activeTab === group ? '#667eea' : 'transparent',
                    color: activeTab === group ? 'white' : '#666',
                    fontWeight: activeTab === group ? '600' : '500',
                    cursor: 'pointer',
                    borderRadius: '8px 8px 0 0',
                    transition: 'all 0.3s ease',
                    fontSize: '15px'
                  }}
                >
                  {group}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab && settings[activeTab] && (
              <div style={{ paddingTop: '10px' }}>
                {settings[activeTab].map(setting => renderField(setting))}
              </div>
            )}
          </>
        )}

        {saving && (
          <div style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            background: '#667eea',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            fontWeight: '600'
          }}>
            Salvando...
          </div>
        )}
      </div>
    </div>
  );
}

export default SettingsPage;
