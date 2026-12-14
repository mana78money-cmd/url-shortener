const express = require('express');
const path = require('path');
const { Link, Click } = require('../models');
const { parseUserAgent } = require('../utils/ua');

const router = express.Router();

const notFound = (res) => res.status(404).sendFile(path.join(__dirname, '..', 'public', '404.html'));

// GET /:code — переход по короткой ссылке: записываем клик и перенаправляем
router.get('/:code', async (req, res) => {
  const { code } = req.params;
  if (!/^[A-Za-z0-9_-]{3,30}$/.test(code)) return notFound(res);

  const link = await Link.findOne({ where: { shortCode: code } });
  const expired = link && link.expiresAt && link.expiresAt < new Date();
  if (!link || !link.isActive || expired) return notFound(res);

  try {
    const ua = req.get('user-agent') || '';
    let referer = null;
    try { referer = req.get('referer') ? new URL(req.get('referer')).hostname : null; } catch (e) { /* игнорируем */ }
    const { device, browser } = parseUserAgent(ua);
    await Click.create({
      linkId: link.id,
      ip: req.ip,
      userAgent: ua.slice(0, 500),
      referer,
      device,
      browser
    });
  } catch (e) {
    console.error('Не удалось записать переход:', e.message); // сбой статистики не должен ломать редирект
  }

  res.redirect(302, link.originalUrl);
});

module.exports = router;
