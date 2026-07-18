const routes = require("./routes");
const LocationsHandler = require("./handler");

module.exports = {
  name: "locations",
  version: "1.0.0",
  register: async (server, { service, validator }) => {
    const locationsHandler = new LocationsHandler(service, validator);
    server.route(routes(locationsHandler));
  },
};
