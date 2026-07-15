const PurchaseOrdersHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "purchase-order",
  version: "1.0.0",
  register: (server, { usersService, purchaseOrdersService, validator }) => {
    const purchaseOrdersHandler = new PurchaseOrdersHandler(
      usersService,
      purchaseOrdersService,
      validator,
    );
    server.route(routes(purchaseOrdersHandler));
  },
};
