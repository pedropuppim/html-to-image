import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';

const socket = io('http://localhost:3001');

function AtendimentoDetalhesPage() {
  const { api } = useAuth();
  const { id } = useParams();
  const [atendimento, setAtendimento] = useState(null);
  const [mensagemTexto, setMensagemTexto] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    carregarAtendimento();

    // Listen for new messages
    socket.on('new_message', (data) => {
      console.log('Nova mensagem recebida:', data);
      // If message is for this ticket, reload
      if (data.ticket?.id === parseInt(id)) {
        carregarAtendimento();
      }
    });

    return () => {
      socket.off('new_message');
    };
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [atendimento?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const carregarAtendimento = async () => {
    try {
      const response = await api.get(`/tickets/${id}`);
      setAtendimento(response.data);
    } catch (error) {
      console.error('Erro ao carregar atendimento:', error);
    } finally {
      setLoading(false);
    }
  };

  const enviarMensagem = async (e) => {
    e.preventDefault();
    if (!mensagemTexto.trim()) return;

    try {
      await api.post('/whatsapp/send', {
        phoneNumber: atendimento.contact.phone,
        message: mensagemTexto,
        ticketId: atendimento.id
      });

      setMensagemTexto('');
      // Don't need to reload manually, Socket.IO will handle it
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast.error('Erro ao enviar mensagem');
    }
  };

  const atualizarStatus = async (novoStatus) => {
    try {
      await api.put(`/tickets/${id}`, {
        status: novoStatus,
      });
      carregarAtendimento();
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  if (loading) return <div className="container"><p>Carregando...</p></div>;
  if (!atendimento) return <div className="container"><p>Atendimento não encontrado</p></div>;

  return (
    <div className="container">
      <Link to="/atendimentos" style={{ textDecoration: 'none', color: '#25d366', marginBottom: '10px', display: 'inline-block' }}>
        ← Voltar para Atendimentos
      </Link>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2>{atendimento.contact.name}</h2>
            <p style={{ color: '#666' }}>Protocolo: {atendimento.protocol}</p>
            <p style={{ color: '#666' }}>Telefone: {atendimento.contact.phone}</p>
          </div>
          <div>
            <span className={`status-badge status-${atendimento.status}`}>
              {atendimento.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '10px' }}>Ações</h3>
          <div style={{ display: 'flex', gap: '10px' }}>
            {atendimento.status !== 'in_attendance' && (
              <button
                onClick={() => atualizarStatus('in_attendance')}
                className="btn btn-primary"
              >
                Iniciar Atendimento
              </button>
            )}
            {atendimento.status === 'in_attendance' && (
              <button
                onClick={() => atualizarStatus('closed')}
                className="btn btn-secondary"
              >
                Finalizar Atendimento
              </button>
            )}
          </div>
        </div>

        <div style={{ borderTop: '1px solid #e0e0e0', paddingTop: '20px' }}>
          <h3 style={{ marginBottom: '15px' }}>Mensagens</h3>

          <div style={{
            background: '#f5f5f5',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '15px',
            maxHeight: '400px',
            overflowY: 'auto'
          }}>
            {atendimento.messages && atendimento.messages.length > 0 ? (
              atendimento.messages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    marginBottom: '10px',
                    padding: '10px',
                    borderRadius: '8px',
                    background: msg.isFromMe ? '#dcf8c6' : 'white',
                    marginLeft: msg.isFromMe ? '50px' : '0',
                    marginRight: msg.isFromMe ? '0' : '50px',
                  }}
                >
                  <p style={{ marginBottom: '5px' }}>{msg.content}</p>
                  <p style={{ fontSize: '12px', color: '#666', textAlign: 'right' }}>
                    {new Date(msg.createdAt).toLocaleString('pt-BR')}
                  </p>
                </div>
              ))
            ) : (
              <p style={{ textAlign: 'center', color: '#666' }}>Nenhuma mensagem ainda</p>
            )}
            <div ref={messagesEndRef} />
          </div>

          {atendimento.status !== 'closed' && (
            <form onSubmit={enviarMensagem} style={{ display: 'flex', gap: '10px' }}>
              <input
                type="text"
                value={mensagemTexto}
                onChange={(e) => setMensagemTexto(e.target.value)}
                placeholder="Digite sua mensagem..."
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '5px',
                  border: '1px solid #ddd',
                }}
              />
              <button type="submit" className="btn btn-primary">
                Enviar
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default AtendimentoDetalhesPage;
