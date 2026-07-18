const routes = (handler) => [
  {
    method: "POST",
    path: "/stock-transfer",
    handler: handler.postStockTransferHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_st",
      },
    },
  },
  {
    method: "GET",
    path: "/stock-transfer",
    handler: handler.getStockTransfersHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_st",
      },
    },
  },
  {
    method: "GET",
    path: "/stock-transfers/do-reference/{do_id*}",
    handler: handler.getDOAvailableItemsForSTHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_st",
      },
    },
  },
  {
    method: "GET",
    path: "/stock-transfer/{st_id*}",
    handler: handler.getStockTransferByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_st",
      },
    },
  },
  {
    method: "GET",
    path: "/stock-transfers/do-options",
    handler: handler.getAvailableDOsForSTHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_st",
      },
    },
  },
  {
    method: "PUT",
    path: "/stock-transfer/{st_id*}",
    handler: handler.putStockTransferByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_st",
      },
    },
  },
  {
    method: "DELETE",
    path: "/stock-transfer/{st_id*}",
    handler: handler.deleteStockTransferByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_st",
      },
    },
  },
];

module.exports = routes;
