import { Model, DataTypes } from 'sequelize';
import sequelize from '../../database/connection.js';

class UserGroup extends Model {}

UserGroup.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id',
    },
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'group_id',
    },
  },
  {
    sequelize,
    modelName: 'UserGroup',
    tableName: 'user_group',
    timestamps: true,
    underscored: true,
  }
);

export default UserGroup;
