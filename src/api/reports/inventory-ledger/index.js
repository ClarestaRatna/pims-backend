const InventoryLedgerHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "inventory-ledger",
  version: "1.0.0",
  register: (server, { service }) => {
    const inventoryLedgerHandler = new InventoryLedgerHandler(service);
    server.route(routes(inventoryLedgerHandler));
  },
};
