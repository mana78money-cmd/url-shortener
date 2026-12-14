require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const sequelize = require('./db');
const { User } = require('./models');

const app = express();
app.use(cors());
app.use(express.json());

// API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/links', require('./routes/links'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

// Клиентская часть (папка public)
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => res.redirect('/login.html'));

// Короткие ссылки: GET /abc123 (должен стоять после статики и API)
app.use('/', require('./routes/redirect'));

// Единый обработчик ошибок
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
  if (err.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ error: 'Такая запись уже существует' });
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

// Создаёт администратора из .env, если его ещё нет
async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
  const email = ADMIN_EMAIL.toLowerCase();
  if (await User.findOne({ where: { email } })) return;
  await User.create({
    name: ADMIN_NAME || 'Администратор',
    email,
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    role: 'admin'
  });
  console.log('Создан администратор:', email);
}

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await sequelize.authenticate();
    console.log('Подключение к PostgreSQL установлено');
    await sequelize.sync();            // создаёт таблицы, если их нет
    await seedAdmin();
    app.listen(PORT, () => console.log(`Сервер запущен: http://localhost:${PORT}`));
  } catch (e) {
    console.error('Ошибка запуска:', e.message);
    process.exit(1);
  }
})();
