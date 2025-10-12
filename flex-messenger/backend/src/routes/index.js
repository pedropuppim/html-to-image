import { Router } from 'express';
import AuthController from '../controllers/AuthController.js';
import WhatsAppController from '../controllers/WhatsAppController.js';
import WhatsAppGroupController from '../controllers/WhatsAppGroupController.js';
import TicketController from '../controllers/TicketController.js';
import UserController from '../controllers/UserController.js';
import GroupController from '../controllers/GroupController.js';
import ContactController from '../controllers/ContactController.js';
import SectorController from '../controllers/SectorController.js';
import MessageController from '../controllers/MessageController.js';
import SettingController from '../controllers/SettingController.js';
import { authMiddleware, adminMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

// Public routes
router.post('/auth/login', AuthController.login);

// Health check (public)
router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API running' });
});

// Protected routes (require authentication)
router.use(authMiddleware);

// Auth routes (authenticated)
router.get('/auth/me', AuthController.me);
router.post('/auth/logout', AuthController.logout);

// WhatsApp routes (authenticated)
router.get('/whatsapp/qr', WhatsAppController.getQRCode);
router.get('/whatsapp/status', WhatsAppController.getStatus);
router.post('/whatsapp/send', WhatsAppController.sendMessage);
router.post('/whatsapp/logout', WhatsAppController.logout);
router.post('/whatsapp/reset', adminMiddleware, WhatsAppController.reset);

// WhatsApp Groups routes (authenticated)
router.get('/whatsapp-groups', WhatsAppGroupController.index);
router.get('/whatsapp-groups/:id', WhatsAppGroupController.show);
router.get('/whatsapp-groups/:id/messages', WhatsAppGroupController.getMessages);
router.post('/whatsapp-groups/:id/send', WhatsAppGroupController.sendMessage);

// Ticket routes (authenticated)
router.get('/tickets', TicketController.index);
router.get('/tickets/stats', TicketController.getStats);
router.post('/tickets/start-from-contact', TicketController.startFromContact);
router.get('/tickets/:id', TicketController.show);
router.put('/tickets/:id', TicketController.update);
router.patch('/tickets/:id/status', TicketController.updateStatus);
router.post('/tickets/:id/transfer', TicketController.transfer);
router.post('/tickets/:id/assign-user', TicketController.assignToUser);
router.post('/tickets/:id/assign-sector', TicketController.assignToSector);

// Message routes (authenticated)
router.get('/messages', MessageController.index);
router.get('/messages/conversations', MessageController.getConversations);
router.get('/messages/unread-count', MessageController.getUnreadCount);
router.get('/messages/:id', MessageController.show);
router.post('/messages/send', MessageController.sendToUser);
router.patch('/messages/mark-read', MessageController.markAsRead);

// Contact routes (authenticated)
router.get('/contacts', ContactController.index);
router.get('/contacts/search', ContactController.search);
router.get('/contacts/:id', ContactController.show);
router.post('/contacts', ContactController.create);
router.put('/contacts/:id', ContactController.update);
router.delete('/contacts/:id', ContactController.delete);

// Sector routes (authenticated)
router.get('/sectors', SectorController.index);
router.get('/sectors/:id', SectorController.show);
router.get('/sectors/:id/children', SectorController.getChildSectors);
router.post('/sectors', adminMiddleware, SectorController.create);
router.put('/sectors/:id', adminMiddleware, SectorController.update);
router.delete('/sectors/:id', adminMiddleware, SectorController.delete);

// User routes (admin only for create/update/delete)
router.get('/users', UserController.index);
router.get('/users/online', UserController.getOnlineUsers);
router.get('/users/:id', UserController.show);
router.get('/users/:id/sectors', UserController.getUserSectors);
router.post('/users', adminMiddleware, UserController.create);
router.put('/users/:id', adminMiddleware, UserController.update);
router.patch('/users/:id/status', UserController.updateStatus);
router.delete('/users/:id', adminMiddleware, UserController.delete);

// Group routes (admin only)
router.get('/groups', GroupController.index);
router.get('/groups/:id', GroupController.show);
router.post('/groups', adminMiddleware, GroupController.create);
router.put('/groups/:id', adminMiddleware, GroupController.update);
router.delete('/groups/:id', adminMiddleware, GroupController.delete);
router.post('/groups/:id/add-users', adminMiddleware, GroupController.addUsers);
router.post('/groups/:id/remove-users', adminMiddleware, GroupController.removeUsers);
router.post('/groups/:id/add-sectors', adminMiddleware, GroupController.addSectors);
router.post('/groups/:id/remove-sectors', adminMiddleware, GroupController.removeSectors);

// Settings routes (admin only)
router.get('/settings', SettingController.index);
router.get('/settings/:key', SettingController.show);
router.post('/settings', adminMiddleware, SettingController.create);
router.put('/settings/:key', adminMiddleware, SettingController.update);
router.delete('/settings/:key', adminMiddleware, SettingController.delete);

export default router;
