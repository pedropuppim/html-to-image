import { Sequelize } from 'sequelize';
import databaseConfig from '../src/config/database.js';

const env = process.env.NODE_ENV || 'development';
const config = databaseConfig[env];

const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  config
);

export default sequelize;
