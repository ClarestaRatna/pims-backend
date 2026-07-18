const routes = (handler) => [
  {
    method: "POST",
    path: "/invoice-verification",
    handler: handler.postInvoiceVerificationHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "create_iv",
      },
    },
  },
  {
    method: "GET",
    path: "/invoice-verification",
    handler: handler.getInvoiceVerificationsHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_iv",
      },
    },
  },
  {
    method: "GET",
    path: "/invoice-verifications/gr-reference/{gr_id*}",
    handler: handler.getGRItemsForIVHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_iv",
      },
    },
  },
  {
    method: "GET",
    path: "/invoice-verification/{iv_id*}",
    handler: handler.getInvoiceVerificationByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_iv",
      },
    },
  },
  {
    method: "DELETE",
    path: "/invoice-verification/{iv_id*}",
    handler: handler.deleteInvoiceVerificationByIdHandler,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "delete_iv",
      },
    },
  },
];

module.exports = routes;
