const { DataTypes } = require('sequelize');

module.exports = function defineUser(sequelize) {
  const User = sequelize.define('User', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('organizer','customer'), allowNull: false, defaultValue: 'customer' },
    name: { type: DataTypes.STRING, allowNull: true },
  }, {
    tableName: 'users',
    underscored: true,
  });

  return User;
};
