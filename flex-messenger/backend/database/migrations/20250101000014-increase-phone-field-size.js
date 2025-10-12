export async function up(queryInterface, Sequelize) {
  // Increase phone field size to support WhatsApp group IDs
  await queryInterface.changeColumn('contacts', 'phone', {
    type: Sequelize.STRING(100),
    allowNull: false,
  });
}

export async function down(queryInterface, Sequelize) {
  // Revert back to original size
  await queryInterface.changeColumn('contacts', 'phone', {
    type: Sequelize.STRING(20),
    allowNull: false,
  });
}
