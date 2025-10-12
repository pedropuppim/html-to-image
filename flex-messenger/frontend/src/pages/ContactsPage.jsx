import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useWhatsAppStatus } from '../hooks/useWhatsAppStatus';
import { toast } from 'react-toastify';
import { confirmDelete } from '../utils/swal';

function ContactsPage() {
  const { api, user } = useAuth();
  const navigate = useNavigate();
  const { isConnected: whatsappConnected, isLoading: whatsappLoading } = useWhatsAppStatus();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showStartAttendanceModal, setShowStartAttendanceModal] = useState(false);
  const [selectedContactForAttendance, setSelectedContactForAttendance] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [selectedSectorId, setSelectedSectorId] = useState('');
  const [editingContact, setEditingContact] = useState(null);
  const [filterType, setFilterType] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    whatsappId: ''
  });

  useEffect(() => {
    loadContacts();
  }, [filterType]);

  const loadContacts = async () => {
    try {
      const params = {};
      if (filterType) params.type = filterType;

      const response = await api.get('/contacts', { params });
      setContacts(response.data);
    } catch (error) {
      console.error('Erro ao carregar contatos:', error);
      toast.error('Erro ao carregar contatos');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadContacts();
      return;
    }

    try {
      setLoading(true);
      const response = await api.get('/contacts/search', {
        params: { q: searchQuery }
      });
      setContacts(response.data);
    } catch (error) {
      console.error('Erro ao buscar contatos:', error);
      toast.error('Erro ao buscar contatos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingContact) {
        await api.put(`/contacts/${editingContact.id}`, formData);
        toast.success('Contato atualizado com sucesso!');
      } else {
        await api.post('/contacts', formData);
        toast.success('Contato criado com sucesso!');
      }

      closeModal();
      loadContacts();
    } catch (error) {
      console.error('Erro ao salvar contato:', error);
      toast.error(error.response?.data?.error || 'Erro ao salvar contato');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmDelete('este contato');
    if (!confirmed) return;

    try {
      await api.delete(`/contacts/${id}`);
      toast.success('Contato excluído com sucesso!');
      loadContacts();
    } catch (error) {
      console.error('Erro ao excluir contato:', error);
      toast.error(error.response?.data?.error || 'Erro ao excluir contato');
    }
  };

  const handleEdit = (contact) => {
    setEditingContact(contact);
    setFormData({
      name: contact.name || '',
      phone: contact.phone,
      email: contact.email || '',
      whatsappId: contact.whatsappId || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingContact(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      whatsappId: ''
    });
  };

  const formatPhone = (phone) => {
    if (!phone) return '-';
    return phone;
  };

  const loadSectors = async () => {
    try {
      const response = await api.get('/sectors');
      // Only show leaf sectors (sectors without children)
      const leafSectors = response.data.filter(s => !s.children || s.children.length === 0);
      setSectors(leafSectors);
    } catch (error) {
      console.error('Erro ao carregar setores:', error);
      toast.error('Erro ao carregar setores');
    }
  };

  const handleStartAttendance = (contact) => {
    if (!whatsappConnected) {
      toast.error('WhatsApp desconectado. Conecte o WhatsApp antes de iniciar um atendimento.');
      return;
    }

    setSelectedContactForAttendance(contact);
    setSelectedSectorId('');
    loadSectors();
    setShowStartAttendanceModal(true);
  };

  const handleConfirmStartAttendance = async () => {
    if (!selectedSectorId) {
      toast.error('Por favor, selecione um setor');
      return;
    }

    try {
      const response = await api.post('/tickets/start-from-contact', {
        contactId: selectedContactForAttendance.id,
        sectorId: parseInt(selectedSectorId)
      });

      toast.success('Atendimento iniciado com sucesso!');
      setShowStartAttendanceModal(false);

      // Navigate to atendimentos page
      navigate('/atendimentos');
    } catch (error) {
      console.error('Erro ao iniciar atendimento:', error);
      toast.error(error.response?.data?.error || 'Erro ao iniciar atendimento');
    }
  };

  const closeStartAttendanceModal = () => {
    setShowStartAttendanceModal(false);
    setSelectedContactForAttendance(null);
    setSelectedSectorId('');
  };

  return (
    <div className="container">
      {/* WhatsApp Connection Status Banner */}
      {!whatsappLoading && !whatsappConnected && (
        <div style={{
          backgroundColor: '#ff6b6b',
          color: 'white',
          padding: '12px 20px',
          marginBottom: '20px',
          borderRadius: '8px',
          textAlign: 'center',
          fontWeight: 600,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          ⚠️ WhatsApp desconectado - O botão "Iniciar Atendimento" está desabilitado
        </div>
      )}

      <div className="card">
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h2>Contatos</h2>
            <button onClick={() => setShowModal(true)} className="button-primary">
              Novo Contato
            </button>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div style={{ flex: 1 }}>
              <input
                type="text"
                placeholder="Buscar por nome ou telefone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid #ddd' }}
              />
            </div>
            <button onClick={handleSearch} className="button-primary">
              Buscar
            </button>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{ padding: '8px', borderRadius: '5px', border: '1px solid #ddd' }}
            >
              <option value="">Todos os tipos</option>
              <option value="individual">Individuais</option>
              <option value="group">Grupos</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p>Carregando...</p>
        ) : contacts.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
            Nenhum contato encontrado
          </p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Email</th>
                  <th>Tipo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact.id}>
                    <td>{contact.name || 'Sem nome'}</td>
                    <td>{formatPhone(contact.phone)}</td>
                    <td>{contact.email || '-'}</td>
                    <td>
                      <span className={`status-badge ${contact.isGroup ? 'status-group' : 'status-individual'}`}>
                        {contact.isGroup ? 'Grupo' : 'Individual'}
                      </span>
                    </td>
                    <td>
                      {!contact.isGroup && (
                        <button
                          onClick={() => handleStartAttendance(contact)}
                          className="button-small button-success"
                          style={{
                            marginRight: '5px',
                            opacity: whatsappConnected ? 1 : 0.5,
                            cursor: whatsappConnected ? 'pointer' : 'not-allowed'
                          }}
                          title={whatsappConnected ? "Iniciar Atendimento" : "WhatsApp desconectado"}
                          disabled={!whatsappConnected}
                        >
                          Atender
                        </button>
                      )}
                      <button onClick={() => handleEdit(contact)} className="button-small">
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(contact.id)}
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
            <h3>{editingContact ? 'Editar Contato' : 'Novo Contato'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nome:</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Telefone:</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  disabled={!!editingContact}
                  placeholder="Ex: 5511999999999"
                />
                {editingContact && (
                  <small style={{ color: '#666' }}>O telefone não pode ser alterado</small>
                )}
              </div>

              <div className="form-group">
                <label>Email:</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>WhatsApp ID:</label>
                <input
                  type="text"
                  value={formData.whatsappId}
                  onChange={(e) => setFormData({ ...formData, whatsappId: e.target.value })}
                  placeholder="ID do WhatsApp (preenchido automaticamente)"
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button type="submit" className="button-primary">
                  {editingContact ? 'Atualizar' : 'Criar'}
                </button>
                <button type="button" onClick={closeModal} className="button-secondary">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStartAttendanceModal && selectedContactForAttendance && (
        <div className="modal-overlay" onClick={closeStartAttendanceModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Iniciar Atendimento</h3>
            <p style={{ marginBottom: '20px', color: '#666' }}>
              Iniciando atendimento para: <strong>{selectedContactForAttendance.name}</strong>
            </p>

            <div className="form-group">
              <label>Selecione o Setor:</label>
              <select
                value={selectedSectorId}
                onChange={(e) => setSelectedSectorId(e.target.value)}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '5px', border: '1px solid #ddd' }}
              >
                <option value="">-- Selecione um setor --</option>
                {sectors.map((sector) => (
                  <option key={sector.id} value={sector.id}>
                    {sector.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button onClick={handleConfirmStartAttendance} className="button-primary">
                Iniciar Atendimento
              </button>
              <button onClick={closeStartAttendanceModal} className="button-secondary">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ContactsPage;
