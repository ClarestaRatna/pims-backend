class StockBalanceHandler {
  constructor(service) {
    this._service = service;
    this.getStockBalance = this.getStockBalance.bind(this);
    this.getAvailableBatchesHandler =
      this.getAvailableBatchesHandler.bind(this);
  }
  async getStockBalance(request, h) {
    const stockBalance = await this._service.getStockBalance();
    const response = h.response({
      status: "success",
      data: {
        stockBalance,
      },
    });
    response.code(200);
    return response;
  }

  async getAvailableBatchesHandler(request) {
    const { product_id } = request.params;
    // current_do_id: khusus mode edit, agar qty yang sudah terpakai di DO itu sendiri dianggap balik jadi available (tidak exclude)
    const { current_do_id } = request.query;
    const batches = await this._service.getAvailableBatches(
      product_id,
      current_do_id || null,
    );
    return {
      status: "success",
      data: {
        batches,
      },
    };
  }
}

module.exports = StockBalanceHandler;
