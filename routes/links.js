const express = require('express');
const { Op, fn, col, literal } = require('sequelize');
const { body, param, query } = require('express-validator');
const { Link, Click, User } = require('../models');
const { auth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { generateCode, RESERVED } = require('../utils/code');

const router = express.Router();
router.use(auth); // все маршруты ссылок требуют входа

const BASE_URL = () => process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

// ---------- Валидаторы ----------
const urlRule = (chain) => chain
  .trim()
  .isLength({ max: 2048 }).withMessage('Адрес слишком длинный')
  .isURL({ protocols: ['http', 'https'], require_protocol: true, require_tld: false })
  .withMessage('Введите корректный адрес, начиная с http:// или https://');

const titleRule = body('title').optional({ values: 'falsy' }).trim()
  .isLength({ max: 100 }).withMessage('Название не длиннее 100 символов');

const expiresRule = body('expiresAt').optional({ values: 'falsy' })
  .isISO8601().withMessage('Некорректная дата окончания').bail()
  .custom(v => new Date(v) > new Date()).withMessage('Срок действия должен быть в будущем');

const idRule = param('id').isInt({ min: 1 }).withMessage('Некорректный id').toInt();

// ---------- Вспомогательные функции ----------
const CLICKS_SQL = literal('(SELECT COUNT(*) FROM "clicks" AS c WHERE c."linkId" = "Link"."id")');

function statusOf(link) {
  if (!link.isActive) return 'disabled';
  if (link.expiresAt && new Date(link.expiresAt) < new Date()) return 'expired';
  return 'active';
}

function serialize(link) {
  const j = link.toJSON();
  j.clicks = Number(j.clicks || 0);
  j.shortUrl = `${BASE_URL()}/${j.shortCode}`;
  j.status = statusOf(link);
  return j;
}

// Находит ссылку и проверяет права: владелец или администратор
async function findAllowed(req, res) {
  const link = await Link.findByPk(req.params.id);
  if (!link) {
    res.status(404).json({ error: 'Ссылка не найдена' });
    return null;
  }
  if (link.userId !== req.user.id && req.user.role !== 'admin') {
    res.status(403).json({ error: 'Нет доступа к чужой ссылке' });
    return null;
  }
  return link;
}

async function uniqueCode() {
  for (let i = 0; i < 10; i++) {
    const code = generateCode(6);
    if (!(await Link.findOne({ where: { shortCode: code } }))) return code;
  }
  throw new Error('Не удалось сгенерировать код');
}

// ---------- GET /api/links — список ----------
router.get('/',
  query('page').optional().isInt({ min: 1 }).withMessage('page должен быть числом от 1').toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit должен быть от 1 до 50').toInt(),
  validate,
  async (req, res) => {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const isAdmin = req.user.role === 'admin';
    const showAll = isAdmin && req.query.scope === 'all';

    const where = {};
    if (!showAll) where.userId = req.user.id;
    const q = (req.query.q || '').trim();
    if (q) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${q}%` } },
        { originalUrl: { [Op.iLike]: `%${q}%` } },
        { shortCode: { [Op.iLike]: `%${q}%` } }
      ];
    }

    const { count, rows } = await Link.findAndCountAll({
      where,
      attributes: { include: [[CLICKS_SQL, 'clicks']] },
      include: showAll ? [{ model: User, attributes: ['id', 'name', 'email'] }] : [],
      order: [['createdAt', 'DESC']],
      limit,
      offset: (page - 1) * limit
    });

    res.json({ total: count, page, limit, items: rows.map(serialize) });
  }
);

// ---------- POST /api/links — создать ----------
router.post('/',
  urlRule(body('originalUrl')),
  body('alias').optional({ values: 'falsy' }).trim()
    .matches(/^[A-Za-z0-9_-]{3,30}$/).withMessage('Алиас: 3–30 символов, только латиница, цифры, - и _'),
  titleRule,
  expiresRule,
  validate,
  async (req, res) => {
    const { originalUrl, alias, title, expiresAt } = req.body;

    let shortCode = alias;
    if (shortCode) {
      if (RESERVED.includes(shortCode.toLowerCase())) {
        return res.status(400).json({ error: 'Этот алиас зарезервирован системой' });
      }
      if (await Link.findOne({ where: { shortCode } })) {
        return res.status(400).json({ error: 'Такой алиас уже занят' });
      }
    } else {
      shortCode = await uniqueCode();
    }

    const link = await Link.create({
      originalUrl, shortCode,
      title: title || null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      userId: req.user.id
    });
    res.status(201).json(serialize(link));
  }
);

// ---------- GET /api/links/:id — карточка ----------
router.get('/:id', idRule, validate, async (req, res) => {
  const link = await findAllowed(req, res);
  if (!link) return;
  const clicks = await Click.count({ where: { linkId: link.id } });
  link.setDataValue('clicks', clicks);
  res.json(serialize(link));
});

// ---------- PUT /api/links/:id — изменить ----------
router.put('/:id',
  idRule,
  urlRule(body('originalUrl').optional()),
  body('isActive').optional().isBoolean().withMessage('isActive должен быть true или false').toBoolean(),
  titleRule,
  expiresRule,
  validate,
  async (req, res) => {
    const link = await findAllowed(req, res);
    if (!link) return;

    const { originalUrl, title, isActive, expiresAt } = req.body;
    if (originalUrl !== undefined) link.originalUrl = originalUrl;
    if ('title' in req.body) link.title = title || null;
    if (isActive !== undefined) link.isActive = isActive;
    if ('expiresAt' in req.body) link.expiresAt = expiresAt ? new Date(expiresAt) : null;
    await link.save();

    link.setDataValue('clicks', await Click.count({ where: { linkId: link.id } }));
    res.json(serialize(link));
  }
);

// ---------- DELETE /api/links/:id — удалить ----------
router.delete('/:id', idRule, validate, async (req, res) => {
  const link = await findAllowed(req, res);
  if (!link) return;
  await link.destroy(); // клики удаляются каскадом
  res.json({ message: 'Ссылка удалена' });
});

// ---------- GET /api/links/:id/stats — статистика переходов ----------
async function topBy(field, linkId, limit = 5) {
  const rows = await Click.findAll({
    attributes: [field, [fn('COUNT', col('id')), 'count']],
    where: { linkId },
    group: [field],
    order: [[literal('count'), 'DESC']],
    limit,
    raw: true
  });
  return rows.map(r => ({ name: r[field] || 'Прямой переход / неизвестно', count: Number(r.count) }));
}

router.get('/:id/stats', idRule, validate, async (req, res) => {
  const link = await findAllowed(req, res);
  if (!link) return;

  const total = await Click.count({ where: { linkId: link.id } });

  // Переходы за последние 30 дней по дням (считаем в JS, чтобы не зависеть от часового пояса БД)
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 29);
  since.setUTCHours(0, 0, 0, 0);
  const recentClicks = await Click.findAll({
    attributes: ['createdAt'],
    where: { linkId: link.id, createdAt: { [Op.gte]: since } },
    raw: true
  });
  const perDay = {};
  recentClicks.forEach(c => {
    const d = new Date(c.createdAt).toISOString().slice(0, 10);
    perDay[d] = (perDay[d] || 0) + 1;
  });
  const byDay = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    byDay.push({ date: key, count: perDay[key] || 0 });
  }

  const [byDevice, byBrowser, byReferrer, recent] = await Promise.all([
    topBy('device', link.id),
    topBy('browser', link.id),
    topBy('referer', link.id),
    Click.findAll({
      where: { linkId: link.id },
      attributes: ['createdAt', 'device', 'browser', 'referer', 'ip'],
      order: [['createdAt', 'DESC']],
      limit: 10
    })
  ]);

  link.setDataValue('clicks', total);
  res.json({ link: serialize(link), total, byDay, byDevice, byBrowser, byReferrer, recent });
});

module.exports = router;
