const StockAdjustmentReportHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "stock-adjustment-report",
  version: "1.0.0",
  register: (server, { service }) => {
    const stockAdjustmentReportHandler = new StockAdjustmentReportHandler(
      service,
    );
    server.route(routes(stockAdjustmentReportHandler));
  },
};
