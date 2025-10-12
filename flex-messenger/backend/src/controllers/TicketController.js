import TicketRepository from '../repositories/TicketRepository.js';

class TicketController {
  async index(req, res) {
    try {
      const { status, sectorId, userId, page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;
      const currentUserId = req.userId; // From auth middleware

      // Get user's accessible tickets (only their sectors + tickets they're handling)
      const result = await TicketRepository.findUserAccessibleTickets(currentUserId, {
        status,
        sectorId,
        userId,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({
        tickets: result.rows,
        total: result.count,
        page: parseInt(page),
        totalPages: Math.ceil(result.count / limit)
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const { id } = req.params;
      const ticket = await TicketRepository.findById(id);

      if (!ticket) {
        return res.status(404).json({ error: 'Ticket not found' });
      }

      res.json(ticket);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { status, userId, sectorId, priority } = req.body;

      const ticket = await TicketRepository.update(id, {
        status,
        userId,
        sectorId,
        priority
      });

      res.json(ticket);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const currentUserId = req.userId; // From auth middleware

      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      // If starting attendance, assign ticket to current user (no need to be online)
      if (status === 'in_attendance') {
        const ticket = await TicketRepository.assignToUser(id, currentUserId, false);
        return res.json(ticket);
      }

      const ticket = await TicketRepository.updateStatus(id, status);
      res.json(ticket);
    } catch (error) {
      if (error.message === 'Ticket not found') {
        return res.status(404).json({ error: error.message });
      }
      if (error.message === 'User not found' || error.message === 'User must be online to receive ticket assignments') {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async transfer(req, res) {
    try {
      const { id } = req.params;
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
      }

      const ticket = await TicketRepository.transfer(id, userId);
      res.json({ message: 'Ticket transferred successfully', ticket });
    } catch (error) {
      if (error.message === 'Ticket not found' || error.message === 'Target user not found') {
        return res.status(404).json({ error: error.message });
      }
      if (error.message === 'Target user must be online to receive transfers') {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async assignToUser(req, res) {
    try {
      const { id } = req.params;
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
      }

      const ticket = await TicketRepository.assignToUser(id, userId);
      res.json({ message: 'Ticket assigned successfully', ticket });
    } catch (error) {
      if (error.message === 'Ticket not found' || error.message === 'User not found') {
        return res.status(404).json({ error: error.message });
      }
      if (error.message === 'User must be online to receive ticket assignments') {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async assignToSector(req, res) {
    try {
      const { id } = req.params;
      const { sectorId } = req.body;

      if (!sectorId) {
        return res.status(400).json({ error: 'Sector ID is required' });
      }

      const ticket = await TicketRepository.assignToSector(id, sectorId);
      res.json({ message: 'Ticket assigned to sector successfully', ticket });
    } catch (error) {
      if (error.message === 'Ticket not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async getStats(req, res) {
    try {
      const { startDate, endDate, userId, sectorId } = req.query;

      const stats = await TicketRepository.getTicketStats({
        startDate,
        endDate,
        userId,
        sectorId
      });

      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async startFromContact(req, res) {
    try {
      const { contactId, sectorId } = req.body;
      const currentUserId = req.userId; // From auth middleware

      if (!contactId || !sectorId) {
        return res.status(400).json({ error: 'Contact ID and Sector ID are required' });
      }

      const ticket = await TicketRepository.createFromContact(
        contactId,
        sectorId,
        currentUserId
      );

      res.json(ticket);
    } catch (error) {
      if (error.message === 'Contact not found' || error.message === 'Sector not found' || error.message === 'User not found') {
        return res.status(404).json({ error: error.message });
      }
      if (error.message === 'Cannot create ticket for group contacts' || error.message.includes('already has an open ticket')) {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }
}

export default new TicketController();
