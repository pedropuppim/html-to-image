export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('tickets', {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    protocol: {
      type: Sequelize.STRING(50),
      allowNull: false,
      unique: true,
    },
    contact_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'contacts',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    user_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    sector_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'sectors',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    status: {
      type: Sequelize.ENUM('new', 'waiting_sector', 'waiting_attendance', 'in_attendance', 'closed'),
      defaultValue: 'new',
      allowNull: false,
    },
    priority: {
      type: Sequelize.ENUM('low', 'normal', 'high', 'urgent'),
      defaultValue: 'normal',
      allowNull: false,
    },
    subject: {
      type: Sequelize.STRING(255),
      allowNull: true,
    },
    started_at: {
      type: Sequelize.DATE,
      allowNull: false,
    },
    closed_at: {
      type: Sequelize.DATE,
      allowNull: true,
    },
    rating: {
      type: Sequelize.INTEGER,
      allowNull: true,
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
  await queryInterface.dropTable('tickets');
}
