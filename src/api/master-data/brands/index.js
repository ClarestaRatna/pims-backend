const BrandsHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "brands",
  version: "1.0.0",
  register: async (server, { service, validator }) => {
    const brandsHandler = new BrandsHandler(service, validator);
    server.route(routes(brandsHandler));
  },
};
