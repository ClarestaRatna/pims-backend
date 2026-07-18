const routes = (handler) => [
  {
    method: "POST",
    path: "/users",
    handler: handler.postUserHandler,
    options: {
      auth: "pimstest_jwt",
    },
  },
  {
    method: "GET",
    path: "/users",
    handler: handler.getUsersHandler,
    options: {
      auth: "pimstest_jwt",
    },
  },
  {
    method: "GET",
    path: "/users/{user_id}",
    handler: handler.getUserByIdHandler,
    options: {
      auth: "pimstest_jwt",
    },
  },
  {
    method: "PATCH",
    path: "/users/{user_id}/status",
    handler: handler.patchUserStatusByIdHandler,
    options: {
      auth: "pimstest_jwt",
    },
  },
  {
    method: "PATCH",
    path: "/users/{user_id}/password",
    handler: handler.patchUserPasswordByIdHandler,
    options: {
      auth: "pimstest_jwt",
    },
  },
];

module.exports = routes;
