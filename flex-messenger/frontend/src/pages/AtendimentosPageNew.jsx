import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';
import { useWhatsAppStatus } from '../hooks/useWhatsAppStatus';
import { toast } from 'react-toastify';
import '../styles/AtendimentosPage.css';

const socket = io('http://localhost:3001');

function AtendimentosPageNew() {
  const { api, user: currentUser } = useAuth();
  const { isConnected: whatsappConnected, isLoading: whatsappLoading } = useWhatsAppStatus();
  const [atendimentos, setAtendimentos] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [selectedAtendimento, setSelectedAtendimento] = useState(null);
  const [selectedGrupo, setSelectedGrupo] = useState(null);
  const [selectedType, setSelectedType] = useState(null); // 'ticket' or 'group'
  const [mensagemTexto, setMensagemTexto] = useState('');
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('');
  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' or 'groups'
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (activeTab === 'tickets') {
      carregarAtendimentos();
    } else {
      carregarGrupos();
    }

    // Listen for new messages
    socket.on('new_message', (data) => {
      console.log('Nova mensagem recebida:', data);
      carregarAtendimentos();

      // If message is for selected ticket, reload it
      if (selectedAtendimento && data.ticket?.id === selectedAtendimento.id) {
        carregarAtendimento(selectedAtendimento.id);
      }
    });

    // Listen for group messages
    socket.on('group_message', (data) => {
      console.log('Nova mensagem de grupo recebida:', data);
      carregarGrupos();

      // If message is for selected group, reload it
      if (selectedGrupo && data.group?.id === selectedGrupo.id) {
        carregarGrupo(selectedGrupo.id);
      }
    });

    return () => {
      socket.off('new_message');
      socket.off('group_message');
    };
  }, [filtroStatus, activeTab]);

  useEffect(() => {
    scrollToBottom();
  }, [selectedAtendimento?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const carregarAtendimentos = async () => {
    try {
      const params = {};
      if (filtroStatus) params.status = filtroStatus;

      const response = await api.get('/tickets', { params });
      setAtendimentos(response.data.tickets);
    } catch (error) {
      console.error('Erro ao carregar atendimentos:', error);
    } finally {
      setLoading(false);
    }
  };

  const carregarAtendimento = async (id) => {
    try {
      const response = await api.get(`/tickets/${id}`);
      setSelectedAtendimento(response.data);
    } catch (error) {
      console.error('Erro ao carregar atendimento:', error);
    }
  };

  const carregarGrupos = async () => {
    try {
      const response = await api.get('/whatsapp-groups');
      setGrupos(response.data);
    } catch (error) {
      console.error('Erro ao carregar grupos:', error);
    } finally {
      setLoading(false);
    }
  };

  const carregarGrupo = async (id) => {
    try {
      const response = await api.get(`/whatsapp-groups/${id}/messages`);
      setSelectedGrupo(response.data);
    } catch (error) {
      console.error('Erro ao carregar grupo:', error);
    }
  };

  const handleSelectAtendimento = (atendimento) => {
    setSelectedAtendimento(atendimento);
    setSelectedGrupo(null);
    setSelectedType('ticket');
    carregarAtendimento(atendimento.id);
  };

  const handleSelectGrupo = (grupo) => {
    setSelectedGrupo(null);
    setSelectedAtendimento(null);
    setSelectedType('group');
    carregarGrupo(grupo.id);
  };

  const enviarMensagem = async (e) => {
    e.preventDefault();
    if (!mensagemTexto.trim()) return;

    try {
      if (selectedType === 'ticket' && selectedAtendimento) {
        await api.post('/whatsapp/send', {
          phoneNumber: selectedAtendimento.contact.phone,
          message: mensagemTexto,
          ticketId: selectedAtendimento.id
        });
        carregarAtendimento(selectedAtendimento.id);
      } else if (selectedType === 'group' && selectedGrupo) {
        await api.post(`/whatsapp-groups/${selectedGrupo.group.id}/send`, {
          message: mensagemTexto
        });
        carregarGrupo(selectedGrupo.group.id);
      }

      setMensagemTexto('');
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Erro ao enviar mensagem';
      toast.error(errorMessage);
    }
  };

  const atualizarStatus = async (novoStatus) => {
    if (!selectedAtendimento) return;

    try {
      await api.patch(`/tickets/${selectedAtendimento.id}/status`, {
        status: novoStatus
      });

      // Send automatic message
      let automaticMessage = '';
      if (novoStatus === 'in_attendance') {
        automaticMessage = `${currentUser?.name} irá iniciar seu atendimento. Protocolo: #${selectedAtendimento.protocol}`;
      } else if (novoStatus === 'closed') {
        automaticMessage = `Atendimento finalizado. Protocolo: #${selectedAtendimento.protocol}. Obrigado pelo contato!`;
      }

      if (automaticMessage) {
        await api.post('/whatsapp/send', {
          phoneNumber: selectedAtendimento.contact.phone,
          message: automaticMessage,
          ticketId: selectedAtendimento.id
        });
      }

      carregarAtendimento(selectedAtendimento.id);
      carregarAtendimentos();
      toast.success(novoStatus === 'in_attendance' ? 'Atendimento iniciado' : 'Atendimento finalizado');
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar status');
    }
  };

  const formatarData = (data) => {
    const messageDate = new Date(data);
    const today = new Date();

    if (messageDate.toDateString() === today.toDateString()) {
      return messageDate.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    }

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate.toDateString() === yesterday.toDateString()) {
      return 'Ontem';
    }

    return messageDate.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit'
    });
  };

  const getStatusBadgeClass = (status) => {
    return `status-badge status-${status}`;
  };

  const getStatusLabel = (status) => {
    const labels = {
      'new': 'Novo',
      'waiting_sector': 'Aguardando Setor',
      'waiting_attendance': 'Aguardando Atendimento',
      'in_attendance': 'Em Atendimento',
      'closed': 'Finalizado'
    };
    return labels[status] || status;
  };

  const canSendMessage = () => {
    if (!whatsappConnected) return false;
    if (!selectedAtendimento) return false;
    if (selectedAtendimento.status === 'closed') return false;
    if (selectedAtendimento.status !== 'in_attendance') return false;
    // Only allow if user is assigned to this ticket
    return selectedAtendimento.userId === currentUser?.id;
  };

  const canSendGroupMessage = () => {
    if (!whatsappConnected) return false;
    if (!selectedGrupo) return false;
    return true;
  };

  const getDisabledMessageText = () => {
    if (!whatsappConnected) {
      return "WhatsApp desconectado";
    }
    if (!selectedAtendimento) {
      return "Digite sua mensagem...";
    }
    if (selectedAtendimento.status === 'closed') {
      return "Atendimento finalizado";
    }
    if (selectedAtendimento.status !== 'in_attendance') {
      return "Inicie o atendimento para enviar mensagens";
    }
    if (selectedAtendimento.userId !== currentUser?.id) {
      return "Atendimento atribuído a outro usuário";
    }
    return "Digite sua mensagem...";
  };

  return (
    <div className="atendimentos-container">
      {/* WhatsApp Connection Status Banner */}
      {!whatsappLoading && !whatsappConnected && (
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#ff6b6b',
          color: 'white',
          padding: '12px 20px',
          textAlign: 'center',
          zIndex: 1000,
          fontWeight: 600,
          boxShadow: '0 -2px 8px rgba(0,0,0,0.2)'
        }}>
          ⚠️ WhatsApp desconectado - Conecte o WhatsApp para enviar mensagens e iniciar atendimentos
        </div>
      )}

      {/* Lista de Atendimentos - Esquerda */}
      <div className="atendimentos-sidebar">
        {/* Tabs */}
        <div className="atendimentos-tabs">
          <button
            className={`tab-button ${activeTab === 'tickets' ? 'active' : ''}`}
            onClick={() => setActiveTab('tickets')}
          >
            Atendimentos
          </button>
          <button
            className={`tab-button ${activeTab === 'groups' ? 'active' : ''}`}
            onClick={() => setActiveTab('groups')}
          >
            Grupos WhatsApp
          </button>
        </div>

        <div className="atendimentos-sidebar-header">
          {activeTab === 'tickets' && (
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="filter-select"
            >
              <option value="">Todos os Status</option>
              <option value="new">Novos</option>
              <option value="waiting_sector">Aguardando Setor</option>
              <option value="waiting_attendance">Aguardando Atendimento</option>
              <option value="in_attendance">Em Atendimento</option>
              <option value="closed">Finalizados</option>
            </select>
          )}
        </div>

        <div className="atendimentos-list">
          {loading ? (
            <p className="empty-state">Carregando...</p>
          ) : activeTab === 'tickets' ? (
            atendimentos.length === 0 ? (
              <p className="empty-state">Nenhum atendimento encontrado</p>
            ) : (
              atendimentos.map((atendimento) => (
                <div
                  key={atendimento.id}
                  className={`atendimento-item ${
                    selectedAtendimento?.id === atendimento.id ? 'active' : ''
                  }`}
                  onClick={() => handleSelectAtendimento(atendimento)}
                >
                  <div className="atendimento-avatar">
                    {(atendimento.contact?.name || 'S').charAt(0).toUpperCase()}
                  </div>
                  <div className="atendimento-info">
                    <div className="atendimento-header">
                      <span className="atendimento-name">
                        {atendimento.contact?.name || 'Sem nome'}
                      </span>
                      <span className="atendimento-time">
                        {formatarData(atendimento.createdAt)}
                      </span>
                    </div>
                    <div className="atendimento-preview">
                      <span className={getStatusBadgeClass(atendimento.status)}>
                        {getStatusLabel(atendimento.status)}
                      </span>
                      <span className="atendimento-protocol">
                        #{atendimento.protocol}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : (
            grupos.length === 0 ? (
              <p className="empty-state">Nenhum grupo encontrado</p>
            ) : (
              grupos.map((grupo) => (
                <div
                  key={grupo.id}
                  className={`atendimento-item ${
                    selectedGrupo?.group?.id === grupo.id ? 'active' : ''
                  }`}
                  onClick={() => handleSelectGrupo(grupo)}
                >
                  <div className="atendimento-avatar" style={{ background: 'linear-gradient(135deg, #25d366 0%, #128c7e 100%)' }}>
                    {(grupo.name || 'G').charAt(0).toUpperCase()}
                  </div>
                  <div className="atendimento-info">
                    <div className="atendimento-header">
                      <span className="atendimento-name">
                        {grupo.name || 'Sem nome'}
                      </span>
                      <span className="atendimento-time">
                        {grupo.lastMessageAt ? formatarData(grupo.lastMessageAt) : ''}
                      </span>
                    </div>
                    <div className="atendimento-preview">
                      <span style={{ fontSize: '12px', color: '#666' }}>
                        {grupo.lastMessage || 'Nenhuma mensagem'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </div>

      {/* Área de Conversa - Direita */}
      <div className="atendimentos-main">
        {selectedAtendimento ? (
          <>
            {/* Header do Chat - Atendimento */}
            <div className="atendimento-chat-header">
              <div className="chat-header-info">
                <div className="chat-avatar-large">
                  {(selectedAtendimento.contact?.name || 'S').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="chat-header-name">
                    {selectedAtendimento.contact?.name || 'Sem nome'}
                  </div>
                  <div className="chat-header-details">
                    <span>{selectedAtendimento.contact?.phone}</span>
                    <span className="separator">•</span>
                    <span>Protocolo: {selectedAtendimento.protocol}</span>
                  </div>
                </div>
              </div>
              <div className="chat-header-actions">
                <span className={getStatusBadgeClass(selectedAtendimento.status)}>
                  {getStatusLabel(selectedAtendimento.status)}
                </span>
                {selectedAtendimento.status !== 'in_attendance' && selectedAtendimento.status !== 'closed' && (
                  <button
                    onClick={() => atualizarStatus('in_attendance')}
                    className="button-primary button-small"
                  >
                    Iniciar Atendimento
                  </button>
                )}
                {selectedAtendimento.status === 'in_attendance' && (
                  <button
                    onClick={() => atualizarStatus('closed')}
                    className="button-secondary button-small"
                  >
                    Finalizar
                  </button>
                )}
              </div>
            </div>

            {/* Mensagens */}
            <div className="atendimento-messages">
              {selectedAtendimento.messages && selectedAtendimento.messages.length > 0 ? (
                selectedAtendimento.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`message ${msg.isFromMe ? 'message-sent' : 'message-received'}`}
                  >
                    <div className="message-content">
                      {msg.content}
                    </div>
                    <div className="message-time">
                      {new Date(msg.createdAt).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty-state">Nenhuma mensagem ainda</p>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input de Mensagem */}
            <form className="atendimento-input-form" onSubmit={enviarMensagem}>
              <input
                type="text"
                placeholder={getDisabledMessageText()}
                value={mensagemTexto}
                onChange={(e) => setMensagemTexto(e.target.value)}
                className="message-input"
                disabled={!canSendMessage()}
              />
              <button
                type="submit"
                className="button-primary"
                disabled={!canSendMessage()}
              >
                Enviar
              </button>
            </form>
          </>
        ) : selectedGrupo ? (
          <>
            {/* Header do Chat - Grupo */}
            <div className="atendimento-chat-header">
              <div className="chat-header-info">
                <div className="chat-avatar-large" style={{ background: 'linear-gradient(135deg, #25d366 0%, #128c7e 100%)' }}>
                  {(selectedGrupo.group?.name || 'G').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="chat-header-name">
                    {selectedGrupo.group?.name || 'Sem nome'}
                  </div>
                  <div className="chat-header-details">
                    <span>Grupo do WhatsApp</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Mensagens do Grupo */}
            <div className="atendimento-messages">
              {selectedGrupo.messages && selectedGrupo.messages.length > 0 ? (
                selectedGrupo.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`message ${msg.isFromMe ? 'message-sent' : 'message-received'}`}
                  >
                    {!msg.isFromMe && msg.metadata && (
                      <div className="message-sender-name">
                        {msg.metadata.senderName}
                      </div>
                    )}
                    <div className="message-content">
                      {msg.content}
                    </div>
                    <div className="message-time">
                      {new Date(msg.createdAt).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty-state">Nenhuma mensagem ainda</p>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input de Mensagem para Grupo */}
            <form className="atendimento-input-form" onSubmit={enviarMensagem}>
              <input
                type="text"
                placeholder={whatsappConnected ? "Digite sua mensagem para o grupo..." : "WhatsApp desconectado"}
                value={mensagemTexto}
                onChange={(e) => setMensagemTexto(e.target.value)}
                className="message-input"
                disabled={!canSendGroupMessage()}
              />
              <button
                type="submit"
                className="button-primary"
                disabled={!canSendGroupMessage()}
              >
                Enviar
              </button>
            </form>
          </>
        ) : (
          <div className="atendimento-empty">
            <div className="empty-icon">💬</div>
            <p>Selecione um atendimento ou grupo para iniciar</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AtendimentosPageNew;
