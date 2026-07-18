const routes = (handler) => [
  {
    method: "POST",
    path: "/categories",
    handler: handler.postCategoryHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_category",
      },
    },
  },
  {
    method: "GET",
    path: "/categories",
    handler: handler.getCategoriesHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_category",
      },
    },
  },
  {
    method: "GET",
    path: "/categories/{category_id}",
    handler: handler.getCategoryByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_category",
      },
    },
  },
  {
    method: "PUT",
    path: "/categories/{category_id}",
    handler: handler.putCategoryByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_category",
      },
    },
  },
];

module.exports = routes;
