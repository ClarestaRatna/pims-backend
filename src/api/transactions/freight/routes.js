const routes = (handler) => [
  {
    method: "POST",
    path: "/freights",
    handler: handler.postFreightHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_freight",
      },
    },
  },
  {
    method: "GET",
    path: "/freights/by-supplier/{supplier_id}",
    handler: handler.getAvailableFreightsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_freight",
      },
    },
  },
];

module.exports = routes;
