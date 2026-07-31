const routes = (handler) => [
  {
    method: "GET",
    path: "/reports/inventory",
    handler: handler.getInventoryReport,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_inventory_report",
      },
    },
  },
];

module.exports = routes;
