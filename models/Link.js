const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const Link = sequelize.define('Link', {
  originalUrl: { type: DataTypes.TEXT, allowNull: false },
  shortCode:   { type: DataTypes.STRING(30), allowNull: false, unique: true },
  title:       { type: DataTypes.STRING(100) },
  expiresAt:   { type: DataTypes.DATE },                 // null = без срока действия
  isActive:    { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, { tableName: 'links', timestamps: true });

module.exports = Link;
