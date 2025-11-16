const { DataTypes } = require('sequelize');

function defineOrderItem(sequelize) {
  const OrderItem = sequelize.define('OrderItem', {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    order_id: { type: DataTypes.UUID, allowNull: false },
    seat_id:  { type: DataTypes.UUID, allowNull: false },
    price:    { type: DataTypes.INTEGER, allowNull: false }, // price captured at purchase
  }, {
    tableName: 'order_items',
    indexes: [
      { unique: true, fields: ['seat_id'] } // prevents double-selling a seat
    ]
  });
  return OrderItem;
}

module.exports = defineOrderItem;
