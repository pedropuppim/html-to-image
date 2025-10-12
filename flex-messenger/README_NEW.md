# Flex-Messenger - Sistema de Atendimento WhatsApp

Sistema completo de atendimento via WhatsApp com Node.js, React e MySQL.

## ✅ O que foi criado

### Backend - Estrutura Completa

#### 1. Migrations em Inglês (9 tabelas)
- ✅ users (com role: admin/user)
- ✅ groups
- ✅ sectors (hierarquia pai/filho)
- ✅ contacts
- ✅ tickets (atendimentos)
- ✅ messages
- ✅ settings
- ✅ user_group
- ✅ group_sector

#### 2. Models em Inglês
- ✅ User.js (com hash de senha e método verifyPassword)
- ✅ Group.js
- ✅ Sector.js
- ✅ Contact.js
- ✅ Ticket.js
- ✅ Message.js
- ✅ Setting.js
- ✅ UserGroup.js
- ✅ GroupSector.js
- ✅ index.js (com todas as associações)

#### 3. Seeders
- ✅ Usuário admin (admin@flexmessenger.com / admin123)
- ✅ Usuário agent (agent@flexmessenger.com / admin123)
- ✅ 4 Setores (Customer Service, Technical Support, Sales, Finance)
- ✅ 3 Grupos (Administrators, Agents, Supervisors)
- ✅ Configurações iniciais

#### 4. Outros
- ✅ BaseRepository.js
- ✅ WhatsAppService.js (integração WhatsApp Web)
- ✅ Scripts de migration e seed

##  O que precisa ser implementado

### 1. Repositories (Regras de Negócio)

Criar em `/src/repositories/`:

**UserRepository.js**
```javascript
class UserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  async findByEmail(email) {
    return this.findOne({ where: { email } });
  }

  async findOnlineUsers() {
    return this.findAll({ where: { status: 'online' } });
  }

  async updateStatus(userId, status) {
    return this.update(userId, { status });
  }
}
```

**TicketRepository.js**
```javascript
class TicketRepository extends BaseRepository {
  constructor() {
    super(Ticket);
  }

  async createFromContact(contactId) {
    // Verificar ticket aberto existente
    const existingTicket = await this.findOne({
      where: {
        contactId,
        status: { [Op.notIn]: ['closed'] }
      }
    });

    if (existingTicket) return existingTicket;

    // Criar novo ticket
    const protocol = this.generateProtocol();
    return await this.create({
      protocol,
      contactId,
      status: 'new',
      startedAt: new Date()
    });
  }

  generateProtocol() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `TKT${timestamp}${random}`;
  }

  async transferTo(ticketId, userId) {
    // Verificar se usuário está online
    const user = await User.findByPk(userId);
    if (user.status !== 'online') {
      throw new Error('User must be online to receive transfers');
    }

    return await this.update(ticketId, {
      userId,
      status: 'in_attendance'
    });
  }
}
```

**MessageRepository.js**
```javascript
class MessageRepository extends BaseRepository {
  constructor() {
    super(Message);
  }

  // Mensagens de ticket
  async findByTicket(ticketId) {
    return this.findAll({
      where: { ticketId },
      order: [['createdAt', 'ASC']]
    });
  }

  // Chat entre usuários
  async findConversation(userId1, userId2) {
    return this.findAll({
      where: {
        [Op.or]: [
          { senderId: userId1, receiverId: userId2 },
          { senderId: userId2, receiverId: userId1 }
        ]
      },
      order: [['createdAt', 'ASC']]
    });
  }

  async sendToUser(senderId, receiverId, content) {
    return this.create({
      senderId,
      receiverId,
      content,
      type: 'text',
      read: false
    });
  }
}
```

**SectorRepository.js**
```javascript
class SectorRepository extends BaseRepository {
  constructor() {
    super(Sector);
  }

  async getActiveList() {
    const sectors = await this.findAll({
      where: { active: true },
      order: [['order', 'ASC']]
    });

    // Formatar lista numerada para WhatsApp
    let message = '*Selecione um setor:*\n\n';
    sectors.forEach((sector, index) => {
      message += `${index + 1}. ${sector.name}\n`;
    });

    return { sectors, message };
  }
}
```

### 2. Services

**AuthService.js**
```javascript
import jwt from 'jsonwebtoken';

class AuthService {
  async login(email, password) {
    const user = await UserRepository.findByEmail(email);
    if (!user) throw new Error('Invalid credentials');

    const isValid = await user.verifyPassword(password);
    if (!isValid) throw new Error('Invalid credentials');

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    // Atualizar status para online
    await UserRepository.updateStatus(user.id, 'online');

    return { user, token };
  }

  async logout(userId) {
    await UserRepository.updateStatus(userId, 'offline');
  }
}
```

### 3. Controllers (SEM Regras de Negócio)

**AuthController.js**
```javascript
class AuthController {
  async login(req, res) {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      res.json(result);
    } catch (error) {
      res.status(401).json({ error: error.message });
    }
  }

  async me(req, res) {
    try {
      const user = await UserRepository.findById(req.userId);
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async logout(req, res) {
    try {
      await AuthService.logout(req.userId);
      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}
```

**TicketController.js**
```javascript
class TicketController {
  async index(req, res) {
    try {
      const { status, page = 1, limit = 20 } = req.query;
      const tickets = await TicketRepository.findAndCountAll({
        where: status ? { status } : {},
        page,
        limit,
        include: ['contact', 'user', 'sector']
      });
      res.json(tickets);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const ticket = await TicketRepository.findById(req.params.id, {
        include: ['contact', 'user', 'sector', 'messages']
      });
      res.json(ticket);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async transfer(req, res) {
    try {
      const { userId } = req.body;
      const ticket = await TicketRepository.transferTo(req.params.id, userId);
      res.json(ticket);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
}
```

### 4. Middlewares

**authMiddleware.js**
```javascript
import jwt from 'jsonwebtoken';

export const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const adminMiddleware = (req, res, next) => {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};
```

### 5. Rotas

**routes/index.js**
```javascript
import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import ticketRoutes from './ticket.routes.js';
import messageRoutes from './message.routes.js';
import contactRoutes from './contact.routes.js';
import sectorRoutes from './sector.routes.js';
import groupRoutes from './group.routes.js';
import whatsappRoutes from './whatsapp.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/tickets', ticketRoutes);
router.use('/messages', messageRoutes);
router.use('/contacts', contactRoutes);
router.use('/sectors', sectorRoutes);
router.use('/groups', groupRoutes);
router.use('/whatsapp', whatsappRoutes);

export default router;
```

### 6. Atualizar WhatsAppService

**Envio automático de lista de setores:**
```javascript
async handleIncomingMessage(message) {
  // ... código existente ...

  if (!atendimento) {
    const protocolo = this.gerarProtocolo();
    atendimento = await TicketRepository.createFromContact(contatoDB.id);

    // Enviar lista de setores automaticamente
    const sendSectorList = await SettingRepository.getValue('send_sector_list');
    if (sendSectorList === 'true') {
      const { message: sectorListMessage } = await SectorRepository.getActiveList();
      await this.sendMessage(phoneNumber, sectorListMessage);
    }
  }

  // ... resto do código ...
}
```

### 7. Frontend

#### Páginas a Criar:

**LoginPage.jsx**
```javascript
function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    const response = await axios.post('/api/auth/login', { email, password });
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    navigate('/tickets');
  };

  return (
    <form onSubmit={handleLogin}>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit">Login</button>
    </form>
  );
}
```

**UsersPage.jsx** (apenas admin)
**GroupsPage.jsx** (apenas admin)
**ContactsPage.jsx**
**UserChatPage.jsx** (chat entre usuários)

## Como executar

### 1. Limpar e recriar banco

Você precisará executar manualmente no seu cliente MySQL:
```sql
DROP DATABASE IF EXISTS messenger;
CREATE DATABASE messenger;
```

### 2. Executar migrations

```bash
cd backend
npm run migrate
```

### 3. Executar seeders

```bash
npm run seed
```

### 4. Iniciar backend

```bash
npm start
```

### 5. Iniciar frontend

```bash
cd frontend
npm install
npm run dev
```

## Credenciais

- **Admin**: admin@flexmessenger.com / admin123
- **Agent**: agent@flexmessenger.com / admin123

## Próximos Passos Recomendados

1. Implementar todos os Repositories
2. Criar AuthService
3. Criar todos os Controllers
4. Criar middlewares de autenticação
5. Atualizar WhatsAppService com envio automático de setores
6. Implementar chat entre usuários
7. Criar tela de login no frontend
8. Proteger rotas do frontend com autenticação
9. Criar telas de CRUD (users, groups, contacts)

## Arquitetura

- **Controllers**: Apenas validação e orquestração
- **Repositories**: Todas as regras de negócio
- **Services**: Integrações externas (WhatsApp, SendGrid, S3)
- **Models**: Apenas estrutura e validações básicas

## Documentos de Referência

- `REFACTOR_GUIDE.md` - Guia detalhado de implementação
- Este README - Visão geral e status
