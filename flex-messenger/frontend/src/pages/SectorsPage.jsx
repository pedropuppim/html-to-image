import { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import { confirmDelete } from '../utils/swal';

function SectorsPage() {
  const { api, user: currentUser } = useAuth();
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSector, setEditingSector] = useState(null);
  const [viewType, setViewType] = useState('tree'); // Default to tree view
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    parentSectorId: ''
  });

  useEffect(() => {
    loadSectors();
  }, [viewType]);

  const loadSectors = async () => {
    try {
      const params = {};
      if (viewType === 'root') params.type = 'root';
      else if (viewType === 'tree') params.type = 'tree';

      const response = await api.get('/sectors', { params });
      setSectors(response.data);
    } catch (error) {
      console.error('Erro ao carregar setores:', error);
      toast.error('Erro ao carregar setores');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        parentSectorId: formData.parentSectorId || null
      };

      if (editingSector) {
        await api.put(`/sectors/${editingSector.id}`, payload);
        toast.success('Setor atualizado com sucesso!');
      } else {
        await api.post('/sectors', payload);
        toast.success('Setor criado com sucesso!');
      }

      closeModal();
      loadSectors();
    } catch (error) {
      console.error('Erro ao salvar setor:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar setor');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmDelete('este setor');
    if (!confirmed) return;

    try {
      await api.delete(`/sectors/${id}`);
      toast.success('Setor excluído com sucesso!');
      loadSectors();
    } catch (error) {
      console.error('Erro ao excluir setor:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir setor');
    }
  };

  const handleEdit = (sector) => {
    setEditingSector(sector);
    setFormData({
      name: sector.name,
      description: sector.description || '',
      parentSectorId: sector.parentSectorId || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingSector(null);
    setFormData({
      name: '',
      description: '',
      parentSectorId: ''
    });
  };

  const renderSectorTree = (sector, level = 0) => {
    const indent = level * 20;
    return (
      <Fragment key={sector.id}>
        <tr>
          <td style={{ paddingLeft: `${indent + 15}px` }}>
            {level > 0 && '↳ '}
            {sector.name}
          </td>
          <td>{sector.description || '-'}</td>
          <td>{sector.parentSector?.name || 'Raiz'}</td>
          <td>{sector.children?.length || 0}</td>
          <td style={{ textAlign: 'right', paddingRight: '20px' }}>
            {currentUser?.role === 'admin' && (
              <>
                <button onClick={() => handleEdit(sector)} className="button-small">
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(sector.id)}
                  className="button-small button-danger"
                  style={{ marginLeft: '5px' }}
                >
                  Excluir
                </button>
              </>
            )}
          </td>
        </tr>
        {sector.children && sector.children.map(child => renderSectorTree(child, level + 1))}
      </Fragment>
    );
  };

  const renderTableRows = () => {
    if (viewType === 'tree' && sectors.length > 0) {
      return sectors.map(sector => renderSectorTree(sector));
    }

    return sectors.map((sector) => (
      <tr key={sector.id}>
        <td>{sector.name}</td>
        <td>{sector.description || '-'}</td>
        <td>{sector.parentSector?.name || 'Raiz'}</td>
        <td>{sector.children?.length || 0}</td>
        <td style={{ textAlign: 'right', paddingRight: '20px' }}>
          {currentUser?.role === 'admin' && (
            <>
              <button onClick={() => handleEdit(sector)} className="button-small">
                Editar
              </button>
              <button
                onClick={() => handleDelete(sector.id)}
                className="button-small button-danger"
                style={{ marginLeft: '5px' }}
              >
                Excluir
              </button>
            </>
          )}
        </td>
      </tr>
    ));
  };

  return (
    <div className="container">
      <div className="card">
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h2>Setores</h2>
            {currentUser?.role === 'admin' && (
              <button onClick={() => setShowModal(true)} className="button-primary">
                Novo Setor
              </button>
            )}
          </div>

          <div>
            <label style={{ marginRight: '10px' }}>Visualização:</label>
            <select
              value={viewType}
              onChange={(e) => setViewType(e.target.value)}
              style={{ padding: '8px', borderRadius: '5px', border: '1px solid #ddd' }}
            >
              <option value="tree">Hierarquia (Árvore)</option>
              <option value="all">Lista Completa</option>
              <option value="root">Apenas Raiz</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Carregando...</p>
        ) : sectors.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
            Nenhum setor encontrado
          </p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Descrição</th>
                  <th>Setor Pai</th>
                  <th>Subsetores</th>
                  <th style={{ textAlign: 'right', paddingRight: '20px' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {renderTableRows()}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingSector ? 'Editar Setor' : 'Novo Setor'}</h3>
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
                <label>Setor Pai (opcional):</label>
                <select
                  value={formData.parentSectorId}
                  onChange={(e) => setFormData({ ...formData, parentSectorId: e.target.value })}
                >
                  <option value="">Nenhum (Setor raiz)</option>
                  {sectors
                    .filter(s => !editingSector || s.id !== editingSector.id)
                    .map(sector => (
                      <option key={sector.id} value={sector.id}>
                        {sector.name}
                      </option>
                    ))
                  }
                </select>
                <small style={{ color: '#666', display: 'block', marginTop: '5px' }}>
                  Se selecionado, este setor será um subsetor
                </small>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button type="submit" className="button-primary">
                  {editingSector ? 'Atualizar' : 'Criar'}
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

export default SectorsPage;
