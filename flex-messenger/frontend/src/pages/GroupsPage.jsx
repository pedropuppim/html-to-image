import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import { confirmDelete } from '../utils/swal';

function GroupsPage() {
  const { api, user: currentUser } = useAuth();
  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    userIds: [],
    sectorIds: []
  });

  useEffect(() => {
    loadGroups();
    loadUsers();
    loadSectors();
  }, []);

  const loadGroups = async () => {
    try {
      const response = await api.get('/groups');
      setGroups(response.data);
    } catch (error) {
      console.error('Erro ao carregar grupos:', error);
      toast.error('Erro ao carregar grupos');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
    }
  };

  const loadSectors = async () => {
    try {
      const response = await api.get('/sectors');
      setSectors(response.data);
    } catch (error) {
      console.error('Erro ao carregar setores:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingGroup) {
        await api.put(`/groups/${editingGroup.id}`, formData);
        toast.success('Grupo atualizado com sucesso!');
      } else {
        await api.post('/groups', formData);
        toast.success('Grupo criado com sucesso!');
      }

      closeModal();
      loadGroups();
    } catch (error) {
      console.error('Erro ao salvar grupo:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar grupo');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmDelete('este grupo');
    if (!confirmed) return;

    try {
      await api.delete(`/groups/${id}`);
      toast.success('Grupo excluído com sucesso!');
      loadGroups();
    } catch (error) {
      console.error('Erro ao excluir grupo:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir grupo');
    }
  };

  const handleEdit = (group) => {
    setEditingGroup(group);
    setFormData({
      name: group.name,
      description: group.description || '',
      userIds: group.users?.map(u => u.id) || [],
      sectorIds: group.sectors?.map(s => s.id) || []
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingGroup(null);
    setFormData({
      name: '',
      description: '',
      userIds: [],
      sectorIds: []
    });
  };

  const handleUserToggle = (userId) => {
    setFormData(prev => ({
      ...prev,
      userIds: prev.userIds.includes(userId)
        ? prev.userIds.filter(id => id !== userId)
        : [...prev.userIds, userId]
    }));
  };

  const handleSectorToggle = (sectorId) => {
    setFormData(prev => ({
      ...prev,
      sectorIds: prev.sectorIds.includes(sectorId)
        ? prev.sectorIds.filter(id => id !== sectorId)
        : [...prev.sectorIds, sectorId]
    }));
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="container">
        <div className="card">
          <p style={{ textAlign: 'center', color: '#666' }}>
            Acesso negado. Apenas administradores podem gerenciar grupos.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Grupos</h2>
          <button onClick={() => setShowModal(true)} className="button-primary">
            Novo Grupo
          </button>
        </div>

        {loading ? (
          <p>Carregando...</p>
        ) : groups.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
            Nenhum grupo encontrado
          </p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Descrição</th>
                  <th>Usuários</th>
                  <th>Setores</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr key={group.id}>
                    <td>{group.name}</td>
                    <td>{group.description || '-'}</td>
                    <td>{group.users?.length || 0} usuário(s)</td>
                    <td>{group.sectors?.length || 0} setor(es)</td>
                    <td>
                      <button onClick={() => handleEdit(group)} className="button-small">
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(group.id)}
                        className="button-small button-danger"
                        style={{ marginLeft: '5px' }}
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingGroup ? 'Editar Grupo' : 'Novo Grupo'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nome:</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Descrição:</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label>Usuários:</label>
                <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid #ddd', padding: '10px', borderRadius: '5px', backgroundColor: '#fafafa' }}>
                  {users.length === 0 ? (
                    <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Nenhum usuário disponível</p>
                  ) : (
                    users.map(user => (
                      <div key={user.id} style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                        <label style={{
                          display: 'flex',
                          alignItems: 'center',
                          cursor: 'pointer',
                          margin: 0,
                          userSelect: 'none',
                          fontSize: '14px'
                        }}>
                          <input
                            type="checkbox"
                            checked={formData.userIds.includes(user.id)}
                            onChange={() => handleUserToggle(user.id)}
                            style={{
                              marginRight: '8px',
                              marginTop: 0,
                              marginBottom: 0,
                              cursor: 'pointer',
                              width: '16px',
                              height: '16px',
                              flexShrink: 0
                            }}
                          />
                          <span>{user.name} ({user.email})</span>
                        </label>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Setores:</label>
                <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid #ddd', padding: '10px', borderRadius: '5px', backgroundColor: '#fafafa' }}>
                  {sectors.length === 0 ? (
                    <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Nenhum setor disponível</p>
                  ) : (
                    sectors.map(sector => (
                      <div key={sector.id} style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                        <label style={{
                          display: 'flex',
                          alignItems: 'center',
                          cursor: 'pointer',
                          margin: 0,
                          userSelect: 'none',
                          fontSize: '14px'
                        }}>
                          <input
                            type="checkbox"
                            checked={formData.sectorIds.includes(sector.id)}
                            onChange={() => handleSectorToggle(sector.id)}
                            style={{
                              marginRight: '8px',
                              marginTop: 0,
                              marginBottom: 0,
                              cursor: 'pointer',
                              width: '16px',
                              height: '16px',
                              flexShrink: 0
                            }}
                          />
                          <span>{sector.name}</span>
                        </label>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button type="submit" className="button-primary">
                  {editingGroup ? 'Atualizar' : 'Criar'}
                </button>
                <button type="button" onClick={closeModal} className="button-secondary">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default GroupsPage;
