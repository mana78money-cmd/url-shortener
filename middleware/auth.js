const jwt = require('jsonwebtoken');

// Проверяет JWT из заголовка Authorization: Bearer <token>
function auth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch (e) {
    res.status(401).json({ error: 'Неверный или просроченный токен' });
  }
}

// Пропускает только администратора
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Доступно только администратору' });
  }
  next();
}

module.exports = { auth, adminOnly };
