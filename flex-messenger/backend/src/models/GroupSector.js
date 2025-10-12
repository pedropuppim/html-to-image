import { Model, DataTypes } from 'sequelize';
import sequelize from '../../database/connection.js';

class GroupSector extends Model {}

GroupSector.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'group_id',
    },
    sectorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'sector_id',
    },
  },
  {
    sequelize,
    modelName: 'GroupSector',
    tableName: 'group_sector',
    timestamps: true,
    underscored: true,
  }
);

export default GroupSector;
