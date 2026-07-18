const routes = (handler) => [
  {
    method: "POST",
    path: "/delivery-orders",
    handler: handler.postDeliveryOrderHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_do",
      },
    },
  },
  {
    method: "GET",
    path: "/delivery-orders",
    handler: handler.getDeliveryOrdersHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_do",
      },
    },
  },
  {
    method: "GET",
    path: "/delivery-orders/so-reference/{so_id*}",
    handler: handler.getSOAvailableItemsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_do",
      },
    },
  },
  {
    method: "GET",
    path: "/delivery-orders/{do_id*}",
    handler: handler.getDeliveryOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_do",
      },
    },
  },
  {
    method: "PUT",
    path: "/delivery-orders/{do_id*}",
    handler: handler.putDeliveryOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_do",
      },
    },
  },
  {
    method: "DELETE",
    path: "/delivery-orders/{do_id*}",
    handler: handler.deleteDeliveryOrderByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_do",
      },
    },
  },
];

module.exports = routes;
