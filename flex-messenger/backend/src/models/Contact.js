import { Model, DataTypes } from 'sequelize';
import sequelize from '../../database/connection.js';

class Contact extends Model {}

Contact.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    avatar: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    whatsappId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'whatsapp_id',
    },
    isGroup: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      field: 'is_group',
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    blocked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    externalId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'external_id',
    },
    companyName: {
      type: DataTypes.STRING(200),
      allowNull: true,
      field: 'company_name',
    },
  },
  {
    sequelize,
    modelName: 'Contact',
    tableName: 'contacts',
    timestamps: true,
    underscored: true,
    paranoid: true, // Soft delete
  }
);

export default Contact;
