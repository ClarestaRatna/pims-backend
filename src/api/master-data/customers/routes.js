const routes = (handler) => [
  {
    method: "POST",
    path: "/customers",
    handler: handler.postCustomerHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_customer",
      },
    },
  },
  {
    method: "GET",
    path: "/customers",
    handler: handler.getCustomersHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_customer",
      },
    },
  },
  {
    method: "GET",
    path: "/customers/{cust_id}",
    handler: handler.getCustomerByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_customer",
      },
    },
  },
  {
    method: "PUT",
    path: "/customers/{cust_id}",
    handler: handler.putCustomerByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_customer",
      },
    },
  },
  {
    method: "PATCH",
    path: "/customers/{cust_id}/status",
    handler: handler.patchCustomerByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_customer",
      },
    },
  },
];

module.exports = routes;
