export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('settings', 'label', {
    type: Sequelize.STRING(100),
    allowNull: true,
    after: 'group'
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('settings', 'label');
}
