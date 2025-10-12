export async function up(queryInterface, Sequelize) {
  // Add label column
  await queryInterface.addColumn('settings', 'label', {
    type: Sequelize.STRING(100),
    allowNull: true,
    after: 'key'
  });

  // Add options column (JSON)
  await queryInterface.addColumn('settings', 'options', {
    type: Sequelize.JSON,
    allowNull: true,
    after: 'type'
  });

  // Alter type enum to include 'list'
  await queryInterface.changeColumn('settings', 'type', {
    type: Sequelize.ENUM('text', 'number', 'boolean', 'json', 'list'),
    defaultValue: 'text',
    allowNull: false,
  });
}

export async function down(queryInterface, Sequelize) {
  // Remove options column
  await queryInterface.removeColumn('settings', 'options');

  // Remove label column
  await queryInterface.removeColumn('settings', 'label');

  // Revert type enum (note: MySQL requires recreation of enum)
  await queryInterface.changeColumn('settings', 'type', {
    type: Sequelize.ENUM('text', 'number', 'boolean', 'json'),
    defaultValue: 'text',
    allowNull: false,
  });
}
