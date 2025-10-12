import { Model, DataTypes } from 'sequelize';
import sequelize from '../../database/connection.js';

class Sector extends Model {}

Sector.init(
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
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    parentSectorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'parent_sector_id',
    },
    order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Sector',
    tableName: 'sectors',
    timestamps: true,
    underscored: true,
    paranoid: true, // Soft delete
  }
);

export default Sector;
