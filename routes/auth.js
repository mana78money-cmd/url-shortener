const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { User } = require('../models');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

const router = express.Router();

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

// POST /api/auth/register — регистрация
router.post('/register',
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Имя должно быть от 2 до 50 символов'),
  body('email').trim().toLowerCase().isEmail().withMessage('Некорректный email'),
  body('password').isLength({ min: 6, max: 100 }).withMessage('Пароль должен быть не короче 6 символов'),
  validate,
  async (req, res) => {
    const { name, email, password } = req.body;
    if (await User.findOne({ where: { email } })) {
      return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json({ message: 'Регистрация прошла успешно', user: publicUser(user) });
  }
);

// POST /api/auth/login — вход, возвращает JWT
router.post('/login',
  body('email').trim().toLowerCase().isEmail().withMessage('Некорректный email'),
  body('password').notEmpty().withMessage('Введите пароль'),
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: publicUser(user) });
  }
);

// GET /api/auth/me — текущий пользователь по токену
router.get('/me', auth, async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) return res.status(401).json({ error: 'Пользователь не найден' });
  res.json(publicUser(user));
});

module.exports = router;
