# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Flex-Messenger is a WhatsApp-based customer service system built with Node.js, React, and MySQL. It integrates whatsapp-web.js to handle real-time messaging, ticket management, and hierarchical sector routing.

## Development Commands

### Backend (Node.js 22)

```bash
cd backend

# Development
npm run dev           # Start with auto-reload (Node --watch)
npm start             # Start production mode

# Database
npm run migrate       # Run all pending migrations
npm run migrate:undo  # Rollback last migration
npm run seed          # Execute seeders (creates admin user + initial data)
npm run seed:undo     # Rollback seeders
```

**Database Setup:**
```bash
# Create the database first
mysql -u root -p
CREATE DATABASE messenger;
exit;

# Then run migrations and seeders
npm run migrate && npm run seed
```

**Default credentials after seeding:**
- Email: `admin@flexmessenger.com`
- Password: `admin123`

### Frontend (React 18 + Vite)

```bash
cd frontend

npm run dev           # Start dev server (port 3000)
npm run build         # Production build
npm run preview       # Preview production build
```

## Architecture

### Backend Structure

- **ES Modules**: All code uses `import/export` syntax (not CommonJS)
- **Repository Pattern**: Data access abstracted through repositories
  - `BaseRepository` provides CRUD operations
  - Specific repositories extend BaseRepository
  - Controllers call repositories, not models directly
- **Services Layer**: External integrations (WhatsApp, Auth)
- **Socket.IO**: Real-time communication on same HTTP server as Express

**Key Files:**
- `src/server.js` - Application entry point, initializes Express, Socket.IO, and WhatsAppService
- `src/services/WhatsAppService.js` - WhatsApp Web.js integration (singleton instance)
- `database/migrate.js` & `database/seed.js` - Migration/seed runners (not Sequelize CLI)

### WhatsApp Integration

**WhatsAppService (Singleton):**
- Initializes Client with LocalAuth strategy
- Stores session in `./whatsapp-session` directory
- Handles incoming messages and creates tickets automatically
- Supports **hierarchical sector selection** with parent/child relationships
- Tracks sector selection context per ticket in `sectorSelectionContext` Map
- Auto-sends sector lists when `send_sector_list` setting is enabled
- Emits Socket.IO events: `qr`, `ready`, `authenticated`, `disconnected`, `new_message`, `group_message`, `ticket_updated`

**Message Flow:**
1. WhatsApp message arrives → `handleIncomingMessage()`
2. Contact is created/updated in database
3. Ticket is created or existing open ticket is retrieved
4. If `send_sector_list` setting is true and no sector assigned:
   - Sends sector list to customer
   - Updates ticket status to `waiting_sector`
   - Customer responds with number → `handleSectorSelection()`
5. Message saved to database
6. Socket.IO event emitted to all connected clients

**Group Messages:**
- Handled separately via `handleGroupMessage()`
- Creates group contact (isGroup=true)
- No ticket created for groups
- Saves message with sender metadata

### Database Schema

**Core Entities:**
- `usuarios` (users) - System operators/agents
- `grupos` (groups) - Permission groups
- `setores` (sectors) - Service departments with hierarchical parent/child structure
- `contatos` (contacts) - WhatsApp contacts/groups
- `atendimentos` (tickets) - Service tickets
- `mensagens` (messages) - All messages
- `configuracoes` (settings) - System configuration key-value pairs

**Relationships:**
- Users ↔ Groups (N:N via `usuario_grupo`)
- Groups ↔ Sectors (N:N via `grupo_setor`)
- Sectors have self-referential parent/child (via `parentSectorId`)
- Tickets belong to Contact, Sector, and User (assignee)
- Messages belong to Ticket and Contact

**Ticket Status Flow:**
```
new → waiting_sector → waiting_attendance → in_progress → closed
```

### Frontend Structure

- **React Router** for navigation
- **AuthContext** manages authentication state
- **Socket.IO Client** connects on app load, emits `authenticate` event with userId
- **API Service** (likely in `src/services/`) handles HTTP requests via Axios

**Key Pages:**
- `LoginPage` - Authentication
- `QRCodePage` - WhatsApp QR code display
- `AtendimentosPage` / `AtendimentosPageNew` - Ticket list
- `ChatPage` - Ticket conversation view
- `ContactsPage` - Contact management
- `SectorsPage` - Hierarchical sector management
- `UsersPage` - User management
- `GroupsPage` - Group management

## API Structure

All routes are under `/api` prefix.

**Public Routes:**
- `POST /api/auth/login`
- `GET /api/health`

**Protected Routes** (require `authMiddleware`):
- `/api/auth/*` - Authentication (me, logout)
- `/api/whatsapp/*` - WhatsApp operations (qr, status, send, logout)
- `/api/whatsapp-groups/*` - Group message management
- `/api/tickets/*` - Ticket CRUD and actions (start-from-contact, transfer, assign)
- `/api/messages/*` - Message operations (conversations, unread-count, send)
- `/api/contacts/*` - Contact CRUD and search
- `/api/sectors/*` - Sector CRUD with children support
- `/api/users/*` - User management
- `/api/groups/*` - Group management

**Admin Routes** (require `adminMiddleware`):
- Create/Update/Delete for: sectors, users, groups

## Important Implementation Details

### Sector Selection Flow

The system supports hierarchical sectors (e.g., "Support" → "Technical" / "Billing").

1. When a new ticket is created, if `send_sector_list` setting is true:
   - Root sectors (where `parentSectorId` IS NULL) are sent
   - Ticket status → `waiting_sector`
   - Context stored in `WhatsAppService.sectorSelectionContext` Map
2. Customer responds with number:
   - If selected sector has children → send child sectors, update context
   - If customer sends `0` → go back to parent level
   - If no children → assign sector to ticket, update status to `waiting_attendance`, send confirmation
3. Context is cleared when sector is finally assigned

### Socket.IO Events

**Server → Client:**
- `qr` - QR code data URL (generated on WhatsApp initialization)
- `ready` - WhatsApp client connected
- `authenticated` - WhatsApp session authenticated
- `auth_failure` - Authentication failed
- `disconnected` - WhatsApp disconnected
- `new_message` - New message received (includes ticket, message, contact)
- `group_message` - Group message received (includes group, message, sender)
- `ticket_updated` - Ticket modified (e.g., sector assigned)
- `user_status_changed` - User online/offline status changed

**Client → Server:**
- `authenticate` - Client sends userId to associate socket with user

### Automatic Messages

WhatsAppService can save automatic messages (e.g., sector lists, confirmations) via `saveAutomaticMessage()`. These messages have `isAutomatic: true` and `isFromMe: true`.

### User Status Tracking

- Socket.IO connection tracks which users are online
- `userSockets` Map in `server.js` maps userId → socketId
- On disconnect, user status updated to `offline` in database
- `user_status_changed` event broadcasted

## Testing WhatsApp Connection

1. Start backend: `cd backend && npm run dev`
2. Start frontend: `cd frontend && npm run dev`
3. Navigate to QR Code page in frontend
4. Scan QR code with WhatsApp mobile app
5. Once connected, send a message to the connected number from another WhatsApp account
6. Ticket should auto-create and appear in the system

## Common Issues

**WhatsApp fails to connect:**
- Check `whatsapp-session` directory permissions
- Delete session folder and reconnect if corrupted
- Verify Puppeteer can run headless (check system dependencies)

**Database connection fails:**
- Verify MySQL is running on configured port (default 3308 in example)
- Ensure database `messenger` exists before running migrations
- Check `.env` file in backend directory

**Socket.IO not connecting:**
- Verify backend is running and Socket.IO initialized
- Check CORS settings in `server.js` (currently allows all origins)
- Ensure frontend is connecting to correct backend URL

## Code Style Notes

- Backend uses ES Modules exclusively
- No default exports for models - use named exports from `models/index.js`
- Repositories handle all database queries
- Controllers should be thin - delegate to repositories/services
- Socket.IO instance available via `req.app.get('io')` in routes
