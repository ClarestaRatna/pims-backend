const AuditTrailHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "audit-trail",
  version: "1.0.0",
  register: (server, { service }) => {
    const auditTrailHandler = new AuditTrailHandler(service);
    server.route(routes(auditTrailHandler));
  },
};
