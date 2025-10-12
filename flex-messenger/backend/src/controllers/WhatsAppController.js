import WhatsAppService from '../services/WhatsAppService.js';
import ContactRepository from '../repositories/ContactRepository.js';
import TicketRepository from '../repositories/TicketRepository.js';
import MessageRepository from '../repositories/MessageRepository.js';

class WhatsAppController {
  async getQRCode(req, res) {
    try {
      const qr = WhatsAppService.getQRCode();
      if (!qr) {
        return res.status(404).json({ message: 'QR Code not available' });
      }
      res.json({ qrCode: qr });
    } catch (error) {
      res.status(500).json({ message: 'Error getting QR Code', error: error.message });
    }
  }

  async getStatus(req, res) {
    try {
      const isReady = WhatsAppService.isClientReady();
      res.json({
        ready: isReady,
        message: isReady ? 'WhatsApp connected' : 'WhatsApp disconnected'
      });
    } catch (error) {
      res.status(500).json({ message: 'Error checking status', error: error.message });
    }
  }

  async sendMessage(req, res) {
    try {
      const { phoneNumber, message, ticketId } = req.body;

      if (!phoneNumber || !message) {
        return res.status(400).json({ message: 'Phone number and message are required' });
      }

      // Check if WhatsApp is ready
      if (!WhatsAppService.isClientReady()) {
        return res.status(503).json({
          message: 'WhatsApp não está conectado. Por favor, conecte o WhatsApp em Cadastros > WhatsApp e escaneie o QR Code.'
        });
      }

      // Find or create contact
      let contact = await ContactRepository.findByPhone(phoneNumber);
      if (!contact) {
        contact = await ContactRepository.create({
          phone: phoneNumber,
          name: phoneNumber,
          isGroup: false
        });
      }

      // Find open ticket for this contact
      let ticket;
      if (ticketId) {
        ticket = await TicketRepository.findById(ticketId);
      } else {
        ticket = await TicketRepository.findOpenTicketByContact(contact.id);
      }

      // Send via WhatsApp
      await WhatsAppService.sendMessage(phoneNumber, message);

      // Save message to database if we have a ticket
      if (ticket) {
        const savedMessage = await MessageRepository.create({
          ticketId: ticket.id,
          contactId: contact.id,
          type: 'text',
          content: message,
          isFromMe: true,
          read: true
        });

        // Emit socket.io event
        if (req.app.get('io')) {
          req.app.get('io').emit('new_message', {
            ticket: await TicketRepository.findById(ticket.id),
            message: savedMessage,
            contact: contact
          });
        }

        return res.json({
          message: 'Message sent successfully',
          savedMessage
        });
      }

      res.json({ message: 'Message sent successfully (no ticket to save)' });
    } catch (error) {
      // Return more specific error messages
      if (error.message === 'WhatsApp client is not ready') {
        return res.status(503).json({
          message: 'WhatsApp não está conectado. Por favor, conecte o WhatsApp em Cadastros > WhatsApp e escaneie o QR Code.'
        });
      }

      res.status(500).json({ message: 'Error sending message', error: error.message });
    }
  }

  async logout(req, res) {
    try {
      await WhatsAppService.logout();
      res.json({ message: 'Logout successful' });
    } catch (error) {
      res.status(500).json({ message: 'Error logging out', error: error.message });
    }
  }

  async reset(req, res) {
    try {
      console.log('🔄 Resetando conexão WhatsApp...');
      await WhatsAppService.clearSession();
      res.json({ message: 'Sessão limpa com sucesso. Aguarde a reconexão...' });
    } catch (error) {
      res.status(500).json({ message: 'Erro ao resetar conexão', error: error.message });
    }
  }
}

export default new WhatsAppController();
