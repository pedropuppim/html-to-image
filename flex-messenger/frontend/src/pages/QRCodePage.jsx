import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';

const socket = io('http://localhost:3001');

function QRCodePage() {
  const { api, user: currentUser } = useAuth();
  const [qrCode, setQrCode] = useState(null);
  const [status, setStatus] = useState('Carregando...');
  const [isReady, setIsReady] = useState(false);
  const [isSynchronizing, setIsSynchronizing] = useState(false);

  // Check if user is admin
  if (currentUser?.role !== 'admin') {
    return (
      <div className="container">
        <div className="card">
          <p style={{ textAlign: 'center', color: '#666' }}>
            Acesso negado. Apenas administradores podem gerenciar a conexão do WhatsApp.
          </p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    // Verificar status inicial
    checkStatus();

    // Escutar eventos do Socket.IO
    socket.on('qr', (qr) => {
      setQrCode(qr);
      setStatus('Escaneie o QR Code');
    });

    socket.on('authenticated', () => {
      setStatus('Sincronizando com WhatsApp...');
      setQrCode(null);
      setIsSynchronizing(true);
    });

    socket.on('ready', () => {
      setIsSynchronizing(false);
      setIsReady(true);
      setStatus('WhatsApp conectado!');
      setQrCode(null);
    });

    socket.on('disconnected', () => {
      setIsReady(false);
      setStatus('Desconectado');
      checkStatus();
    });

    socket.on('whatsapp_timeout', (data) => {
      console.log('Timeout do WhatsApp:', data);
      setIsReady(false);
      setQrCode(null);
      setStatus('Timeout: Sessão removida. Aguarde, gerando novo QR Code...');
      toast.warning('Timeout na inicialização do WhatsApp. A sessão foi limpa. Um novo QR Code será gerado em breve.');

      // Recarregar status após 10 segundos
      setTimeout(() => {
        checkStatus();
      }, 10000);
    });

    return () => {
      socket.off('qr');
      socket.off('ready');
      socket.off('authenticated');
      socket.off('disconnected');
      socket.off('whatsapp_timeout');
    };
  }, []);

  const checkStatus = async () => {
    try {
      const response = await api.get('/whatsapp/status');
      setIsReady(response.data.ready);
      setStatus(response.data.message);

      if (!response.data.ready) {
        // Buscar QR Code se não estiver conectado
        try {
          const qrResponse = await api.get('/whatsapp/qr');
          if (qrResponse.data.qrCode) {
            setQrCode(qrResponse.data.qrCode);
            setStatus('Escaneie o QR Code');
          }
        } catch (error) {
          console.log('QR Code não disponível ainda');
        }
      }
    } catch (error) {
      setStatus('Erro ao verificar status');
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/whatsapp/logout');
      setIsReady(false);
      setQrCode(null);
      setStatus('Logout realizado. Recarregue a página para reconectar.');
    } catch (error) {
      toast.error('Erro ao fazer logout');
    }
  };

  const handleReset = async () => {
    try {
      setStatus('Resetando conexão...');
      setQrCode(null);
      await api.post('/whatsapp/reset');
      toast.success('Sessão limpa! Aguardando novo QR Code...');

      // Aguardar 3 segundos e verificar status
      setTimeout(() => {
        checkStatus();
      }, 3000);
    } catch (error) {
      toast.error('Erro ao resetar conexão');
      setStatus('Erro ao resetar. Tente novamente.');
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Conexão WhatsApp</h2>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          {isSynchronizing ? (
            <div style={{ padding: '40px 20px' }}>
              <div style={{
                display: 'inline-block',
                width: '80px',
                height: '80px',
                border: '8px solid #f3f3f3',
                borderTop: '8px solid #25d366',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                marginBottom: '30px'
              }} />
              <style>{`
                @keyframes spin {
                  0% { transform: rotate(0deg); }
                  100% { transform: rotate(360deg); }
                }
              `}</style>
              <h3 style={{
                fontSize: '24px',
                color: '#25d366',
                marginBottom: '15px',
                fontWeight: '600'
              }}>
                Sincronizando com WhatsApp
              </h3>
              <p style={{
                color: '#666',
                fontSize: '16px',
                lineHeight: '1.6'
              }}>
                Aguarde enquanto carregamos suas conversas e configurações...
              </p>
            </div>
          ) : (
            <>
              <p style={{
                fontSize: '18px',
                marginBottom: '20px',
                color: isReady ? '#25d366' : '#666'
              }}>
                {status}
              </p>

              {qrCode && (
            <div>
              <img
                src={qrCode}
                alt="QR Code"
                style={{
                  maxWidth: '300px',
                  border: '2px solid #25d366',
                  borderRadius: '10px',
                  padding: '10px'
                }}
              />
              <p style={{ marginTop: '15px', marginBottom: '15px', color: '#666' }}>
                Abra o WhatsApp no seu celular e escaneie este código
              </p>
              <button onClick={handleReset} className="btn btn-warning">
                🔄 Resetar Conexão
              </button>
            </div>
          )}

          {isReady && (
            <div>
              <div style={{
                fontSize: '48px',
                color: '#25d366',
                marginBottom: '20px'
              }}>
                ✓
              </div>
              <p style={{ color: '#666', marginBottom: '20px' }}>
                Seu WhatsApp está conectado e pronto para receber mensagens!
              </p>
              <button onClick={handleLogout} className="btn btn-secondary">
                Desconectar
              </button>
            </div>
          )}

              {!qrCode && !isReady && (
                <div>
                  <p style={{ color: '#666', marginBottom: '20px' }}>
                    Aguardando conexão...
                  </p>
                  <button onClick={handleReset} className="btn btn-warning">
                    🔄 Resetar Conexão
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default QRCodePage;
