import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import '../styles/ChatPage.css';

function ChatPage() {
  const { api, user: currentUser, socket } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    // Load users after conversations are loaded
    if (conversations.length >= 0) {
      loadUsers();
    }
  }, [conversations]);

  useEffect(() => {
    // Listen for new messages via socket
    socket.on('user_message', (data) => {
      console.log('Nova mensagem recebida:', data);

      // If message is for current conversation, add it to messages
      // Only add if message was NOT sent by current user (to avoid duplicates)
      if (selectedUser &&
          (data.senderId === selectedUser.id || data.receiverId === selectedUser.id) &&
          data.senderId !== currentUser?.id) {
        setMessages(prev => [...prev, data.message]);
        scrollToBottom();
      }

      // Reload conversations to update unread counts
      loadConversations();
    });

    // Listen for user status changes
    socket.on('user_status_changed', (data) => {
      console.log('Status do usuário mudou:', data);
      loadUsers();
    });

    return () => {
      socket.off('user_message');
      socket.off('user_status_changed');
    };
  }, [selectedUser, conversations]);

  useEffect(() => {
    if (selectedUser) {
      loadMessages(selectedUser.id);
    }
  }, [selectedUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = async () => {
    try {
      const response = await api.get('/messages/conversations');
      setConversations(response.data);
    } catch (error) {
      console.error('Erro ao carregar conversas:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await api.get('/users');
      const allUsers = response.data.filter(u => u.id !== currentUser?.id);

      // Sort users: online first, then by last message time
      const sortedUsers = allUsers.sort((a, b) => {
        // First priority: online status
        if (a.status === 'online' && b.status !== 'online') return -1;
        if (a.status !== 'online' && b.status === 'online') return 1;

        // Second priority: last message time
        const aConversation = conversations.find(c => c.otherUser?.id === a.id);
        const bConversation = conversations.find(c => c.otherUser?.id === b.id);

        const aTime = aConversation ? new Date(aConversation.lastMessageAt).getTime() : 0;
        const bTime = bConversation ? new Date(bConversation.lastMessageAt).getTime() : 0;

        return bTime - aTime; // More recent first
      });

      setUsers(sortedUsers);
    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
    }
  };

  const loadMessages = async (userId) => {
    try {
      const response = await api.get('/messages', {
        params: { userId }
      });
      setMessages(response.data);

      // Mark messages as read
      const unreadMessageIds = response.data
        .filter(msg => msg.receiverId === currentUser?.id && !msg.read)
        .map(msg => msg.id);

      if (unreadMessageIds.length > 0) {
        await api.patch('/messages/mark-read', { messageIds: unreadMessageIds });
        loadConversations(); // Reload to update unread counts
      }
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!messageText.trim() || !selectedUser) {
      return;
    }

    try {
      const response = await api.post('/messages/send', {
        receiverId: selectedUser.id,
        content: messageText
      });

      setMessages(prev => [...prev, response.data]);
      setMessageText('');
      scrollToBottom();
      loadConversations();
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast.error('Erro ao enviar mensagem');
    }
  };

  const handleSelectConversation = (conversation) => {
    const otherUser = conversation.otherUser;
    setSelectedUser(otherUser);
    setShowNewChat(false);
  };

  const handleStartNewChat = (user) => {
    setSelectedUser(user);
    setShowNewChat(false);
    setSearchQuery('');
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date) => {
    const messageDate = new Date(date);
    const today = new Date();

    if (messageDate.toDateString() === today.toDateString()) {
      return formatTime(date);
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

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="chat-container">
      <div className="chat-sidebar">
        <div className="chat-sidebar-header">
          <h3>Mensagens</h3>
          <button
            className="button-primary button-small"
            onClick={() => setShowNewChat(!showNewChat)}
          >
            Nova Conversa
          </button>
        </div>

        {showNewChat && (
          <div className="new-chat-panel">
            <input
              type="text"
              placeholder="Buscar usuário..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            <div className="user-list">
              {filteredUsers.length === 0 ? (
                <p className="empty-state">Nenhum usuário encontrado</p>
              ) : (
                filteredUsers.map(user => (
                  <div
                    key={user.id}
                    className="user-list-item"
                    onClick={() => handleStartNewChat(user)}
                  >
                    <div className="user-avatar">{user.name.charAt(0).toUpperCase()}</div>
                    <div className="user-info">
                      <div className="user-name">{user.name}</div>
                      <div className="user-email">{user.email}</div>
                    </div>
                    <span className={`status-indicator status-${user.status}`}></span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="conversations-list">
          {loading ? (
            <p className="empty-state">Carregando...</p>
          ) : conversations.length === 0 ? (
            <p className="empty-state">Nenhuma conversa ainda</p>
          ) : (
            conversations
              .filter(conversation => conversation.otherUser) // Filtrar conversas inválidas
              .map((conversation) => (
                <div
                  key={conversation.otherUser.id}
                  className={`conversation-item ${selectedUser?.id === conversation.otherUser.id ? 'active' : ''}`}
                  onClick={() => handleSelectConversation(conversation)}
                >
                  <div className="conversation-avatar">
                    {conversation.otherUser.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="conversation-info">
                    <div className="conversation-header">
                      <span className="conversation-name">{conversation.otherUser.name || 'Usuário'}</span>
                      <span className="conversation-time">{formatDate(conversation.lastMessageAt)}</span>
                    </div>
                    <div className="conversation-preview">
                      {conversation.lastMessage || ''}
                    </div>
                  </div>
                  {conversation.unreadCount > 0 && (
                    <div className="unread-badge">{conversation.unreadCount}</div>
                  )}
                </div>
              ))
          )}
        </div>
      </div>

      <div className="chat-main">
        {selectedUser ? (
          <>
            <div className="chat-header">
              <div className="chat-header-info">
                <div className="chat-avatar">{selectedUser.name.charAt(0).toUpperCase()}</div>
                <div>
                  <div className="chat-header-name">{selectedUser.name}</div>
                  <div className="chat-header-status">
                    <span className={`status-indicator status-${selectedUser.status}`}></span>
                    {selectedUser.status}
                  </div>
                </div>
              </div>
            </div>

            <div className="chat-messages">
              {messages.length === 0 ? (
                <p className="empty-state">Nenhuma mensagem ainda. Envie a primeira!</p>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`message ${message.senderId === currentUser?.id ? 'message-sent' : 'message-received'}`}
                  >
                    <div className="message-content">
                      {message.content}
                    </div>
                    <div className="message-time">{formatTime(message.createdAt)}</div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-form" onSubmit={handleSendMessage}>
              <input
                type="text"
                placeholder="Digite sua mensagem..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="chat-input"
              />
              <button type="submit" className="button-primary">
                Enviar
              </button>
            </form>
          </>
        ) : (
          <div className="chat-empty">
            <p>Selecione uma conversa ou inicie uma nova</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatPage;
