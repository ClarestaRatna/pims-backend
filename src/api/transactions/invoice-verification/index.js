const InvoiceVerificationsHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "invoice_verification",
  version: "1.0.0",
  register: (
    server,
    { usersService, invoiceVerificationsService, validator },
  ) => {
    const invoiceVerificationsHandler = new InvoiceVerificationsHandler(
      usersService,
      invoiceVerificationsService,
      validator,
    );
    server.route(routes(invoiceVerificationsHandler));
  },
};
