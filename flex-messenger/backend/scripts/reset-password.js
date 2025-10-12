import bcrypt from 'bcryptjs';
import sequelize from '../database/connection.js';
import { User } from '../src/models/index.js';

async function resetPassword() {
  try {
    await sequelize.authenticate();
    console.log('✓ Conectado ao banco de dados');

    const email = 'agent@flexmessenger.com';
    const newPassword = '123';

    const user = await User.findOne({ where: { email } });

    if (!user) {
      console.error(`❌ Usuário ${email} não encontrado`);
      process.exit(1);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await user.update({ password: hashedPassword });

    console.log(`✓ Senha do usuário ${email} atualizada para: ${newPassword}`);
    console.log(`✓ Hash gerado: ${hashedPassword}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  }
}

resetPassword();
