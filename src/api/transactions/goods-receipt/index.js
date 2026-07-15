const GoodsReceiptsHandler = require("./handler");
const routes = require("./routes");

const goodsReceipts = {
  name: "goods-receipts",
  register: async (
    server,
    { usersService, goodsReceiptsService, validator },
  ) => {
    const goodsReceiptsHandler = new GoodsReceiptsHandler(
      usersService,
      goodsReceiptsService,
      validator,
    );
    server.route(routes(goodsReceiptsHandler));
  },
};

module.exports = goodsReceipts;
