const routes = (handler) => [
  {
    method: "POST",
    path: "/products",
    handler: handler.postProductHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_product",
      },
    },
  },
  {
    method: "GET",
    path: "/products",
    handler: handler.getProductsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_product",
      },
    },
  },
  {
    method: "GET",
    path: "/products/{product_id}",
    handler: handler.getProductByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_product",
      },
    },
  },
  {
    method: "PUT",
    path: "/products/{product_id}",
    handler: handler.putProductByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_product",
      },
    },
  },
  {
    method: "PATCH",
    path: "/products/{product_id}/status",
    handler: handler.patchProductByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_product",
      },
    },
  },
];

module.exports = routes;
