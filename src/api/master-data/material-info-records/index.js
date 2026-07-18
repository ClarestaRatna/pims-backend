const routes = require("./routes");
const InfoRecordsHandler = require("./handler");

module.exports = {
  name: "info_records",
  version: "1.0.0",
  register: async (server, { service, validator }) => {
    const infoRecordsHandler = new InfoRecordsHandler(service, validator);
    server.route(routes(infoRecordsHandler));
  },
};
