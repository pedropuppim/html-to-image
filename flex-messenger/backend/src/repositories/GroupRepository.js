import BaseRepository from './BaseRepository.js';
import { Group, User, Sector } from '../models/index.js';

class GroupRepository extends BaseRepository {
  constructor() {
    super(Group);
  }

  async findAll(options = {}) {
    return this.model.findAll({
      ...options,
      include: [
        {
          model: User,
          as: 'users',
          through: { attributes: [] },
          attributes: { exclude: ['password'] }
        },
        {
          model: Sector,
          as: 'sectors',
          through: { attributes: [] }
        }
      ],
      order: [['name', 'ASC']]
    });
  }

  async findById(id, options = {}) {
    return this.model.findByPk(id, {
      ...options,
      include: [
        {
          model: User,
          as: 'users',
          through: { attributes: [] },
          attributes: { exclude: ['password'] }
        },
        {
          model: Sector,
          as: 'sectors',
          through: { attributes: [] }
        }
      ]
    });
  }

  async create(data) {
    const { userIds, sectorIds, ...groupData } = data;

    const group = await this.model.create(groupData);

    // Associate with users if provided
    if (userIds && userIds.length > 0) {
      await group.setUsers(userIds);
    }

    // Associate with sectors if provided
    if (sectorIds && sectorIds.length > 0) {
      await group.setSectors(sectorIds);
    }

    return this.findById(group.id);
  }

  async update(id, data) {
    const { userIds, sectorIds, ...groupData } = data;

    const group = await this.model.findByPk(id);
    if (!group) {
      throw new Error('Group not found');
    }

    await group.update(groupData);

    // Update users if provided
    if (userIds !== undefined) {
      await group.setUsers(userIds);
    }

    // Update sectors if provided
    if (sectorIds !== undefined) {
      await group.setSectors(sectorIds);
    }

    return this.findById(id);
  }

  async addUsersToGroup(groupId, userIds) {
    const group = await this.model.findByPk(groupId);
    if (!group) {
      throw new Error('Group not found');
    }

    await group.addUsers(userIds);
    return this.findById(groupId);
  }

  async removeUsersFromGroup(groupId, userIds) {
    const group = await this.model.findByPk(groupId);
    if (!group) {
      throw new Error('Group not found');
    }

    await group.removeUsers(userIds);
    return this.findById(groupId);
  }

  async addSectorsToGroup(groupId, sectorIds) {
    const group = await this.model.findByPk(groupId);
    if (!group) {
      throw new Error('Group not found');
    }

    await group.addSectors(sectorIds);
    return this.findById(groupId);
  }

  async removeSectorsFromGroup(groupId, sectorIds) {
    const group = await this.model.findByPk(groupId);
    if (!group) {
      throw new Error('Group not found');
    }

    await group.removeSectors(sectorIds);
    return this.findById(groupId);
  }
}

export default new GroupRepository();
