const { DataTypes } = require('sequelize');

function defineTrip(sequelize) {
  const Trip = sequelize.define('Trip', {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    route_from: { type: DataTypes.TEXT, allowNull: false },
    route_to:   { type: DataTypes.TEXT, allowNull: false },
    depart_at:  { type: DataTypes.DATE, allowNull: false },
    arrive_at:  { type: DataTypes.DATE, allowNull: false },
    bus_type:   { type: DataTypes.TEXT, allowNull: false },
    rows:       { type: DataTypes.INTEGER, allowNull: false },
    cols:       { type: DataTypes.INTEGER, allowNull: false },
    sale_starts_at: { type: DataTypes.DATE, allowNull: false },
    sale_ends_at:   { type: DataTypes.DATE, allowNull: false },
    organizer_email:{ type: DataTypes.TEXT, allowNull: false },
  }, {
    tableName: 'trips',
    indexes: [
      { fields: ['depart_at'] },
      { fields: ['route_from', 'route_to'] },
    ]
  });
  return Trip;
}

module.exports = defineTrip;
