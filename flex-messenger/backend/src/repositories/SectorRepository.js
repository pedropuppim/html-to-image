import BaseRepository from './BaseRepository.js';
import { Sector } from '../models/index.js';

class SectorRepository extends BaseRepository {
  constructor() {
    super(Sector);
  }

  async findAll(options = {}) {
    return this.model.findAll({
      ...options,
      include: [
        { model: Sector, as: 'parentSector' },
        { model: Sector, as: 'childSectors' }
      ],
      order: [['name', 'ASC']]
    });
  }

  async findById(id, options = {}) {
    return this.model.findByPk(id, {
      ...options,
      include: [
        { model: Sector, as: 'parentSector' },
        { model: Sector, as: 'childSectors' }
      ]
    });
  }

  async findRootSectors() {
    return this.model.findAll({
      where: { parentSectorId: null },
      include: [
        { model: Sector, as: 'childSectors' }
      ],
      order: [['name', 'ASC']]
    });
  }

  async findChildSectors(parentSectorId) {
    return this.model.findAll({
      where: { parentSectorId },
      include: [
        { model: Sector, as: 'childSectors' }
      ],
      order: [['name', 'ASC']]
    });
  }

  async getSectorTree() {
    // Fetch all sectors
    const allSectors = await this.model.findAll({
      include: [
        { model: Sector, as: 'parentSector' }
      ],
      order: [['name', 'ASC']]
    });

    // Build tree structure recursively
    const buildTree = (parentId = null) => {
      return allSectors
        .filter(sector => sector.parentSectorId === parentId)
        .map(sector => {
          const sectorData = sector.toJSON();
          const children = buildTree(sector.id);
          return {
            ...sectorData,
            children: children.length > 0 ? children : undefined
          };
        });
    };

    // Return root sectors with full tree
    return buildTree(null);
  }

  async getSectorList() {
    // Returns a formatted list of sectors for WhatsApp
    const sectors = await this.findAll();
    let message = '*Setores disponíveis:*\n\n';

    sectors.forEach((sector, index) => {
      const prefix = sector.parentSectorId ? '  ↳ ' : '';
      message += `${prefix}${index + 1}. ${sector.name}\n`;
    });

    message += '\n_Digite o número do setor desejado_';
    return message;
  }
}

export default new SectorRepository();
