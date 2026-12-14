const express = require('express');
const { literal } = require('sequelize');
const { User, Link, Click } = require('../models');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();
router.use(auth, adminOnly);

// GET /api/admin/stats — общая статистика системы
router.get('/stats', async (req, res) => {
  const [users, links, clicks] = await Promise.all([User.count(), Link.count(), Click.count()]);
  res.json({ users, links, clicks });
});

// GET /api/admin/users — список пользователей с количеством ссылок
router.get('/users', async (req, res) => {
  const users = await User.findAll({
    attributes: {
      exclude: ['passwordHash'],
      include: [[literal('(SELECT COUNT(*) FROM "links" AS l WHERE l."userId" = "User"."id")'), 'links']]
    },
    order: [['createdAt', 'DESC']]
  });
  res.json(users.map(u => ({ ...u.toJSON(), links: Number(u.get('links')) })));
});

module.exports = router;
