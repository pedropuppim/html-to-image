import BaseRepository from './BaseRepository.js';
import { Ticket, Contact, User, Sector, Message } from '../models/index.js';
import { Op } from 'sequelize';
import UserRepository from './UserRepository.js';
import WhatsAppService from '../services/WhatsAppService.js';

class TicketRepository extends BaseRepository {
  constructor() {
    super(Ticket);
  }

  async findAll(options = {}) {
    return this.model.findAll({
      ...options,
      include: [
        { model: Contact, as: 'contact' },
        { model: User, as: 'user', attributes: { exclude: ['password'] } },
        { model: Sector, as: 'sector' }
      ],
      order: [['createdAt', 'DESC']]
    });
  }

  async findAndCountAll(options = {}) {
    return this.model.findAndCountAll({
      ...options,
      include: [
        { model: Contact, as: 'contact' },
        { model: User, as: 'user', attributes: { exclude: ['password'] } },
        { model: Sector, as: 'sector' }
      ],
      order: [['createdAt', 'DESC']],
      distinct: true
    });
  }

  async findById(id, options = {}) {
    return this.model.findByPk(id, {
      ...options,
      include: [
        { model: Contact, as: 'contact' },
        { model: User, as: 'user', attributes: { exclude: ['password'] } },
        { model: Sector, as: 'sector' },
        {
          model: Message,
          as: 'messages',
          order: [['createdAt', 'ASC']]
        }
      ]
    });
  }

  async findOpenTicketByContact(contactId) {
    return this.model.findOne({
      where: {
        contactId,
        status: { [Op.notIn]: ['closed'] }
      },
      include: [
        { model: Contact, as: 'contact' },
        { model: User, as: 'user', attributes: { exclude: ['password'] } },
        { model: Sector, as: 'sector' }
      ]
    });
  }

  async findByStatus(status, options = {}) {
    return this.findAll({
      ...options,
      where: { status }
    });
  }

  async findBySector(sectorId, options = {}) {
    return this.findAll({
      ...options,
      where: { sectorId }
    });
  }

  async findByUser(userId, options = {}) {
    return this.findAll({
      ...options,
      where: { userId }
    });
  }

  async updateStatus(id, status, closedBy = null) {
    const ticket = await this.model.findByPk(id);
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    const updateData = { status };

    if (status === 'closed') {
      updateData.closedAt = new Date();
    }

    await ticket.update(updateData);
    return this.findById(id);
  }

  async assignToUser(id, userId, requireOnline = true) {
    const ticket = await this.model.findByPk(id);
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    // Verify user exists
    const user = await User.findByPk(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Only require online status for transfers, not for self-assignment
    if (requireOnline && user.status !== 'online') {
      throw new Error('User must be online to receive ticket assignments');
    }

    await ticket.update({
      userId,
      status: 'in_attendance'
    });

    return this.findById(id);
  }

  async transfer(id, targetUserId) {
    const ticket = await this.model.findByPk(id);
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    // Verify target user exists and is online
    const targetUser = await User.findByPk(targetUserId);
    if (!targetUser) {
      throw new Error('Target user not found');
    }

    if (targetUser.status !== 'online') {
      throw new Error('Target user must be online to receive transfers');
    }

    await ticket.update({
      userId: targetUserId,
      status: 'in_attendance'
    });

    return this.findById(id);
  }

  async assignToSector(id, sectorId) {
    const ticket = await this.model.findByPk(id);
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    await ticket.update({
      sectorId,
      status: 'waiting_attendance'
    });

    return this.findById(id);
  }

  async getTicketStats(options = {}) {
    const { startDate, endDate, userId, sectorId } = options;

    const where = {};
    if (startDate && endDate) {
      where.createdAt = { [Op.between]: [startDate, endDate] };
    }
    if (userId) {
      where.userId = userId;
    }
    if (sectorId) {
      where.sectorId = sectorId;
    }

    const tickets = await this.model.findAll({ where });

    const stats = {
      total: tickets.length,
      new: tickets.filter(t => t.status === 'new').length,
      waiting_sector: tickets.filter(t => t.status === 'waiting_sector').length,
      waiting_attendance: tickets.filter(t => t.status === 'waiting_attendance').length,
      in_attendance: tickets.filter(t => t.status === 'in_attendance').length,
      closed: tickets.filter(t => t.status === 'closed').length
    };

    return stats;
  }

  async findUserAccessibleTickets(userId, options = {}) {
    const { status, sectorId, limit, offset } = options;

    // Get user's accessible sectors through groups
    const userSectors = await UserRepository.getUserSectors(userId);
    const sectorIds = userSectors.map(s => s.id);

    const where = {
      [Op.or]: [
        // Tickets assigned to this user
        { userId },
        // Tickets in user's sectors that are waiting for attendance
        {
          sectorId: { [Op.in]: sectorIds },
          status: { [Op.in]: ['new', 'waiting_sector', 'waiting_attendance'] }
        },
        // Tickets without sector assignment (new tickets available to all)
        {
          sectorId: null,
          status: { [Op.in]: ['new', 'waiting_sector'] }
        }
      ]
    };

    // Apply additional filters
    if (status) {
      where.status = status;
    }
    if (sectorId) {
      where.sectorId = sectorId;
    }

    return this.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']]
    });
  }

  async createFromContact(contactId, sectorId, userId) {
    // Validate contact exists and is not a group
    const contact = await Contact.findByPk(contactId);
    if (!contact) {
      throw new Error('Contact not found');
    }
    if (contact.isGroup) {
      throw new Error('Cannot create ticket for group contacts');
    }

    // Check if there's already an open ticket for this contact
    const existingTicket = await this.findOpenTicketByContact(contactId);
    if (existingTicket) {
      throw new Error(`Contact already has an open ticket (Protocol: ${existingTicket.protocol})`);
    }

    // Validate sector exists
    const sector = await Sector.findByPk(sectorId);
    if (!sector) {
      throw new Error('Sector not found');
    }

    // Validate user exists
    const user = await User.findByPk(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Generate protocol
    const protocol = this.generateProtocol();

    // Create ticket
    const ticket = await this.model.create({
      protocol,
      contactId,
      sectorId,
      userId,
      status: 'in_attendance',
      priority: 'normal',
      startedAt: new Date()
    });

    // Send automatic WhatsApp message
    try {
      const message = `🤖 *${user.name}* iniciou um atendimento.\n\nSetor: *${sector.name}*\n\nProtocolo: #${protocol}`;
      await WhatsAppService.sendMessage(contact.phone, message);

      // Save automatic message to database
      await Message.create({
        ticketId: ticket.id,
        contactId: contact.id,
        type: 'text',
        content: message,
        isFromMe: true,
        read: true,
        isAutomatic: true
      });
    } catch (error) {
      console.error('Error sending automatic message:', error);
      // Don't throw - ticket was created successfully
    }

    // Return ticket with all related data
    return this.findById(ticket.id);
  }

  generateProtocol() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `TKT${timestamp}${random}`;
  }
}

export default new TicketRepository();
