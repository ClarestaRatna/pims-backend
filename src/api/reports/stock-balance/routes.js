const routes = (handler) => [
  {
    method: "GET",
    path: "/reports/stock-balance",
    handler: handler.getStockBalance,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_stock_balance_report",
      },
    },
  },
  {
    method: "GET",
    path: "/reports/stock-balance/batches/{product_id}",
    handler: handler.getAvailableBatchesHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_stock_balance_report",
      },
    },
  },
];

module.exports = routes;
