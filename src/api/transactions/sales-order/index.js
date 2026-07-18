const SalesOrdersHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "sales_order",
  version: "1.0.0",
  register: (server, { usersService, salesOrdersService, validator }) => {
    const salesOrdersHandler = new SalesOrdersHandler(
      usersService,
      salesOrdersService,
      validator,
    );
    server.route(routes(salesOrdersHandler));
  },
};
