const { DataTypes } = require('sequelize');
const sequelize = require('../db');

// Одна запись = один переход по короткой ссылке
const Click = sequelize.define('Click', {
  ip:        { type: DataTypes.STRING(64) },
  userAgent: { type: DataTypes.STRING(500) },
  referer:   { type: DataTypes.STRING(255) },            // только домен, откуда перешли
  device:    { type: DataTypes.STRING(20) },             // desktop / mobile / tablet / bot
  browser:   { type: DataTypes.STRING(30) }
}, { tableName: 'clicks', timestamps: true, updatedAt: false });

module.exports = Click;
