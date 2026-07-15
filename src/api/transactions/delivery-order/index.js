const DeliveryOrderHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "delivery-order",
  version: "1.0.0",
  register: (server, { usersService, deliveryOrdersService, validator }) => {
    const deliveryOrderHandler = new DeliveryOrderHandler(
      usersService,
      deliveryOrdersService,
      validator,
    );
    server.route(routes(deliveryOrderHandler));
  },
};
