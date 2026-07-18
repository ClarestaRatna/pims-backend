const routes = (handler) => [
  {
    method: "POST",
    path: "/suppliers",
    handler: handler.postSupplierHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_supplier",
      },
    },
  },
  {
    method: "GET",
    path: "/suppliers",
    handler: handler.getSuppliersHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_supplier",
      },
    },
  },
  {
    method: "GET",
    path: "/suppliers/{supplier_id}",
    handler: handler.getSupplierByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_supplier",
      },
    },
  },
  {
    method: "PUT",
    path: "/suppliers/{supplier_id}",
    handler: handler.putSupplierByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_supplier",
      },
    },
  },
  {
    method: "PATCH",
    path: "/suppliers/{supplier_id}/status",
    handler: handler.patchSupplierByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "edit_supplier",
      },
    },
  },
];

module.exports = routes;
