const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const User = sequelize.define('User', {
  name:         { type: DataTypes.STRING(50), allowNull: false },
  email:        { type: DataTypes.STRING(100), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role:         { type: DataTypes.ENUM('user', 'admin'), allowNull: false, defaultValue: 'user' }
}, { tableName: 'users', timestamps: true });

module.exports = User;
