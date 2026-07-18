const routes = (handler) => [
  {
    method: "POST",
    path: "/products/{product_id}/conversions",
    handler: handler.postConversionHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_conversion",
      },
    },
  },
  {
    method: "GET",
    path: "/products/{product_id}/conversions",
    handler: handler.getConversionsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_conversion",
      },
    },
  },
  {
    method: "PUT",
    path: "/products/{product_id}/conversions/{conversion_id}",
    handler: handler.putConversionByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_conversion",
      },
    },
  },
];

module.exports = routes;
