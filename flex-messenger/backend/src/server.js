import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import routes from './routes/index.js';
import sequelize from '../database/connection.js';
import WhatsAppService from './services/WhatsAppService.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Make io available in app
app.set('io', io);

// Rotas
app.use('/api', routes);

// Socket.IO
// Map userId -> Set of socket.ids (para suportar múltiplas abas/conexões)
const userSockets = new Map();

io.on('connection', (socket) => {
  // When user authenticates via socket
  socket.on('authenticate', async (userId) => {
    if (userId) {
      // Adicionar socket.id ao Set de conexões do usuário
      if (!userSockets.has(userId)) {
        userSockets.set(userId, new Set());
      }
      userSockets.get(userId).add(socket.id);
      console.log(`Usuário ${userId} autenticado no socket ${socket.id}`);

      // Update user status to online (apenas na primeira conexão)
      try {
        const { User } = await import('./models/index.js');
        const user = await User.findByPk(userId);

        // Se estava offline, atualizar para online e notificar
        if (user && user.status === 'offline') {
          await User.update({ status: 'online' }, { where: { id: userId } });
          // Broadcast user online status
          io.emit('user_status_changed', { userId, status: 'online' });
          console.log(`Usuário ${userId} marcado como online`);
        }
      } catch (error) {
        console.error('Erro ao atualizar status do usuário:', error);
      }
    }
  });

  socket.on('disconnect', async () => {
    // Find userId by socket.id
    let disconnectedUserId = null;
    for (const [userId, socketIds] of userSockets.entries()) {
      if (socketIds.has(socket.id)) {
        disconnectedUserId = userId;
        socketIds.delete(socket.id);

        // Se não há mais conexões ativas deste usuário, remover do Map
        if (socketIds.size === 0) {
          userSockets.delete(userId);
        }
        break;
      }
    }

    // Apenas marcar como offline se não houver mais conexões ativas
    if (disconnectedUserId && !userSockets.has(disconnectedUserId)) {
      try {
        const { User } = await import('./models/index.js');
        await User.update({ status: 'offline' }, { where: { id: disconnectedUserId } });

        // Broadcast user offline status
        io.emit('user_status_changed', { userId: disconnectedUserId, status: 'offline' });
        console.log(`Usuário ${disconnectedUserId} marcado como offline (todas as conexões encerradas)`);
      } catch (error) {
        console.error('Erro ao atualizar status do usuário:', error);
      }
    }
  });
});

// Configurar Socket.IO no WhatsApp Service
WhatsAppService.setSocketIO(io);

// Inicializar servidor
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    // Testar conexão com banco de dados
    await sequelize.authenticate();
    console.log('✓ Conexão com banco de dados estabelecida');

    // Marcar todos os usuários como offline ao iniciar o servidor
    // Isso garante que o status inicial sempre estará correto
    const { User } = await import('./models/index.js');
    await User.update({ status: 'offline' }, { where: {} });
    console.log('✓ Status de usuários resetado para offline');

    // Inicializar WhatsApp Client
    console.log('Inicializando WhatsApp Client...');
    WhatsAppService.initialize().catch((error) => {
      console.error('Erro ao inicializar WhatsApp:', error);
    });

    // Iniciar servidor HTTP
    httpServer.listen(PORT, () => {
      console.log(`✓ Servidor rodando na porta ${PORT}`);
      console.log(`✓ API: http://localhost:${PORT}/api`);
      console.log(`✓ Health: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nEncerrando aplicação...');
  await WhatsAppService.destroy();
  await sequelize.close();
  process.exit(0);
});
