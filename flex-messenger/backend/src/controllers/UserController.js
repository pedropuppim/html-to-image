import UserRepository from '../repositories/UserRepository.js';

class UserController {
  async index(req, res) {
    try {
      const users = await UserRepository.findAll();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const { id } = req.params;
      const user = await UserRepository.findById(id);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const { name, email, password, phone, role, groupIds } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email and password are required' });
      }

      // Check if email already exists
      const existingUser = await UserRepository.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'Email already in use' });
      }

      const user = await UserRepository.create({
        name,
        email,
        password,
        phone,
        role: role || 'user',
        groupIds
      });

      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { name, email, password, phone, avatar, role, status, active, groupIds } = req.body;

      const user = await UserRepository.update(id, {
        name,
        email,
        password,
        phone,
        avatar,
        role,
        status,
        active,
        groupIds
      });

      res.json(user);
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;

      // Don't actually delete, just deactivate
      const user = await UserRepository.update(id, { active: false });

      res.json({ message: 'User deactivated successfully', user });
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async getOnlineUsers(req, res) {
    try {
      const users = await UserRepository.findOnlineUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!['online', 'offline', 'away'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }

      const user = await UserRepository.updateStatus(id, status);
      res.json(user);
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }

  async getUserSectors(req, res) {
    try {
      const { id } = req.params;
      const sectors = await UserRepository.getUserSectors(id);
      res.json(sectors);
    } catch (error) {
      if (error.message === 'User not found') {
        return res.status(404).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  }
}

export default new UserController();
