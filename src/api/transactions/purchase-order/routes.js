const routes = (handler) => [
  {
    method: "POST",
    path: "/purchase-orders",
    handler: handler.postPurchaseOrderHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_po",
      },
    },
  },
  {
    method: "GET",
    path: "/purchase-orders",
    handler: handler.getPurchaseOrdersHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_po",
      },
    },
  },

  {
    method: "GET",
    path: "/purchase-orders/pr-reference/{pr_id*}",
    handler: handler.getPRAvailableItemsForPOHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_po",
      },
    },
  },
  {
    method: "GET",
    path: "/purchase-orders/{po_id*}",
    handler: handler.getPurchaseOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_po",
      },
    },
  },

  {
    method: "PUT",
    path: "/purchase-orders/{po_id*}",
    handler: handler.putPurchaseOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_po",
      },
    },
  },
  {
    method: "PATCH",
    path: "/purchase-orders/{po_id*5}/status",
    handler: handler.cancelPurchaseOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_po",
      },
    },
  },
  {
    method: "DELETE",
    path: "/purchase-orders/{po_id*}",
    handler: handler.deletePurchaseOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_po",
      },
    },
  },
];

module.exports = routes;
