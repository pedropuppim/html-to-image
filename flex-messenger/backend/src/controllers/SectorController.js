import SectorRepository from '../repositories/SectorRepository.js';

class SectorController {
  async index(req, res) {
    try {
      const { type } = req.query;

      let sectors;
      if (type === 'root') {
        sectors = await SectorRepository.findRootSectors();
      } else if (type === 'tree') {
        sectors = await SectorRepository.getSectorTree();
      } else {
        sectors = await SectorRepository.findAll();
      }

      res.json(sectors);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const { id } = req.params;
      const sector = await SectorRepository.findById(id);

      if (!sector) {
        return res.status(404).json({ error: 'Sector not found' });
      }

      res.json(sector);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const { name, description, parentSectorId } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Name is required' });
      }

      const sector = await SectorRepository.create({
        name,
        description,
        parentSectorId
      });

      res.status(201).json(sector);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { name, description, parentSectorId } = req.body;

      const sector = await SectorRepository.update(id, {
        name,
        description,
        parentSectorId
      });

      res.json(sector);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      await SectorRepository.delete(id);
      res.json({ message: 'Sector deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getChildSectors(req, res) {
    try {
      const { id } = req.params;
      const sectors = await SectorRepository.findChildSectors(id);
      res.json(sectors);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

export default new SectorController();
