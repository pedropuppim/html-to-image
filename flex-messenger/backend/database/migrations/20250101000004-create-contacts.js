export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('contacts', {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    name: {
      type: Sequelize.STRING(100),
      allowNull: false,
    },
    phone: {
      type: Sequelize.STRING(20),
      allowNull: false,
      unique: true,
    },
    email: {
      type: Sequelize.STRING(100),
      allowNull: true,
    },
    avatar: {
      type: Sequelize.STRING(255),
      allowNull: true,
    },
    whatsapp_id: {
      type: Sequelize.STRING(100),
      allowNull: true,
    },
    is_group: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    notes: {
      type: Sequelize.TEXT,
      allowNull: true,
    },
    blocked: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
    },
    updated_at: {
      type: Sequelize.DATE,
      allowNull: false,
    },
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('contacts');
}
