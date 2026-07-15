const StockTransferHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "stock_transfer",
  version: "1.0.0",
  register: (server, { usersService, stockTransfersService, validator }) => {
    const stockTransferHandler = new StockTransferHandler(
      usersService,
      stockTransfersService,
      validator,
    );
    server.route(routes(stockTransferHandler));
  },
};
