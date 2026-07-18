const routes = (handler) => [
  {
    method: "POST",
    path: "/units",
    handler: handler.postUnitHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_unit",
      },
    },
  },
  {
    method: "GET",
    path: "/units",
    handler: handler.getUnitsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_unit",
      },
    },
  },
  {
    method: "GET",
    path: "/units/{unit_id}",
    handler: handler.getUnitByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_unit",
      },
    },
  },
  {
    method: "PUT",
    path: "/units/{unit_id}",
    handler: handler.putUnitByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_unit",
      },
    },
  },
];

module.exports = routes;
