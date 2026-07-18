const routes = (handler) => [
  {
    method: "POST",
    path: "/goods-receipts",
    handler: handler.postGoodsReceiptHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_gr",
      },
    },
  },
  {
    method: "GET",
    path: "/goods-receipts",
    handler: handler.getGoodsReceiptsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_gr",
      },
    },
  },
  {
    method: "GET",
    path: "/goods-receipts/by-supplier/{supplier_id*}",
    handler: handler.getGoodsReceiptsBySupplierHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_gr",
      },
    },
  },
  {
    method: "GET",
    path: "/goods-receipts/po-reference/{po_id*}",
    handler: handler.getPOAvailableItemsForGRHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_gr",
      },
    },
  },
  {
    method: "GET",
    path: "/goods-receipts/{gr_id*}",
    handler: handler.getGoodsReceiptByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_gr",
      },
    },
  },
  {
    method: "PUT",
    path: "/goods-receipts/{gr_id*}",
    handler: handler.putGoodsReceiptByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_gr",
      },
    },
  },
  {
    method: "DELETE",
    path: "/goods-receipts/{gr_id*}",
    handler: handler.deleteGoodsReceiptByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_gr",
      },
    },
  },
];

module.exports = routes;
