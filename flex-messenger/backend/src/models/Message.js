import { Model, DataTypes } from 'sequelize';
import sequelize from '../../database/connection.js';

class Message extends Model {}

Message.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    ticketId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'ticket_id',
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'sender_id',
    },
    receiverId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'receiver_id',
    },
    contactId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'contact_id',
    },
    whatsappMessageId: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'whatsapp_message_id',
    },
    type: {
      type: DataTypes.ENUM('text', 'image', 'audio', 'video', 'document', 'location', 'contact', 'sticker'),
      defaultValue: 'text',
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    mediaUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'media_url',
    },
    isFromMe: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      field: 'is_from_me',
    },
    read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'read_at',
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('metadata');
        return rawValue ? JSON.parse(rawValue) : null;
      },
      set(value) {
        this.setDataValue('metadata', value ? JSON.stringify(value) : null);
      }
    },
    isAutomatic: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      field: 'is_automatic',
    },
  },
  {
    sequelize,
    modelName: 'Message',
    tableName: 'messages',
    timestamps: true,
    underscored: true,
    paranoid: true, // Soft delete
  }
);

export default Message;
