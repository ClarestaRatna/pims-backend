const routes = (handler) => [
  {
    method: "POST",
    path: "/locations",
    handler: handler.postLocationHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_location",
      },
    },
  },
  {
    method: "GET",
    path: "/locations",
    handler: handler.getLocationsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_location",
      },
    },
  },
  {
    method: "GET",
    path: "/locations/{location_id}",
    handler: handler.getLocationByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_location",
      },
    },
  },
  {
    method: "PUT",
    path: "/locations/{location_id}",
    handler: handler.putLocationByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_location",
      },
    },
  },
  {
    method: "PATCH",
    path: "/locations/{location_id}/status",
    handler: handler.patchLocationByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_location",
      },
    },
  },
];

module.exports = routes;
