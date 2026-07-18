const routes = (handler) => [
  {
    method: "POST",
    path: "/material-info-records",
    handler: handler.postInfoRecordHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_material_info_record",
      },
    },
  },
  {
    method: "GET",
    path: "/material-info-records",
    handler: handler.getInfoRecordsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_material_info_record",
      },
    },
  },
  {
    method: "GET",
    path: "/material-info-records/{info_record_id}",
    handler: handler.getInfoRecordByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_material_info_record",
      },
    },
  },
  {
    method: "PUT",
    path: "/material-info-records/{info_record_id}",
    handler: handler.putInfoRecordByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_material_info_record",
      },
    },
  },
];

module.exports = routes;
