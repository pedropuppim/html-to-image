import { Setting } from '../models/index.js';

class SettingController {
  async index(req, res) {
    try {
      const settings = await Setting.findAll({
        order: [['group', 'ASC'], ['key', 'ASC']]
      });

      // Group settings by group
      const grouped = settings.reduce((acc, setting) => {
        const group = setting.group || 'Outros';
        if (!acc[group]) {
          acc[group] = [];
        }
        acc[group].push(setting);
        return acc;
      }, {});

      res.json(grouped);
    } catch (error) {
      console.error('Error fetching settings:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const { key } = req.params;
      const setting = await Setting.findOne({ where: { key } });

      if (!setting) {
        return res.status(404).json({ error: 'Setting not found' });
      }

      res.json(setting);
    } catch (error) {
      console.error('Error fetching setting:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { key } = req.params;
      const { value } = req.body;

      const setting = await Setting.findOne({ where: { key } });

      if (!setting) {
        return res.status(404).json({ error: 'Setting not found' });
      }

      // Validate value based on type
      if (setting.type === 'number') {
        const numValue = parseFloat(value);
        if (isNaN(numValue)) {
          return res.status(400).json({ error: 'Value must be a number' });
        }
      }

      if (setting.type === 'boolean') {
        if (value !== 'true' && value !== 'false') {
          return res.status(400).json({ error: 'Value must be true or false' });
        }
      }

      if (setting.type === 'list' && setting.options) {
        const options = typeof setting.options === 'string'
          ? JSON.parse(setting.options)
          : setting.options;

        if (!options[value]) {
          return res.status(400).json({ error: 'Invalid option selected' });
        }
      }

      await setting.update({ value });

      res.json(setting);
    } catch (error) {
      console.error('Error updating setting:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const { key, group, value, type, options, description } = req.body;

      if (!key || !type) {
        return res.status(400).json({ error: 'Key and type are required' });
      }

      const existingSetting = await Setting.findOne({ where: { key } });
      if (existingSetting) {
        return res.status(400).json({ error: 'Setting with this key already exists' });
      }

      const setting = await Setting.create({
        key,
        group,
        value,
        type,
        options: options ? JSON.stringify(options) : null,
        description
      });

      res.status(201).json(setting);
    } catch (error) {
      console.error('Error creating setting:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const { key } = req.params;

      const setting = await Setting.findOne({ where: { key } });

      if (!setting) {
        return res.status(404).json({ error: 'Setting not found' });
      }

      await setting.destroy();

      res.json({ message: 'Setting deleted successfully' });
    } catch (error) {
      console.error('Error deleting setting:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

export default new SettingController();
