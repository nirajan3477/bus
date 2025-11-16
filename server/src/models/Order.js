const { DataTypes } = require('sequelize');

function defineOrder(sequelize) {
  const Order = sequelize.define('Order', {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    trip_id: { type: DataTypes.UUID, allowNull: false },
    buyer_email: { type: DataTypes.TEXT, allowNull: false },
    buyer_name:  { type: DataTypes.TEXT }, // optional
    total_amount:{ type: DataTypes.INTEGER, allowNull: false }, // paise
  }, {
    tableName: 'orders',
  });
  return Order;
}

module.exports = defineOrder;
