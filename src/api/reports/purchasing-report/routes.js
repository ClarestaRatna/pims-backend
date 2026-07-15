const routes = (handler) => [
  {
    method: "GET",
    path: "/reports/purchasing",
    handler: handler.getPurchasingReport,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_purchasing_report",
      },
    },
  },
  {
    method: "GET",
    path: "/reports/freight",
    handler: handler.getFreightReport,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_purchasing_report",
      },
    },
  },
];

module.exports = routes;
