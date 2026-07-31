const InventoryReportHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "inventory-report",
  version: "1.0.0",
  register: (server, { service }) => {
    const inventoryReportHandler = new InventoryReportHandler(service);
    server.route(routes(inventoryReportHandler));
  },
};
