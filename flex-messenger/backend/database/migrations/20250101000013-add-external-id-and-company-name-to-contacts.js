export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('contacts', 'external_id', {
    type: Sequelize.STRING(100),
    allowNull: true,
    comment: 'External system ID for integration purposes',
  });

  await queryInterface.addColumn('contacts', 'company_name', {
    type: Sequelize.STRING(200),
    allowNull: true,
    comment: 'Company name for business contacts',
  });

  // Add index on external_id for faster lookups
  await queryInterface.addIndex('contacts', ['external_id'], {
    name: 'idx_contacts_external_id',
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeIndex('contacts', 'idx_contacts_external_id');
  await queryInterface.removeColumn('contacts', 'company_name');
  await queryInterface.removeColumn('contacts', 'external_id');
}
