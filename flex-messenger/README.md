# Flex-Messenger

Sistema de atendimento via WhatsApp integrado com whatsapp-web.js, desenvolvido com Node.js, React e MySQL.

## Arquitetura

### Backend
- **Node.js 22** com ES Modules
- **Express** para API REST
- **Sequelize** com migrations e seeders
- **MySQL** como banco de dados
- **WhatsApp Web.js** para integração com WhatsApp
- **Socket.IO** para comunicação em tempo real
- **Padrão Repository** para acesso a dados

### Frontend
- **React 18**
- **Vite** como bundler
- **React Router** para navegação
- **Axios** para requisições HTTP
- **Socket.IO Client** para tempo real

## Estrutura de Pastas

```
flex-messenger/
├── backend/
│   ├── src/
│   │   ├── config/          # Configurações (database, etc)
│   │   ├── controllers/     # Controllers da API
│   │   ├── models/          # Models do Sequelize
│   │   ├── repositories/    # Regras de negócio + acesso ao banco
│   │   ├── services/        # Serviços externos (WhatsApp, S3, SendGrid, etc)
│   │   ├── routes/          # Rotas da API
│   │   ├── middlewares/     # Middlewares
│   │   └── server.js        # Arquivo principal
│   ├── database/
│   │   ├── migrations/      # Migrations do banco
│   │   ├── seeders/         # Seeders iniciais
│   │   ├── connection.js    # Conexão Sequelize
│   │   ├── migrate.js       # Script de migration
│   │   └── seed.js          # Script de seed
│   ├── .env                 # Variáveis de ambiente
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/      # Componentes reutilizáveis
    │   ├── pages/           # Páginas da aplicação
    │   ├── services/        # Serviços (API, etc)
    │   ├── App.jsx          # Componente principal
    │   └── main.jsx         # Entry point
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## Entidades do Banco de Dados

1. **usuarios** - Atendentes do sistema
2. **grupos** - Grupos de permissões
3. **setores** - Setores de atendimento (com hierarquia pai/filho)
4. **contatos** - Clientes/Contatos do WhatsApp
5. **atendimentos** - Atendimentos (grupo de mensagens)
6. **mensagens** - Mensagens trocadas
7. **configuracoes** - Configurações do sistema
8. **usuario_grupo** - Relação N:N entre usuários e grupos
9. **grupo_setor** - Relação N:N entre grupos e setores

## Status de Atendimento

- `novo` - Atendimento recém-criado
- `aguardando_setor` - Aguardando definição de setor
- `aguardando_atendimento` - Aguardando atribuição de atendente
- `em_atendimento` - Sendo atendido
- `finalizado` - Finalizado

## Instalação e Configuração

### Pré-requisitos
- Node.js 22 ou superior
- MySQL 5.7 ou superior
- npm ou yarn

### 1. Configurar Backend

```bash
cd backend

# Instalar dependências
npm install

# Configurar variáveis de ambiente
# Edite o arquivo .env com suas configurações
# (Já está configurado com as credenciais fornecidas)

# Criar banco de dados
mysql -u root -p
CREATE DATABASE messenger;
exit;

# Executar migrations
npm run migrate

# Executar seeders (opcional - cria dados iniciais)
npm run seed

# Iniciar servidor
npm start
# ou para desenvolvimento com auto-reload:
npm run dev
```

O backend estará rodando em: `http://localhost:3001`

### 2. Configurar Frontend

```bash
cd frontend

# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev
```

O frontend estará rodando em: `http://localhost:3000`

## Uso do Sistema

### 1. Conectar WhatsApp
1. Acesse `http://localhost:3000`
2. A tela do QR Code será exibida automaticamente
3. Abra o WhatsApp no seu celular
4. Vá em **Configurações > Aparelhos Conectados > Conectar um aparelho**
5. Escaneie o QR Code exibido na tela
6. Aguarde a confirmação de conexão

### 2. Atendimentos Automáticos
- Quando alguém enviar uma mensagem para o número conectado, um atendimento será criado automaticamente
- Mensagens de grupos são ignoradas
- Mensagens entre usuários não geram atendimentos

### 3. Gerenciar Atendimentos
1. Acesse a aba **Atendimentos**
2. Visualize todos os atendimentos em andamento
3. Clique em um atendimento para ver detalhes e histórico de mensagens
4. Use os botões de ação para:
   - Iniciar atendimento
   - Finalizar atendimento
   - Transferir para outro usuário

### 4. Enviar Mensagens
1. Na tela de detalhes do atendimento
2. Digite a mensagem no campo inferior
3. Clique em **Enviar**
4. A mensagem será enviada via WhatsApp

## API Endpoints

### WhatsApp
- `GET /api/whatsapp/qr` - Obter QR Code
- `GET /api/whatsapp/status` - Verificar status da conexão
- `POST /api/whatsapp/send` - Enviar mensagem
- `POST /api/whatsapp/logout` - Desconectar WhatsApp

### Atendimentos
- `GET /api/atendimentos` - Listar atendimentos (com filtros)
- `GET /api/atendimentos/:id` - Detalhes de um atendimento
- `PUT /api/atendimentos/:id` - Atualizar atendimento
- `POST /api/atendimentos/:id/transferir` - Transferir atendimento

## Socket.IO Events

### Eventos Emitidos pelo Servidor
- `qr` - QR Code gerado
- `ready` - WhatsApp conectado e pronto
- `authenticated` - WhatsApp autenticado
- `auth_failure` - Falha na autenticação
- `disconnected` - WhatsApp desconectado
- `new_message` - Nova mensagem recebida

## Credenciais Padrão

Após executar os seeders, você terá:

**Usuário Admin:**
- Email: `admin@flexmessenger.com`
- Senha: `admin123`

**Grupos criados:**
- Administradores
- Atendentes
- Supervisores

**Setores criados:**
- Atendimento
- Suporte Técnico
- Vendas
- Financeiro

## Scripts Disponíveis

### Backend
```bash
npm start           # Iniciar servidor
npm run dev         # Iniciar com auto-reload
npm run migrate     # Executar migrations
npm run migrate:undo # Reverter última migration
npm run seed        # Executar seeders
```

### Frontend
```bash
npm run dev         # Servidor de desenvolvimento
npm run build       # Build para produção
npm run preview     # Preview do build
```

## Recursos Implementados

### Backend
- ✅ Integração completa com WhatsApp Web
- ✅ Criação automática de atendimentos
- ✅ Salvamento de mensagens no banco
- ✅ API REST completa
- ✅ Socket.IO para tempo real
- ✅ Migrations e seeders funcionais
- ✅ Padrão Repository
- ✅ Models com Sequelize

### Frontend
- ✅ Tela de QR Code com atualização em tempo real
- ✅ Lista de atendimentos com filtros
- ✅ Detalhes do atendimento com histórico
- ✅ Interface de chat
- ✅ Envio de mensagens
- ✅ Atualização de status

## Próximas Implementações Sugeridas

### Backend
- [ ] Autenticação JWT
- [ ] CRUD completo de usuários
- [ ] CRUD de setores e grupos
- [ ] Webhook para eventos do WhatsApp
- [ ] Upload de arquivos/mídias
- [ ] Relatórios e estatísticas
- [ ] Sistema de filas de atendimento
- [ ] Mensagens automáticas configuráveis
- [ ] API de webhooks para integrações

### Frontend
- [ ] Tela de login
- [ ] Dashboard com métricas
- [ ] Gerenciamento de usuários
- [ ] Gerenciamento de setores
- [ ] Configurações do sistema
- [ ] Notificações desktop
- [ ] Suporte a múltiplas mídias
- [ ] Busca de mensagens
- [ ] Temas claro/escuro

## Troubleshooting

### WhatsApp não conecta
- Certifique-se de que o servidor backend está rodando
- Verifique se há erros no console do backend
- Tente limpar a pasta `whatsapp-session` e reconectar

### Migrations falham
- Verifique se o MySQL está rodando
- Confirme as credenciais no arquivo `.env`
- Verifique se o banco `messenger` foi criado

### Frontend não carrega
- Verifique se as dependências foram instaladas (`npm install`)
- Confirme que o backend está rodando na porta 3001
- Verifique o console do navegador para erros

## Tecnologias Utilizadas

- Node.js 22
- Express 4
- Sequelize 6
- MySQL2
- WhatsApp Web.js
- Socket.IO
- QRCode
- bcryptjs
- React 18
- Vite 5
- React Router DOM 6
- Axios

## Licença

Este projeto é de código aberto para fins educacionais.

## Contato

Para dúvidas ou sugestões, consulte a documentação ou abra uma issue.
