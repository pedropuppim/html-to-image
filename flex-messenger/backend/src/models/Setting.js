import { Model, DataTypes } from 'sequelize';
import sequelize from '../../database/connection.js';

class Setting extends Model {}

Setting.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    key: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    group: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    label: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    value: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    type: {
      type: DataTypes.ENUM('text', 'number', 'boolean', 'json', 'list'),
      defaultValue: 'text',
      allowNull: false,
    },
    options: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Setting',
    tableName: 'settings',
    timestamps: true,
    underscored: true,
    paranoid: true, // Soft delete
  }
);

export default Setting;
