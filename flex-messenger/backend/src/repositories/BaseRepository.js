class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  async findAll(options = {}) {
    return this.model.findAll(options);
  }

  async findById(id, options = {}) {
    return this.model.findByPk(id, options);
  }

  async findOne(options = {}) {
    return this.model.findOne(options);
  }

  async create(data) {
    return this.model.create(data);
  }

  async update(id, data) {
    const record = await this.findById(id);
    if (!record) {
      throw new Error('Registro não encontrado');
    }
    return record.update(data);
  }

  async delete(id) {
    const record = await this.findById(id);
    if (!record) {
      throw new Error('Registro não encontrado');
    }
    return record.destroy();
  }

  async count(options = {}) {
    return this.model.count(options);
  }

  async findAndCountAll(options = {}) {
    return this.model.findAndCountAll(options);
  }
}

export default BaseRepository;
