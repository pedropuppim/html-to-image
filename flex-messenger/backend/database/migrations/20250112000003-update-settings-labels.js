export async function up(queryInterface, Sequelize) {
  // Update existing settings with labels
  await queryInterface.bulkUpdate('settings', { label: 'Nome da Empresa' }, { key: 'company_name' });
  await queryInterface.bulkUpdate('settings', { label: 'Cor do Tema' }, { key: 'theme_color' });
  await queryInterface.bulkUpdate('settings', { label: 'Resposta Automática' }, { key: 'whatsapp_auto_reply' });
  await queryInterface.bulkUpdate('settings', { label: 'Mensagem de Boas-Vindas' }, { key: 'welcome_message' });
  await queryInterface.bulkUpdate('settings', { label: 'Enviar Lista de Setores' }, { key: 'send_sector_list' });
  await queryInterface.bulkUpdate('settings', { label: 'Máximo de Atendimentos por Agente' }, { key: 'max_tickets_per_agent' });
}

export async function down(queryInterface, Sequelize) {
  // Reset labels to null
  await queryInterface.bulkUpdate('settings', { label: null }, {
    key: ['company_name', 'theme_color', 'whatsapp_auto_reply', 'welcome_message', 'send_sector_list', 'max_tickets_per_agent']
  });
}
