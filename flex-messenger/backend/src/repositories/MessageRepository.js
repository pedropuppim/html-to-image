import BaseRepository from './BaseRepository.js';
import { Message, User, Ticket, Contact } from '../models/index.js';
import { Op } from 'sequelize';

class MessageRepository extends BaseRepository {
  constructor() {
    super(Message);
  }

  async findAll(options = {}) {
    return this.model.findAll({
      ...options,
      include: [
        { model: User, as: 'sender', attributes: { exclude: ['password'] } },
        { model: User, as: 'receiver', attributes: { exclude: ['password'] } },
        { model: Ticket, as: 'ticket' }
      ],
      order: [['createdAt', 'ASC']]
    });
  }

  async findByTicket(ticketId, options = {}) {
    return this.findAll({
      ...options,
      where: { ticketId }
    });
  }

  async findUserToUserMessages(user1Id, user2Id, options = {}) {
    return this.findAll({
      ...options,
      where: {
        ticketId: null,
        [Op.or]: [
          { senderId: user1Id, receiverId: user2Id },
          { senderId: user2Id, receiverId: user1Id }
        ]
      }
    });
  }

  async findUserConversations(userId) {
    // Get all users that have had conversations with this user
    const messages = await this.model.findAll({
      where: {
        ticketId: null,
        [Op.or]: [
          { senderId: userId },
          { receiverId: userId }
        ]
      },
      include: [
        { model: User, as: 'sender', attributes: { exclude: ['password'] } },
        { model: User, as: 'receiver', attributes: { exclude: ['password'] } }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Extract unique users
    const users = new Map();
    messages.forEach(msg => {
      if (msg.senderId !== userId && !users.has(msg.senderId) && msg.sender) {
        users.set(msg.senderId, {
          otherUser: msg.sender,
          lastMessage: msg.content,
          lastMessageAt: msg.createdAt,
          unreadCount: 0 // TODO: implement unread count
        });
      }
      if (msg.receiverId !== userId && !users.has(msg.receiverId) && msg.receiver) {
        users.set(msg.receiverId, {
          otherUser: msg.receiver,
          lastMessage: msg.content,
          lastMessageAt: msg.createdAt,
          unreadCount: 0 // TODO: implement unread count
        });
      }
    });

    // Filtrar conversas inválidas (onde o outro usuário foi deletado)
    const conversations = Array.from(users.values()).filter(conv => conv.otherUser);

    return conversations;
  }

  async createTicketMessage(data) {
    const { ticketId, contactId, content, isFromMe, mediaType, mediaUrl } = data;

    // Verify ticket exists
    const ticket = await Ticket.findByPk(ticketId);
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    const message = await this.model.create({
      ticketId,
      contactId,
      content,
      isFromMe,
      mediaType,
      mediaUrl
    });

    return message;
  }

  async createUserToUserMessage(data) {
    const { senderId, receiverId, content, mediaType, mediaUrl } = data;

    // Verify users exist
    const sender = await User.findByPk(senderId);
    const receiver = await User.findByPk(receiverId);

    if (!sender || !receiver) {
      throw new Error('Sender or receiver not found');
    }

    const message = await this.model.create({
      senderId,
      receiverId,
      content,
      mediaType,
      mediaUrl,
      ticketId: null // User-to-user messages don't have tickets
    });

    return this.model.findByPk(message.id, {
      include: [
        { model: User, as: 'sender', attributes: { exclude: ['password'] } },
        { model: User, as: 'receiver', attributes: { exclude: ['password'] } }
      ]
    });
  }

  async markAsRead(messageIds) {
    await this.model.update(
      { isRead: true },
      { where: { id: messageIds } }
    );
  }

  async getUnreadCount(userId) {
    return this.model.count({
      where: {
        receiverId: userId,
        isRead: false,
        ticketId: null
      }
    });
  }

  async findGroupMessages(groupId, options = {}) {
    const { limit = 50, offset = 0 } = options;

    return this.model.findAll({
      where: {
        contactId: groupId,
        ticketId: null // Group messages don't have tickets
      },
      include: [
        { model: Contact, as: 'contact' }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'ASC']]
    });
  }

  async findGroupConversations() {
    // Get all groups that have messages
    const groups = await Contact.findAll({
      where: { isGroup: true },
      include: [{
        model: this.model,
        as: 'messages',
        separate: true,
        limit: 1,
        order: [['createdAt', 'DESC']]
      }]
    });

    return groups
      .filter(group => group.messages && group.messages.length > 0)
      .map(group => {
        const lastMessage = group.messages[0];
        return {
          id: group.id,
          name: group.name,
          whatsappId: group.whatsappId,
          avatar: group.avatar,
          lastMessage: lastMessage.content,
          lastMessageAt: lastMessage.createdAt
        };
      })
      .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
  }

  async sendGroupMessage(data) {
    const { contactId, content, mediaType, mediaUrl } = data;

    // Verify it's a group
    const contact = await Contact.findByPk(contactId);
    if (!contact || !contact.isGroup) {
      throw new Error('Contact is not a group');
    }

    return this.model.create({
      ticketId: null,
      contactId,
      content,
      type: mediaType || 'text',
      mediaUrl,
      isFromMe: true,
      read: true
    });
  }
}

export default new MessageRepository();
