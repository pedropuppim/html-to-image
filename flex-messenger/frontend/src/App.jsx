import React from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import LoginPage from './pages/LoginPage';
import QRCodePage from './pages/QRCodePage';
import AtendimentosPageNew from './pages/AtendimentosPageNew';
import UsersPage from './pages/UsersPage';
import GroupsPage from './pages/GroupsPage';
import ContactsPage from './pages/ContactsPage';
import SectorsPage from './pages/SectorsPage';
import ChatPage from './pages/ChatPage';
import SettingsPage from './pages/SettingsPage';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'sweetalert2/dist/sweetalert2.min.css';
import './styles/swal-custom.css';
import './App.css';

function NavBar() {
  const { user, logout, isAuthenticated } = useAuth();
  const [openDropdown, setOpenDropdown] = React.useState(null);

  if (!isAuthenticated()) {
    return null;
  }

  const toggleDropdown = (menu) => {
    setOpenDropdown(openDropdown === menu ? null : menu);
  };

  const closeDropdowns = () => {
    setOpenDropdown(null);
  };

  return (
    <nav className="navbar">
      <div className="container">
        <h1>Flex Messenger</h1>
        <div className="nav-links">
          <Link to="/atendimentos" onClick={closeDropdowns}>Atendimentos</Link>
          <Link to="/chat" onClick={closeDropdowns}>Chat</Link>

          {user?.role === 'admin' && (
            <>
              {/* Dropdown Cadastros */}
              <div className="nav-dropdown">
                <button
                  className="nav-dropdown-toggle"
                  onClick={() => toggleDropdown('cadastros')}
                >
                  Cadastros ▾
                </button>
                {openDropdown === 'cadastros' && (
                  <div className="nav-dropdown-menu">
                    <Link to="/contacts" onClick={closeDropdowns}>Contatos</Link>
                    <Link to="/sectors" onClick={closeDropdowns}>Setores</Link>
                    <Link to="/users" onClick={closeDropdowns}>Usuários</Link>
                    <Link to="/groups" onClick={closeDropdowns}>Grupos</Link>
                  </div>
                )}
              </div>

              {/* Dropdown Sistema */}
              <div className="nav-dropdown">
                <button
                  className="nav-dropdown-toggle"
                  onClick={() => toggleDropdown('sistema')}
                >
                  Sistema ▾
                </button>
                {openDropdown === 'sistema' && (
                  <div className="nav-dropdown-menu">
                    <Link to="/whatsapp" onClick={closeDropdowns}>WhatsApp</Link>
                    <Link to="/configuracoes" onClick={closeDropdowns}>Configurações</Link>
                  </div>
                )}
              </div>

              {/* Dropdown Relatórios */}
              <div className="nav-dropdown">
                <button
                  className="nav-dropdown-toggle"
                  onClick={() => toggleDropdown('reports')}
                >
                  Relatórios ▾
                </button>
                {openDropdown === 'reports' && (
                  <div className="nav-dropdown-menu">
                    <Link to="/reports/management" onClick={closeDropdowns}>Gerencial</Link>
                    <Link to="/reports/satisfaction" onClick={closeDropdowns}>Pesquisa de Satisfação</Link>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="user-info">
            <span className="user-name">{user?.name}</span>
            {user?.role === 'admin' && <span className="user-badge">Admin</span>}
            <button onClick={logout} className="logout-button">Sair</button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function AppContent() {
  return (
    <div className="app">
      <NavBar />
      <main className="main-content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/whatsapp"
            element={
              <PrivateRoute>
                <QRCodePage />
              </PrivateRoute>
            }
          />
          <Route
            path="/atendimentos"
            element={
              <PrivateRoute>
                <AtendimentosPageNew />
              </PrivateRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <PrivateRoute>
                <ChatPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/contacts"
            element={
              <PrivateRoute>
                <ContactsPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/sectors"
            element={
              <PrivateRoute>
                <SectorsPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/users"
            element={
              <PrivateRoute>
                <UsersPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/groups"
            element={
              <PrivateRoute>
                <GroupsPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/configuracoes"
            element={
              <PrivateRoute>
                <SettingsPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/reports/management"
            element={
              <PrivateRoute>
                <div className="container">
                  <div className="card">
                    <h2>Relatório Gerencial</h2>
                    <p>Em desenvolvimento...</p>
                  </div>
                </div>
              </PrivateRoute>
            }
          />
          <Route
            path="/reports/satisfaction"
            element={
              <PrivateRoute>
                <div className="container">
                  <div className="card">
                    <h2>Pesquisa de Satisfação</h2>
                    <p>Em desenvolvimento...</p>
                  </div>
                </div>
              </PrivateRoute>
            }
          />
          <Route path="/" element={<Navigate to="/atendimentos" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="colored"
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
