import BaseRepository from './BaseRepository.js';
import { Contact } from '../models/index.js';
import { Op } from 'sequelize';

class ContactRepository extends BaseRepository {
  constructor() {
    super(Contact);
  }

  async findByPhone(phone) {
    return this.model.findOne({
      where: { phone }
    });
  }

  async findByWhatsAppId(whatsappId) {
    return this.model.findOne({
      where: { whatsappId }
    });
  }

  async findOrCreate(data) {
    const { phone, whatsappId, name, isGroup } = data;

    let contact = await this.findByPhone(phone);

    if (!contact) {
      contact = await this.model.create({
        phone,
        whatsappId,
        name,
        isGroup: isGroup || false
      });
    } else if (name && contact.name !== name) {
      // Update name if provided and different
      await contact.update({ name });
    }

    return contact;
  }

  async search(query) {
    return this.model.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.like]: `%${query}%` } },
          { phone: { [Op.like]: `%${query}%` } }
        ]
      },
      order: [['name', 'ASC']]
    });
  }

  async findGroups() {
    return this.model.findAll({
      where: { isGroup: true },
      order: [['name', 'ASC']]
    });
  }

  async findIndividuals() {
    return this.model.findAll({
      where: { isGroup: false },
      order: [['name', 'ASC']]
    });
  }
}

export default new ContactRepository();
