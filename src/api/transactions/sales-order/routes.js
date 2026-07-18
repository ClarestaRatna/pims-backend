const routes = (handler) => [
  {
    method: "POST",
    path: "/sales-orders",
    handler: handler.postSalesOrderHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_so",
      },
    },
  },
  {
    method: "GET",
    path: "/sales-orders",
    handler: handler.getSalesOrdersHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_so",
      },
    },
  },
  {
    method: "GET",
    path: "/sales-orders/{so_id*}",
    handler: handler.getSalesOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_so",
      },
    },
  },
  {
    method: "PUT",
    path: "/sales-orders/{so_id*}",
    handler: handler.putSalesOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_so",
      },
    },
  },
  {
    method: "DELETE",
    path: "/sales-orders/{so_id*}",
    handler: handler.deleteSalesOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_so",
      },
    },
  },
];

module.exports = routes;
