export async function up(queryInterface, Sequelize) {
  // Add deleted_at column to all tables for soft delete
  const tables = [
    'users',
    'contacts',
    'tickets',
    'messages',
    'sectors',
    'groups',
    'settings'
  ];

  for (const table of tables) {
    await queryInterface.addColumn(table, 'deleted_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
  }
}

export async function down(queryInterface, Sequelize) {
  // Remove deleted_at column from all tables
  const tables = [
    'users',
    'contacts',
    'tickets',
    'messages',
    'sectors',
    'groups',
    'settings'
  ];

  for (const table of tables) {
    await queryInterface.removeColumn(table, 'deleted_at');
  }
}
