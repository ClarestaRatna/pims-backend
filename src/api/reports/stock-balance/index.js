const StockBalanceHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "stock-balance",
  version: "1.0.0",
  register: (server, { service }) => {
    const stockBalanceHandler = new StockBalanceHandler(service);
    server.route(routes(stockBalanceHandler));
  },
};
