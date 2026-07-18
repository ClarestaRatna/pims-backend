const routes = (handler) => [
  {
    method: "GET",
    path: "/notifications",
    handler: handler.getNotificationsHandler,
    options: {
      auth: "pimstest_jwt",
    },
  },
];

module.exports = routes;
