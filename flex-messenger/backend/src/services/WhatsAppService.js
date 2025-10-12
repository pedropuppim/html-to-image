import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode';
import { Contact, Ticket, Message, Setting, Sector } from '../models/index.js';
import { Op } from 'sequelize';

class WhatsAppService {
  constructor() {
    this.client = null;
    this.qrCode = null;
    this.isReady = false;
    this.io = null;
    // Map to track sector selection context: ticketId -> parentSectorId
    this.sectorSelectionContext = new Map();
    this.initializationTimeout = null;
    this.sessionPath = process.env.WHATSAPP_SESSION_PATH || './whatsapp-session';
  }

  setSocketIO(io) {
    this.io = io;
  }

  async clearSession() {
    try {
      const fs = await import('fs');
      const path = await import('path');

      if (fs.existsSync(this.sessionPath)) {
        console.log('Removendo sessão corrompida do WhatsApp...');
        fs.rmSync(this.sessionPath, { recursive: true, force: true });
        console.log('Sessão removida com sucesso');
      }
    } catch (error) {
      console.error('Erro ao remover sessão:', error);
    }
  }

  async initialize() {
    try {
      console.log('Iniciando cliente WhatsApp...');

      // Timeout de 3 minutos (180 segundos)
      this.initializationTimeout = setTimeout(async () => {
        if (!this.isReady) {
          console.error('⚠️  Timeout de inicialização do WhatsApp (3 minutos)');
          console.log('Limpando sessão e tentando novamente...');

          // Destruir cliente atual
          if (this.client) {
            try {
              await this.client.destroy();
            } catch (err) {
              console.error('Erro ao destruir cliente:', err);
            }
          }

          // Limpar sessão
          await this.clearSession();

          // Emitir evento de erro
          if (this.io) {
            this.io.emit('whatsapp_timeout', {
              message: 'Tempo limite de inicialização excedido. Sessão foi removida. Recarregue a página para gerar novo QR Code.'
            });
          }

          // Tentar reinicializar
          setTimeout(() => {
            console.log('Tentando reinicializar WhatsApp...');
            this.initialize().catch(err => {
              console.error('Erro ao reinicializar:', err);
            });
          }, 5000); // Aguardar 5 segundos antes de tentar novamente
        }
      }, 180000); // 3 minutos

      this.client = new Client({
        authStrategy: new LocalAuth({
          dataPath: this.sessionPath,
        }),
        puppeteer: {
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
          ],
        },
      });

      this.client.on('qr', async (qr) => {
        console.log('QR Code received');
        this.qrCode = await qrcode.toDataURL(qr);
        if (this.io) {
          this.io.emit('qr', this.qrCode);
        }
      });

      this.client.on('ready', () => {
        console.log('✓ WhatsApp Client is ready!');
        this.isReady = true;

        // Limpar timeout de inicialização
        if (this.initializationTimeout) {
          clearTimeout(this.initializationTimeout);
          this.initializationTimeout = null;
        }

        if (this.io) {
          this.io.emit('ready');
        }
      });

      this.client.on('authenticated', () => {
        console.log('WhatsApp authenticated');
        if (this.io) {
          this.io.emit('authenticated');
        }
      });

      this.client.on('auth_failure', (msg) => {
        console.error('Authentication failed', msg);
        if (this.io) {
          this.io.emit('auth_failure', msg);
        }
      });

      this.client.on('disconnected', (reason) => {
        console.log('WhatsApp disconnected:', reason);
        this.isReady = false;
        if (this.io) {
          this.io.emit('disconnected', reason);
        }
      });

      this.client.on('message', async (message) => {
        await this.handleIncomingMessage(message);
      });

      console.log('Inicializando conexão com WhatsApp Web...');
      await this.client.initialize();
      console.log('Comando de inicialização enviado');
    } catch (error) {
      console.error('Erro ao inicializar WhatsApp:', error);

      // Limpar timeout
      if (this.initializationTimeout) {
        clearTimeout(this.initializationTimeout);
        this.initializationTimeout = null;
      }

      throw error;
    }
  }

  async handleIncomingMessage(message) {
    try {
      // Ignore messages sent by me
      if (message.fromMe) {
        return;
      }

      const chat = await message.getChat();
      const isGroup = chat.isGroup;

      // Ignore status broadcasts (not real groups)
      if (isGroup && chat.id._serialized.includes('status@broadcast')) {
        console.log('Ignoring status@broadcast message');
        return;
      }

      if (isGroup) {
        // Handle group messages separately
        await this.handleGroupMessage(message, chat);
        return;
      }

      // Handle individual contact messages
      const contact = await message.getContact();
      const phoneNumber = contact.number;
      const contactName = contact.pushname || contact.name || phoneNumber;

      console.log(`Message received from: ${contactName} (${phoneNumber})`);

      // Find or create contact
      let contactDB = await Contact.findOne({ where: { phone: phoneNumber } });

      if (!contactDB) {
        contactDB = await Contact.create({
          name: contactName,
          phone: phoneNumber,
          whatsappId: contact.id._serialized,
          isGroup: false,
        });
        console.log('New contact created:', contactDB.id);
      }

      // Check if there's an open ticket for this contact
      let ticket = await Ticket.findOne({
        where: {
          contactId: contactDB.id,
          status: {
            [Op.notIn]: ['closed'],
          },
        },
        order: [['createdAt', 'DESC']],
      });

      // Check if should send sector list automatically
      const sendSectorListSetting = await Setting.findOne({
        where: { key: 'send_sector_list' }
      });
      const shouldSendSectorList = sendSectorListSetting && sendSectorListSetting.value === 'true';

      // If no open ticket exists, create a new one
      if (!ticket) {
        const protocol = this.generateProtocol();
        ticket = await Ticket.create({
          protocol,
          contactId: contactDB.id,
          status: 'new',
          priority: 'normal',
          startedAt: new Date(),
        });
        console.log('New ticket created:', ticket.protocol);

        if (shouldSendSectorList) {
          // Send root sectors list
          await this.sendSectorList(phoneNumber, null, ticket.id, contactDB.id);
          // Update ticket status to waiting_sector
          await ticket.update({ status: 'waiting_sector' });
          // Initialize context
          this.sectorSelectionContext.set(ticket.id, null);
        } else {
          // Send welcome message
          const welcomeMessage = await Setting.findOne({
            where: { key: 'welcome_message' }
          });

          if (welcomeMessage && welcomeMessage.value) {
            await this.sendMessage(phoneNumber, welcomeMessage.value);
          }
        }
      } else {
        // Ticket exists, check if it needs sector selection
        if (shouldSendSectorList && ticket.status === 'new' && !ticket.sectorId) {
          // Send root sectors list
          await this.sendSectorList(phoneNumber, null, ticket.id, contactDB.id);
          // Update ticket status to waiting_sector
          await ticket.update({ status: 'waiting_sector' });
          // Initialize context
          this.sectorSelectionContext.set(ticket.id, null);
        }
      }

      // Check if ticket is waiting for sector selection
      if (ticket.status === 'waiting_sector' && message.body) {
        await this.handleSectorSelection(ticket, contactDB, message.body, phoneNumber);
      }

      // Save message to database
      const messageDB = await Message.create({
        ticketId: ticket.id,
        contactId: contactDB.id,
        whatsappMessageId: message.id._serialized,
        type: this.getMessageType(message),
        content: message.body || '',
        isFromMe: false,
        read: false,
      });

      // Emit event via socket.io
      if (this.io) {
        this.io.emit('new_message', {
          ticket,
          message: messageDB,
          contact: contactDB,
        });
      }

      console.log('Message saved to database:', messageDB.id);
    } catch (error) {
      console.error('Error processing message:', error);
    }
  }

  async handleSectorSelection(ticket, contact, messageBody, phoneNumber) {
    try {
      const choice = parseInt(messageBody.trim());

      if (isNaN(choice)) {
        // Not a number, resend sector list with feedback
        const feedbackMessage = '❌ Por favor, digite apenas o *número* correspondente ao setor desejado.';
        await this.sendMessage(phoneNumber, feedbackMessage);
        await this.saveAutomaticMessage(ticket.id, contact.id, feedbackMessage);

        // Get current context to resend the correct sector list
        const currentParentId = this.sectorSelectionContext.get(ticket.id) || null;
        await this.sendSectorList(phoneNumber, currentParentId, ticket.id, contact.id);
        return;
      }

      // Get current context (parent sector id)
      const currentParentId = this.sectorSelectionContext.get(ticket.id) || null;

      // If choice is 0 and we're in a child context, go back to parent
      if (choice === 0 && currentParentId !== null) {
        // Find parent sector to get its parent
        const parentSector = await Sector.findByPk(currentParentId);
        const newParentId = parentSector ? parentSector.parentSectorId : null;

        // Update context
        this.sectorSelectionContext.set(ticket.id, newParentId);

        // Send sector list for the new parent
        await this.sendSectorList(phoneNumber, newParentId, ticket.id, contact.id);

        return;
      }

      // Get available sectors for current context
      const availableSectors = await Sector.findAll({
        where: {
          active: true,
          parentSectorId: currentParentId
        },
        order: [['name', 'ASC']]
      });

      if (choice < 1 || choice > availableSectors.length) {
        const invalidMessage = '❌ Setor inválido. Por favor, escolha um número válido da lista.';
        await this.sendMessage(phoneNumber, invalidMessage);
        await this.saveAutomaticMessage(ticket.id, contact.id, invalidMessage);
        return;
      }

      // Get selected sector
      const selectedSector = availableSectors[choice - 1];

      // Check if selected sector has children
      const childSectors = await Sector.findAll({
        where: {
          active: true,
          parentSectorId: selectedSector.id
        }
      });

      if (childSectors.length > 0) {
        // Sector has children, show them
        this.sectorSelectionContext.set(ticket.id, selectedSector.id);
        await this.sendSectorList(phoneNumber, selectedSector.id, ticket.id, contact.id);
      } else {
        // No children, assign sector to ticket
        await ticket.update({
          sectorId: selectedSector.id,
          status: 'waiting_attendance'
        });

        // Clear context
        this.sectorSelectionContext.delete(ticket.id);

        // Send confirmation
        const confirmationMessage = `✅ Seu atendimento foi direcionado para: *${selectedSector.name}*\n\nAguarde que em breve um atendente irá te responder.\n\nProtocolo: #${ticket.protocol}`;
        await this.sendMessage(phoneNumber, confirmationMessage);
        await this.saveAutomaticMessage(ticket.id, contact.id, confirmationMessage);

        // Emit socket event for ticket update
        if (this.io) {
          this.io.emit('ticket_updated', {
            ticket: await ticket.reload({
              include: [
                { model: Contact, as: 'contact' },
                { model: Sector, as: 'sector' }
              ]
            })
          });
        }
      }
    } catch (error) {
      console.error('Error handling sector selection:', error);
    }
  }

  async saveAutomaticMessage(ticketId, contactId, content) {
    try {
      const messageDB = await Message.create({
        ticketId,
        contactId,
        type: 'text',
        content,
        isFromMe: true,
        read: true,
        isAutomatic: true
      });

      // Emit socket event
      if (this.io) {
        this.io.emit('new_message', {
          ticketId,
          message: messageDB,
          contactId
        });
      }

      return messageDB;
    } catch (error) {
      console.error('Error saving automatic message:', error);
    }
  }

  async handleGroupMessage(message, chat) {
    try {
      const groupName = chat.name;
      const groupId = chat.id._serialized;
      const sender = await message.getContact();
      const senderName = sender.pushname || sender.name || sender.number;
      const senderNumber = sender.number;
      const senderWhatsappId = sender.id._serialized;

      console.log(`Group message received from: ${senderName} in group: ${groupName}`);

      // Find or create group contact
      let groupContact = await Contact.findOne({ where: { whatsappId: groupId } });

      if (!groupContact) {
        groupContact = await Contact.create({
          name: groupName,
          phone: groupId, // Use groupId as phone for groups
          whatsappId: groupId,
          isGroup: true,
        });
        console.log('New group contact created:', groupContact.id);
      } else if (groupContact.name !== groupName) {
        // Update group name if changed
        await groupContact.update({ name: groupName });
      }

      // Find or create sender contact (individual person who sent the message)
      let senderContact = await Contact.findOne({ where: { phone: senderNumber } });

      if (!senderContact) {
        senderContact = await Contact.create({
          name: senderName,
          phone: senderNumber,
          whatsappId: senderWhatsappId,
          isGroup: false,
        });
        console.log('New sender contact created:', senderContact.id);
      } else if (senderContact.name !== senderName) {
        // Update sender name if changed
        await senderContact.update({ name: senderName });
      }

      // Save group message to database (without ticket)
      const messageDB = await Message.create({
        ticketId: null, // No ticket for group messages
        contactId: groupContact.id,
        whatsappMessageId: message.id._serialized,
        type: this.getMessageType(message),
        content: message.body || '',
        isFromMe: false,
        read: false,
        metadata: {
          senderName,
          senderNumber: sender.number,
          senderWhatsappId: sender.id._serialized
        }
      });

      // Emit event via socket.io
      if (this.io) {
        this.io.emit('group_message', {
          group: groupContact,
          message: messageDB,
          sender: {
            name: senderName,
            number: sender.number
          }
        });
      }

      console.log('Group message saved to database:', messageDB.id);
    } catch (error) {
      console.error('Error processing group message:', error);
    }
  }

  async sendSectorList(phoneNumber, parentSectorId = null, ticketId = null, contactId = null) {
    try {
      const whereClause = { active: true };

      // If parentSectorId is provided, only get child sectors
      // If null, only get root sectors (parentSectorId is null)
      whereClause.parentSectorId = parentSectorId;

      const sectors = await Sector.findAll({
        where: whereClause,
        order: [['name', 'ASC']],
      });

      if (sectors.length === 0) {
        const noSectorMessage = 'Nenhum setor disponível no momento.';
        await this.sendMessage(phoneNumber, noSectorMessage);
        if (ticketId && contactId) {
          await this.saveAutomaticMessage(ticketId, contactId, noSectorMessage);
        }
        return;
      }

      let message = parentSectorId
        ? '*Escolha um subsetor:*\n\n'
        : '*Selecione um setor:*\n\n';

      sectors.forEach((sector, index) => {
        message += `${index + 1}. ${sector.name}\n`;
        if (sector.description) {
          message += `   _${sector.description}_\n`;
        }
      });

      if (parentSectorId) {
        message += '\n_Digite 0 para voltar ou o número da sua escolha_';
      } else {
        message += '\n_Digite o número da sua escolha_';
      }

      await this.sendMessage(phoneNumber, message);

      // Save automatic message to database if ticket context is available
      if (ticketId && contactId) {
        await this.saveAutomaticMessage(ticketId, contactId, message);
      }

      console.log('Sector list sent to:', phoneNumber, 'parent:', parentSectorId);
    } catch (error) {
      console.error('Error sending sector list:', error);
    }
  }

  getMessageType(message) {
    if (message.hasMedia) {
      if (message.type === 'image') return 'image';
      if (message.type === 'audio' || message.type === 'ptt') return 'audio';
      if (message.type === 'video') return 'video';
      if (message.type === 'document') return 'document';
      if (message.type === 'sticker') return 'sticker';
    }
    if (message.type === 'location') return 'location';
    if (message.type === 'vcard') return 'contact';
    return 'text';
  }

  generateProtocol() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `TKT${timestamp}${random}`;
  }

  async sendMessage(phoneNumber, message) {
    if (!this.isReady) {
      throw new Error('WhatsApp client is not ready');
    }

    try {
      const chatId = phoneNumber.includes('@c.us') ? phoneNumber : `${phoneNumber}@c.us`;
      await this.client.sendMessage(chatId, message);
      console.log(`Message sent to ${phoneNumber}`);
      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  getQRCode() {
    return this.qrCode;
  }

  isClientReady() {
    return this.isReady;
  }

  async logout() {
    if (this.client) {
      await this.client.logout();
      this.isReady = false;
    }
  }

  async destroy() {
    if (this.client) {
      await this.client.destroy();
      this.client = null;
      this.isReady = false;
    }
  }
}

export default new WhatsAppService();
