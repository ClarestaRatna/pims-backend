const routes = require("./routes");
const ConversionsHandler = require("./handler");

module.exports = {
  name: "conversions",
  version: "1.0.0",
  register: async (
    server,
    { productsService, conversionsService, validator },
  ) => {
    const conversionsHandler = new ConversionsHandler(
      productsService,
      conversionsService,
      validator,
    );
    server.route(routes(conversionsHandler));
  },
};
