const inventoryLedgerRoutes = (handler) => [
  {
    method: "GET",
    path: "/reports/inventory-ledger",
    handler: handler.getInventoryLedger,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_inventory_ledger_report",
      },
    },
  },
];

module.exports = inventoryLedgerRoutes;
