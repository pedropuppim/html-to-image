export const up = async (queryInterface, Sequelize) => {
  await queryInterface.addColumn('messages', 'metadata', {
    type: Sequelize.TEXT,
    allowNull: true,
  });
};

export const down = async (queryInterface) => {
  await queryInterface.removeColumn('messages', 'metadata');
};
