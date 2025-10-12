import MessageRepository from '../repositories/MessageRepository.js';
import ContactRepository from '../repositories/ContactRepository.js';
import WhatsAppService from '../services/WhatsAppService.js';

class WhatsAppGroupController {
  // List all WhatsApp groups with conversations
  async index(req, res) {
    try {
      const groups = await MessageRepository.findGroupConversations();
      res.json(groups);
    } catch (error) {
      console.error('Erro ao carregar grupos WhatsApp:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Get a specific WhatsApp group details
  async show(req, res) {
    try {
      const { id } = req.params;
      const group = await ContactRepository.findById(id);

      if (!group || !group.isGroup) {
        return res.status(404).json({ error: 'WhatsApp group not found' });
      }

      res.json(group);
    } catch (error) {
      console.error('Erro ao carregar grupo WhatsApp:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Get messages from a WhatsApp group
  async getMessages(req, res) {
    try {
      const { id } = req.params;
      const { page = 1, limit = 50 } = req.query;
      const offset = (page - 1) * limit;

      // Verify group exists
      const group = await ContactRepository.findById(id);
      if (!group || !group.isGroup) {
        return res.status(404).json({ error: 'WhatsApp group not found' });
      }

      const messages = await MessageRepository.findGroupMessages(id, { limit, offset });

      res.json({
        group,
        messages,
        page: parseInt(page),
        limit: parseInt(limit)
      });
    } catch (error) {
      console.error('Erro ao carregar mensagens do grupo:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Send message to a WhatsApp group
  async sendMessage(req, res) {
    try {
      const { id } = req.params;
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Verify group exists
      const group = await ContactRepository.findById(id);
      if (!group || !group.isGroup) {
        return res.status(404).json({ error: 'WhatsApp group not found' });
      }

      // Check if WhatsApp is ready
      if (!WhatsAppService.isClientReady()) {
        return res.status(503).json({
          error: 'WhatsApp não está conectado. Por favor, conecte o WhatsApp em Cadastros > WhatsApp e escaneie o QR Code.'
        });
      }

      // Send message via WhatsApp
      await WhatsAppService.sendMessage(group.whatsappId, message);

      // Save message to database
      const savedMessage = await MessageRepository.sendGroupMessage({
        contactId: group.id,
        content: message
      });

      // Emit socket.io event
      if (req.app.get('io')) {
        req.app.get('io').emit('group_message', {
          group,
          message: savedMessage,
          sender: {
            name: 'System',
            isMe: true
          }
        });
      }

      res.json({
        message: 'Message sent successfully',
        savedMessage
      });
    } catch (error) {
      console.error('Erro ao enviar mensagem para grupo:', error);

      // Return more specific error messages
      if (error.message === 'WhatsApp client is not ready') {
        return res.status(503).json({
          error: 'WhatsApp não está conectado. Por favor, conecte o WhatsApp em Cadastros > WhatsApp e escaneie o QR Code.'
        });
      }

      res.status(500).json({ error: error.message });
    }
  }
}

export default new WhatsAppGroupController();
