import BaseRepository from './BaseRepository.js';
import { User, Group, Sector } from '../models/index.js';
import bcrypt from 'bcryptjs';

class UserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  async findAll(options = {}) {
    return this.model.findAll({
      ...options,
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Group,
          as: 'groups',
          through: { attributes: [] },
          include: [
            {
              model: Sector,
              as: 'sectors',
              through: { attributes: [] }
            }
          ]
        }
      ]
    });
  }

  async findById(id, options = {}) {
    return this.model.findByPk(id, {
      ...options,
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Group,
          as: 'groups',
          through: { attributes: [] },
          include: [
            {
              model: Sector,
              as: 'sectors',
              through: { attributes: [] }
            }
          ]
        }
      ]
    });
  }

  async findByEmail(email) {
    return this.model.findOne({
      where: { email },
      include: [
        {
          model: Group,
          as: 'groups',
          through: { attributes: [] },
          include: [
            {
              model: Sector,
              as: 'sectors',
              through: { attributes: [] }
            }
          ]
        }
      ]
    });
  }

  async create(data) {
    const { groupIds, ...userData } = data;

    // Password will be hashed by the model hook
    const user = await this.model.create(userData);

    // Associate with groups if provided
    if (groupIds && groupIds.length > 0) {
      await user.setGroups(groupIds);
    }

    return this.findById(user.id);
  }

  async update(id, data) {
    const { password, groupIds, ...userData } = data;

    const user = await this.model.findByPk(id);
    if (!user) {
      throw new Error('User not found');
    }

    // Hash password if provided
    if (password) {
      const salt = await bcrypt.genSalt(10);
      userData.password = await bcrypt.hash(password, salt);
    }

    await user.update(userData);

    // Update groups if provided
    if (groupIds !== undefined) {
      await user.setGroups(groupIds);
    }

    return this.findById(id);
  }

  async findOnlineUsers() {
    return this.model.findAll({
      where: { status: 'online', active: true },
      attributes: { exclude: ['password'] }
    });
  }

  async updateStatus(id, status) {
    const user = await this.model.findByPk(id);
    if (!user) {
      throw new Error('User not found');
    }
    await user.update({ status });
    return user;
  }

  async getUserSectors(userId) {
    const user = await this.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const sectors = [];
    user.groups.forEach(group => {
      sectors.push(...group.sectors);
    });

    // Remove duplicates
    const uniqueSectors = [...new Map(sectors.map(s => [s.id, s])).values()];
    return uniqueSectors;
  }
}

export default new UserRepository();
