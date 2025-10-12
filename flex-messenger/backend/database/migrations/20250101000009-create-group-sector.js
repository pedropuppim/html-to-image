export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('group_sector', {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    group_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'groups',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    sector_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: {
        model: 'sectors',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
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

  await queryInterface.addIndex('group_sector', ['group_id', 'sector_id'], {
    unique: true,
    name: 'group_sector_unique',
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('group_sector');
}
