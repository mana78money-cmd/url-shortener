const User = require('./User');
const Link = require('./Link');
const Click = require('./Click');

// Пользователь → его ссылки (1:N)
User.hasMany(Link, { foreignKey: { name: 'userId', allowNull: false }, onDelete: 'CASCADE' });
Link.belongsTo(User, { foreignKey: 'userId' });

// Ссылка → её переходы (1:N). При удалении ссылки удаляется и статистика.
Link.hasMany(Click, { foreignKey: { name: 'linkId', allowNull: false }, onDelete: 'CASCADE' });
Click.belongsTo(Link, { foreignKey: 'linkId' });

module.exports = { User, Link, Click };
