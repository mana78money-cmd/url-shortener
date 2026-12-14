const { validationResult } = require('express-validator');

// Если валидаторы нашли ошибки, возвращает 400 и список проблем
module.exports = function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map(e => ({ field: e.path, message: e.msg }));
  res.status(400).json({ error: errors[0].message, errors });
};
