const stockAdjustmentReportRoutes = (handler) => [
  {
    method: "GET",
    path: "/reports/stock-adjustments",
    handler: handler.getStockAdjustmentReport,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_stock_adjustment_report",
      },
    },
  },
];

module.exports = stockAdjustmentReportRoutes;
