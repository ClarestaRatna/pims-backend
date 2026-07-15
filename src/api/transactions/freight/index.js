const FreightsHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "freight",
  version: "1.0.0",
  register: (server, { usersService, freightsService, validator }) => {
    const freightsHandler = new FreightsHandler(
      usersService,
      freightsService,
      validator,
    );
    server.route(routes(freightsHandler));
  },
};
