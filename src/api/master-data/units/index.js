const UnitsHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "units",
  version: "1.0.0",
  register: async (server, { service, validator }) => {
    const unitsHandler = new UnitsHandler(service, validator);
    server.route(routes(unitsHandler));
  },
};
