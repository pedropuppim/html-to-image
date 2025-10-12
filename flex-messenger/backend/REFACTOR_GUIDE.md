# Guia de Refatoração - Flex Messenger

## Migrations e Seeds Criadas ✅

Todas as migrations em inglês foram criadas em `/database/migrations/`:
- users (com campo `role`: admin/user)
- groups
- sectors (com hierarquia pai/filho)
- contacts
- tickets (atendimentos)
- messages
- settings
- user_group
- group_sector

Seeder criado em `/database/seeders/` com:
- Usuário admin (admin@flexmessenger.com / admin123)
- Usuário agent (agent@flexmessenger.com / admin123)
- 4 Setores iniciais
- 3 Grupos
- Configurações do sistema

## Para Executar as Migrations

```bash
# 1. Limpar banco e executar migrations
DROP DATABASE IF EXISTS messenger;
CREATE DATABASE messenger;

# 2. Executar migrations
npm run migrate

# 3. Executar seeders
npm run seed
```

## Próximos Passos

### 1. Completar Models
Criar todos os models em `/src/models/`:
- ✅ User.js
- [ ] Group.js
- [ ] Sector.js
- [ ] Contact.js
- [ ] Ticket.js
- [ ] Message.js
- [ ] Setting.js
- [ ] UserGroup.js
- [ ] GroupSector.js
- [ ] index.js (com associações)

### 2. Criar Repositories (Regras de Negócio)
Criar em `/src/repositories/`:
- [ ] UserRepository.js
- [ ] TicketRepository.js
- [ ] MessageRepository.js
- [ ] ContactRepository.js
- [ ] SectorRepository.js
- [ ] GroupRepository.js
- [ ] SettingRepository.js

### 3. Criar Services
- [ ] AuthService.js (JWT, login, registro)
- ✅ WhatsAppService.js (já criado, atualizar para inglês)

### 4. Criar Controllers (Sem Regras de Negócio)
Controllers devem APENAS:
- Validar entrada
- Chamar repositories/services
- Retornar resposta

Criar em `/src/controllers/`:
- [ ] AuthController.js (login, register, me, logout)
- [ ] UserController.js (CRUD)
- [ ] TicketController.js
- [ ] MessageController.js
- [ ] ContactController.js
- [ ] SectorController.js
- [ ] GroupController.js

### 5. Criar Rotas
- [ ] /api/auth (login, register, me, logout)
- [ ] /api/users (CRUD, apenas admin)
- [ ] /api/tickets
- [ ] /api/messages
- [ ] /api/contacts
- [ ] /api/sectors
- [ ] /api/groups

### 6. Implementar Funcionalidades Específicas

#### A. Envio Automático de Lista de Setores
Quando contato manda mensagem:
1. Criar ticket
2. Buscar setores ativos
3. Montar mensagem com lista numerada
4. Enviar via WhatsApp

#### B. Chat entre Usuários
- Mensagens com sender_id e receiver_id (sem ticket_id)
- Endpoint: POST /api/messages/user
- Tela específica no frontend

#### C. Transferência para Usuários Online
- Verificar status do usuário
- Só permitir transferência se status === 'online'
- Endpoint: POST /api/tickets/:id/transfer

### 7. Middlewares
- [ ] authMiddleware.js (verificar JWT)
- [ ] adminMiddleware.js (verificar role === 'admin')
- [ ] errorHandler.js

### 8. Frontend

#### Telas a Criar:
- [ ] Login Page
- [ ] Users List (apenas admin)
- [ ] Groups List (apenas admin)
- [ ] Contacts List
- [ ] User Chat (chat entre usuários)

#### Atualizar Telas Existentes:
- [ ] QRCodePage (já em inglês)
- [ ] TicketsPage (atualizar para inglês)
- [ ] TicketDetailsPage (atualizar para inglês)

## Estrutura de Arquivos Recomendada

```
backend/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Ticket.js
│   │   ├── Message.js
│   │   ├── Contact.js
│   │   ├── Sector.js
│   │   ├── Group.js
│   │   ├── Setting.js
│   │   ├── UserGroup.js
│   │   ├── GroupSector.js
│   │   └── index.js
│   ├── repositories/
│   │   ├── BaseRepository.js
│   │   ├── UserRepository.js
│   │   ├── TicketRepository.js
│   │   ├── MessageRepository.js
│   │   └── ...
│   ├── services/
│   │   ├── AuthService.js
│   │   ├── WhatsAppService.js
│   │   └── ...
│   ├── controllers/
│   │   ├── AuthController.js
│   │   ├── UserController.js
│   │   ├── TicketController.js
│   │   └── ...
│   ├── middlewares/
│   │   ├── authMiddleware.js
│   │   ├── adminMiddleware.js
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── users.routes.js
│   │   ├── tickets.routes.js
│   │   └── index.js
│   └── server.js
```

## Princípios Arquiteturais

1. **Controllers**: Sem regras de negócio, apenas orquestração
2. **Repositories**: Todas as regras de negócio e acesso ao banco
3. **Services**: Integrações externas (WhatsApp, SendGrid, S3, etc)
4. **Models**: Apenas definição de estrutura e validações básicas

## Exemplo de Implementação

### Repository (Com regras de negócio)
```javascript
class TicketRepository {
  async createFromContact(contactId) {
    // Verificar se já existe ticket aberto
    const existingTicket = await Ticket.findOne({
      where: {
        contactId,
        status: { [Op.not]: 'closed' }
      }
    });

    if (existingTicket) return existingTicket;

    // Criar novo ticket
    const protocol = this.generateProtocol();
    return await Ticket.create({
      protocol,
      contactId,
      status: 'new',
      startedAt: new Date()
    });
  }
}
```

### Controller (Sem regras de negócio)
```javascript
class TicketController {
  async index(req, res) {
    try {
      const { status, page, limit } = req.query;
      const tickets = await TicketRepository.findAll({ status, page, limit });
      res.json(tickets);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}
```
