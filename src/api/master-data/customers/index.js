const routes = require("./routes");
const CustomersHandler = require("./handler");

module.exports = {
  name: "customers",
  version: "1.0.0",
  register: async (server, { service, validator }) => {
    const customersHandler = new CustomersHandler(service, validator);
    server.route(routes(customersHandler));
  },
};
