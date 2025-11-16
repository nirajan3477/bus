const { sequelize } = require("../db.js");

const defineTrip = require("./Trip.js");
const defineSeat = require("./Seat.js");
const defineOrder = require("./Order.js");
const defineOrderItem = require("./OrderItem.js");
const defineUser = require("./User.js"); // 👈 Capital U + define function

const Trip = defineTrip(sequelize);
const Seat = defineSeat(sequelize);
const Order = defineOrder(sequelize);
const OrderItem = defineOrderItem(sequelize);
const User = defineUser(sequelize);       // 👈 create the model here

// Associations
Trip.hasMany(Seat, { foreignKey: "trip_id" });
Seat.belongsTo(Trip, { foreignKey: "trip_id" });

Trip.hasMany(Order, { foreignKey: "trip_id" });
Order.belongsTo(Trip, { foreignKey: "trip_id" });

Order.hasMany(OrderItem, { foreignKey: "order_id" });
OrderItem.belongsTo(Order, { foreignKey: "order_id" });

Seat.hasOne(OrderItem, { foreignKey: "seat_id" });
OrderItem.belongsTo(Seat, { foreignKey: "seat_id" });

async function syncModels() {
  const force = process.env.SYNC_FORCE === "true";
  const alter = process.env.SYNC_ALTER === "true";
  await sequelize.sync({ force, alter });
  // tip: use either force OR alter, not both
}

module.exports = { sequelize, Trip, Seat, Order, OrderItem, User, syncModels };
