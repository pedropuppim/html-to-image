import MessageRepository from '../repositories/MessageRepository.js';

class MessageController {
  async index(req, res) {
    try {
      const { ticketId, userId, page = 1, limit = 50 } = req.query;

      const offset = (page - 1) * limit;

      let messages;
      if (ticketId) {
        messages = await MessageRepository.findByTicket(ticketId, { limit, offset });
      } else if (userId) {
        messages = await MessageRepository.findUserToUserMessages(req.userId, userId, { limit, offset });
      } else {
        return res.status(400).json({ error: 'ticketId or userId is required' });
      }

      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const { id } = req.params;
      const message = await MessageRepository.findById(id);

      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      res.json(message);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async sendToUser(req, res) {
    try {
      const { receiverId, content, mediaType, mediaUrl } = req.body;

      if (!receiverId || !content) {
        return res.status(400).json({ error: 'receiverId and content are required' });
      }

      const message = await MessageRepository.createUserToUserMessage({
        senderId: req.userId,
        receiverId,
        content,
        mediaType,
        mediaUrl
      });

      // Emit socket.io event
      if (req.app.get('io')) {
        req.app.get('io').emit('user_message', {
          message,
          senderId: req.userId,
          receiverId
        });
      }

      res.status(201).json(message);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getConversations(req, res) {
    try {
      const conversations = await MessageRepository.findUserConversations(req.userId);
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async markAsRead(req, res) {
    try {
      const { messageIds } = req.body;

      if (!messageIds || !Array.isArray(messageIds)) {
        return res.status(400).json({ error: 'messageIds array is required' });
      }

      await MessageRepository.markAsRead(messageIds);
      res.json({ message: 'Messages marked as read' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getUnreadCount(req, res) {
    try {
      const count = await MessageRepository.getUnreadCount(req.userId);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

export default new MessageController();
