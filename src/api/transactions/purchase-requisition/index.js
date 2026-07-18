const PurchaseRequisitionsHandler = require("./handler");
const routes = require("./routes");

module.exports = {
  name: "purchase_requisition",
  version: "1.0.0",
  register: (
    server,
    { usersService, purchaseRequisitionsService, validator },
  ) => {
    const purchaseRequisitionHandler = new PurchaseRequisitionsHandler(
      usersService,
      purchaseRequisitionsService,
      validator,
    );
    server.route(routes(purchaseRequisitionHandler));
  },
};
