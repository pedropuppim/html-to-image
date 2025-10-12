import sequelize from '../../database/connection.js';
import User from './User.js';
import Group from './Group.js';
import Sector from './Sector.js';
import Contact from './Contact.js';
import Ticket from './Ticket.js';
import Message from './Message.js';
import Setting from './Setting.js';
import UserGroup from './UserGroup.js';
import GroupSector from './GroupSector.js';

// User - Group (Many-to-Many)
User.belongsToMany(Group, { through: UserGroup, foreignKey: 'userId', as: 'groups' });
Group.belongsToMany(User, { through: UserGroup, foreignKey: 'groupId', as: 'users' });

// Group - Sector (Many-to-Many)
Group.belongsToMany(Sector, { through: GroupSector, foreignKey: 'groupId', as: 'sectors' });
Sector.belongsToMany(Group, { through: GroupSector, foreignKey: 'sectorId', as: 'groups' });

// Sector - Sector (Self-referencing: parent/child)
Sector.belongsTo(Sector, { as: 'parentSector', foreignKey: 'parentSectorId' });
Sector.hasMany(Sector, { as: 'childSectors', foreignKey: 'parentSectorId' });

// Ticket - Contact
Ticket.belongsTo(Contact, { foreignKey: 'contactId', as: 'contact' });
Contact.hasMany(Ticket, { foreignKey: 'contactId', as: 'tickets' });

// Ticket - User
Ticket.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Ticket, { foreignKey: 'userId', as: 'tickets' });

// Ticket - Sector
Ticket.belongsTo(Sector, { foreignKey: 'sectorId', as: 'sector' });
Sector.hasMany(Ticket, { foreignKey: 'sectorId', as: 'tickets' });

// Message - Ticket
Message.belongsTo(Ticket, { foreignKey: 'ticketId', as: 'ticket' });
Ticket.hasMany(Message, { foreignKey: 'ticketId', as: 'messages' });

// Message - User (Sender)
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });

// Message - User (Receiver - for user-to-user messages)
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });

// Message - Contact
Message.belongsTo(Contact, { foreignKey: 'contactId', as: 'contact' });
Contact.hasMany(Message, { foreignKey: 'contactId', as: 'messages' });

export {
  sequelize,
  User,
  Group,
  Sector,
  Contact,
  Ticket,
  Message,
  Setting,
  UserGroup,
  GroupSector,
};
