const PurchasingReportHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "purchasing-report",
  version: "1.0.0",
  register: (server, { service }) => {
    const purchasingReportHandler = new PurchasingReportHandler(service);
    server.route(routes(purchasingReportHandler));
  },
};
