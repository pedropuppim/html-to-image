import ContactRepository from '../repositories/ContactRepository.js';

class ContactController {
  async index(req, res) {
    try {
      const { type } = req.query;

      let contacts;
      if (type === 'group') {
        contacts = await ContactRepository.findGroups();
      } else if (type === 'individual') {
        contacts = await ContactRepository.findIndividuals();
      } else {
        contacts = await ContactRepository.findAll();
      }

      res.json(contacts);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async show(req, res) {
    try {
      const { id } = req.params;
      const contact = await ContactRepository.findById(id);

      if (!contact) {
        return res.status(404).json({ error: 'Contact not found' });
      }

      res.json(contact);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const { name, phone, whatsappId, email, isGroup } = req.body;

      if (!phone) {
        return res.status(400).json({ error: 'Phone is required' });
      }

      // Check if phone already exists
      const existingContact = await ContactRepository.findByPhone(phone);
      if (existingContact) {
        return res.status(400).json({ error: 'Phone already exists' });
      }

      const contact = await ContactRepository.create({
        name,
        phone,
        whatsappId,
        email,
        isGroup: isGroup || false
      });

      res.status(201).json(contact);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { name, phone, whatsappId, email, avatar } = req.body;

      const contact = await ContactRepository.update(id, {
        name,
        phone,
        whatsappId,
        email,
        avatar
      });

      res.json(contact);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      await ContactRepository.delete(id);
      res.json({ message: 'Contact deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async search(req, res) {
    try {
      const { q } = req.query;

      if (!q) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const contacts = await ContactRepository.search(q);
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

export default new ContactController();
