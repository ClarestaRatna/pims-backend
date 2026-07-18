const routes = (handler) => [
  {
    method: "POST",
    path: "/purchase-requisitions",
    handler: handler.postPurchaseRequisitionHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_pr",
      },
    },
  },
  {
    method: "GET",
    path: "/purchase-requisitions",
    handler: handler.getPurchaseRequisitionsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_pr",
      },
    },
  },
  {
    method: "GET",
    path: "/purchase-requisitions/{pr_id*}",
    handler: handler.getPurchaseRequisitionByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_pr",
      },
    },
  },
  {
    method: "PUT",
    path: "/purchase-requisitions/{pr_id*}",
    handler: handler.putPurchaseRequisitionByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_pr",
      },
    },
  },
  {
    method: "DELETE",
    path: "/purchase-requisitions/{pr_id*}",
    handler: handler.deletePurchaseRequisitionByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_pr",
      },
    },
  },
];

module.exports = routes;
