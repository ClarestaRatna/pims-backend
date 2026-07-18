const routes = (handler) => [
  {
    method: "POST",
    path: "/brands",
    handler: handler.postBrandHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_brand",
      },
    },
  },
  {
    method: "GET",
    path: "/brands",
    handler: handler.getBrandsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_brand",
      },
    },
  },
  {
    method: "GET",
    path: "/brands/{brand_id}",
    handler: handler.getBrandByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_brand",
      },
    },
  },
  {
    method: "PUT",
    path: "/brands/{brand_id}",
    handler: handler.putBrandByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_brand",
      },
    },
  },
];

module.exports = routes;
