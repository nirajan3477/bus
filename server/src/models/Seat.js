const { DataTypes } = require('sequelize');

function defineSeat(sequelize) {
  const Seat = sequelize.define('Seat', {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    trip_id: { type: DataTypes.UUID, allowNull: false },
    seat_number: { type: DataTypes.TEXT, allowNull: false }, // e.g., A1
    price: { type: DataTypes.INTEGER, allowNull: false },    // paise
  }, {
    tableName: 'seats',
    indexes: [
      { unique: true, fields: ['trip_id', 'seat_number'] }
    ]
  });
  return Seat;
}

module.exports = defineSeat;
