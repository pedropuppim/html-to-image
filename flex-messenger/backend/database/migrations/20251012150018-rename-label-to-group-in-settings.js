export async function up(queryInterface, Sequelize) {
  await queryInterface.renameColumn('settings', 'label', 'group');
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.renameColumn('settings', 'group', 'label');
}
