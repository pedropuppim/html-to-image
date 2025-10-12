import { Model, DataTypes } from 'sequelize';
import sequelize from '../../database/connection.js';

class Ticket extends Model {}

Ticket.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    protocol: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    contactId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'contact_id',
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'user_id',
    },
    sectorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'sector_id',
    },
    status: {
      type: DataTypes.ENUM('new', 'waiting_sector', 'waiting_attendance', 'in_attendance', 'closed'),
      defaultValue: 'new',
      allowNull: false,
    },
    priority: {
      type: DataTypes.ENUM('low', 'normal', 'high', 'urgent'),
      defaultValue: 'normal',
      allowNull: false,
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'started_at',
    },
    closedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'closed_at',
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
        max: 5,
      },
    },
  },
  {
    sequelize,
    modelName: 'Ticket',
    tableName: 'tickets',
    timestamps: true,
    underscored: true,
    paranoid: true, // Soft delete
  }
);

export default Ticket;
