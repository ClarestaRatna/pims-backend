const routes = (handler) => [
  {
    method: "GET",
    path: "/reports/audit-trail",
    handler: handler.getAuditTrail,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_audit_trail_report",
      },
    },
  },
  {
    method: "GET",
    path: "/reports/audit-trail/entity-types",
    handler: handler.getAuditTrailByEntityTypes,
    options: {
      auth: "pimstest_jwt",
      plugins: {
        permission: "read_audit_trail_report",
      },
    },
  },
];

module.exports = routes;
