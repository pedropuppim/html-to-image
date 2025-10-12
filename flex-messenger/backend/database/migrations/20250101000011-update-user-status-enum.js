export const up = async (queryInterface, Sequelize) => {
  // Update all users with 'away' or 'busy' status to 'offline'
  await queryInterface.sequelize.query(
    "UPDATE users SET status = 'offline' WHERE status IN ('away', 'busy')"
  );

  // Change the enum type
  await queryInterface.changeColumn('users', 'status', {
    type: Sequelize.ENUM('online', 'offline'),
    defaultValue: 'offline',
    allowNull: false,
  });
};

export const down = async (queryInterface, Sequelize) => {
  await queryInterface.changeColumn('users', 'status', {
    type: Sequelize.ENUM('online', 'offline', 'away'),
    defaultValue: 'offline',
    allowNull: false,
  });
};
