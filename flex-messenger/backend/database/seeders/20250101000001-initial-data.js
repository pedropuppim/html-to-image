import bcrypt from 'bcryptjs';

export async function up(queryInterface, Sequelize) {
  const now = new Date();

  // Insert settings
  await queryInterface.bulkInsert('settings', [
    {
      key: 'company_name',
      group: 'Geral',
      label: 'Nome da Empresa',
      value: 'Flex Messenger',
      type: 'text',
      options: null,
      description: 'Nome da empresa exibido no sistema',
      created_at: now,
      updated_at: now,
    },
    {
      key: 'theme_color',
      group: 'Geral',
      label: 'Cor do Tema',
      value: '1',
      type: 'list',
      options: JSON.stringify({
        "1": "Verde (Padrão)",
        "2": "Azul",
        "3": "Roxo",
        "4": "Laranja"
      }),
      description: 'Cor principal do tema do sistema',
      created_at: now,
      updated_at: now,
    },
    {
      key: 'whatsapp_auto_reply',
      group: 'WhatsApp',
      label: 'Resposta Automática',
      value: 'true',
      type: 'boolean',
      options: null,
      description: 'Enviar mensagem automática ao receber novo atendimento',
      created_at: now,
      updated_at: now,
    },
    {
      key: 'welcome_message',
      group: 'WhatsApp',
      label: 'Mensagem de Boas-Vindas',
      value: 'Olá! Obrigado por entrar em contato. Um atendente responderá sua mensagem em breve.',
      type: 'text',
      options: null,
      description: 'Mensagem automática enviada ao iniciar conversa',
      created_at: now,
      updated_at: now,
    },
    {
      key: 'send_sector_list',
      group: 'Atendimento',
      label: 'Enviar Lista de Setores',
      value: 'true',
      type: 'boolean',
      options: null,
      description: 'Enviar lista de setores automaticamente para novos atendimentos',
      created_at: now,
      updated_at: now,
    },
    {
      key: 'max_tickets_per_agent',
      group: 'Atendimento',
      label: 'Máximo de Atendimentos por Agente',
      value: '10',
      type: 'number',
      options: null,
      description: 'Número máximo de atendimentos simultâneos que cada agente pode ter',
      created_at: now,
      updated_at: now,
    },
  ]);

  // Insert sectors
  await queryInterface.bulkInsert('sectors', [
    {
      id: 1,
      name: 'Customer Service',
      description: 'General customer service department',
      parent_sector_id: null,
      order: 1,
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      name: 'Technical Support',
      description: 'Specialized technical support',
      parent_sector_id: null,
      order: 2,
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 3,
      name: 'Sales',
      description: 'Sales department',
      parent_sector_id: null,
      order: 3,
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 4,
      name: 'Finance',
      description: 'Finance department',
      parent_sector_id: null,
      order: 4,
      active: true,
      created_at: now,
      updated_at: now,
    },
  ]);

  // Insert groups
  await queryInterface.bulkInsert('groups', [
    {
      id: 1,
      name: 'Administrators',
      description: 'System administrators group',
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      name: 'Agents',
      description: 'Customer service agents group',
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 3,
      name: 'Supervisors',
      description: 'Supervisors group',
      active: true,
      created_at: now,
      updated_at: now,
    },
  ]);

  // Associate groups with sectors
  await queryInterface.bulkInsert('group_sector', [
    { group_id: 1, sector_id: 1, created_at: now, updated_at: now },
    { group_id: 1, sector_id: 2, created_at: now, updated_at: now },
    { group_id: 1, sector_id: 3, created_at: now, updated_at: now },
    { group_id: 1, sector_id: 4, created_at: now, updated_at: now },
    { group_id: 2, sector_id: 1, created_at: now, updated_at: now },
    { group_id: 3, sector_id: 1, created_at: now, updated_at: now },
    { group_id: 3, sector_id: 2, created_at: now, updated_at: now },
  ]);

  // Insert admin user
  const passwordHash = await bcrypt.hash('admin123', 10);
  await queryInterface.bulkInsert('users', [
    {
      id: 1,
      name: 'Administrator',
      email: 'admin@flexmessenger.com',
      password: passwordHash,
      phone: null,
      avatar: null,
      role: 'admin',
      status: 'offline',
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      name: 'Agent User',
      email: 'agent@flexmessenger.com',
      password: passwordHash,
      phone: null,
      avatar: null,
      role: 'user',
      status: 'offline',
      active: true,
      created_at: now,
      updated_at: now,
    },
  ]);

  // Associate users with groups
  await queryInterface.bulkInsert('user_group', [
    {
      user_id: 1,
      group_id: 1,
      created_at: now,
      updated_at: now,
    },
    {
      user_id: 2,
      group_id: 2,
      created_at: now,
      updated_at: now,
    },
  ]);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('user_group', null, {});
  await queryInterface.bulkDelete('group_sector', null, {});
  await queryInterface.bulkDelete('users', null, {});
  await queryInterface.bulkDelete('groups', null, {});
  await queryInterface.bulkDelete('sectors', null, {});
  await queryInterface.bulkDelete('settings', null, {});
}
