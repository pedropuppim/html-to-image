import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';

const socket = io('http://localhost:3001');

function AtendimentosPage() {
  const { api } = useAuth();
  const [atendimentos, setAtendimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('');

  useEffect(() => {
    carregarAtendimentos();

    // Escutar novas mensagens
    socket.on('new_message', (data) => {
      console.log('Nova mensagem recebida:', data);
      carregarAtendimentos();
    });

    return () => {
      socket.off('new_message');
    };
  }, [filtroStatus]);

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

  const formatarData = (data) => {
    return new Date(data).toLocaleString('pt-BR');
  };

  const getStatusBadgeClass = (status) => {
    return `status-badge status-${status}`;
  };

  return (
    <div className="container">
      <div className="card">
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Atendimentos</h2>
          <div>
            <label style={{ marginRight: '10px' }}>Filtrar por status:</label>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              style={{ padding: '8px', borderRadius: '5px', border: '1px solid #ddd' }}
            >
              <option value="">Todos</option>
              <option value="new">Novo</option>
              <option value="waiting_sector">Aguardando Setor</option>
              <option value="waiting_attendance">Aguardando Atendimento</option>
              <option value="in_attendance">Em Atendimento</option>
              <option value="closed">Finalizado</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Carregando...</p>
        ) : atendimentos.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
            Nenhum atendimento encontrado
          </p>
        ) : (
          <div>
            {atendimentos.map((atendimento) => (
              <Link
                key={atendimento.id}
                to={`/atendimentos/${atendimento.id}`}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="list-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ marginBottom: '5px' }}>
                        {atendimento.contact?.name || 'Sem nome'}
                      </h3>
                      <p style={{ color: '#666', fontSize: '14px', marginBottom: '5px' }}>
                        Protocolo: {atendimento.protocol}
                      </p>
                      <p style={{ color: '#666', fontSize: '14px' }}>
                        {formatarData(atendimento.createdAt)}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className={getStatusBadgeClass(atendimento.status)}>
                        {atendimento.status.replace('_', ' ')}
                      </span>
                      {atendimento.user && (
                        <p style={{ marginTop: '5px', fontSize: '12px', color: '#666' }}>
                          Atendente: {atendimento.user.name}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AtendimentosPage;
