const StockAdjustmentsHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "stock-adjustments",
  version: "1.0.0",
  register: (server, { service, validator }) => {
    const stockAdjustmentsHandler = new StockAdjustmentsHandler(
      service,
      validator,
    );
    server.route(routes(stockAdjustmentsHandler));
  },
};
