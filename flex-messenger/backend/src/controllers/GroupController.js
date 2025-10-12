import GroupRepository from '../repositories/GroupRepository.js';

class GroupController {
  async index(req, res) {
    try {
      const groups = await GroupRepository.findAll();
      res.json(groups);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const { id } = req.params;
      const group = await GroupRepository.findById(id);

      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }

      res.json(group);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const { name, description, userIds, sectorIds } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Name is required' });
      }

      const group = await GroupRepository.create({
        name,
        description,
        userIds,
        sectorIds
      });

      res.status(201).json(group);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { name, description, userIds, sectorIds } = req.body;

      const group = await GroupRepository.update(id, {
        name,
        description,
        userIds,
        sectorIds
      });

      res.json(group);
    } catch (error) {
      if (error.message === 'Group not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      await GroupRepository.delete(id);
      res.json({ message: 'Group deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async addUsers(req, res) {
    try {
      const { id } = req.params;
      const { userIds } = req.body;

      if (!userIds || !Array.isArray(userIds)) {
        return res.status(400).json({ error: 'userIds array is required' });
      }

      const group = await GroupRepository.addUsersToGroup(id, userIds);
      res.json(group);
    } catch (error) {
      if (error.message === 'Group not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async removeUsers(req, res) {
    try {
      const { id } = req.params;
      const { userIds } = req.body;

      if (!userIds || !Array.isArray(userIds)) {
        return res.status(400).json({ error: 'userIds array is required' });
      }

      const group = await GroupRepository.removeUsersFromGroup(id, userIds);
      res.json(group);
    } catch (error) {
      if (error.message === 'Group not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async addSectors(req, res) {
    try {
      const { id } = req.params;
      const { sectorIds } = req.body;

      if (!sectorIds || !Array.isArray(sectorIds)) {
        return res.status(400).json({ error: 'sectorIds array is required' });
      }

      const group = await GroupRepository.addSectorsToGroup(id, sectorIds);
      res.json(group);
    } catch (error) {
      if (error.message === 'Group not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async removeSectors(req, res) {
    try {
      const { id } = req.params;
      const { sectorIds } = req.body;

      if (!sectorIds || !Array.isArray(sectorIds)) {
        return res.status(400).json({ error: 'sectorIds array is required' });
      }

      const group = await GroupRepository.removeSectorsFromGroup(id, sectorIds);
      res.json(group);
    } catch (error) {
      if (error.message === 'Group not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }
}

export default new GroupController();
