export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('messages', 'is_automatic', {
    type: Sequelize.BOOLEAN,
    defaultValue: false,
    allowNull: false,
    comment: 'Flag to identify automatic system messages (sector lists, validations, etc)',
  });

  // Add index for faster queries filtering automatic messages
  await queryInterface.addIndex('messages', ['is_automatic'], {
    name: 'idx_messages_is_automatic',
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeIndex('messages', 'idx_messages_is_automatic');
  await queryInterface.removeColumn('messages', 'is_automatic');
}
