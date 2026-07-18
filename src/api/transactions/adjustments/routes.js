const stockAdjustmentsRoutes = (handler) => [
  {
    method: "POST",
    path: "/stock-adjustments",
    handler: handler.postStockAdjustmentHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_adjustment",
      },
    },
  },
  {
    method: "GET",
    path: "/stock-adjustments",
    handler: handler.getStockAdjustmentsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_adjustment",
      },
    },
  },
  {
    method: "GET",
    path: "/stock-adjustments/{adj_id*}",
    handler: handler.getStockAdjustmentByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_adjustment",
      },
    },
  },
  {
    method: "PUT",
    path: "/stock-adjustments/{adj_id*}",
    handler: handler.putStockAdjustmentByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_adjustment",
      },
    },
  },
  {
    method: "DELETE",
    path: "/stock-adjustments/{adj_id*}",
    handler: handler.deleteStockAdjustmentByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_adjustment",
      },
    },
  },
  {
    method: "GET",
    path: "/stock-adjustments/current-stock/{product_id}/{location_id}",
    handler: handler.getCurrentStockHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_adjustment",
      },
    },
  },
];

module.exports = stockAdjustmentsRoutes;
