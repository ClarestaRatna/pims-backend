class StockAdjustmentReportHandler {
  constructor(service) {
    this._service = service;
    this.getStockAdjustmentReport = this.getStockAdjustmentReport.bind(this);
  }

  async getStockAdjustmentReport(request, h) {
    const { from, to, category_id, product_id } = request.query;
    const report = await this._service.getStockAdjustmentReport({
      from,
      to,
      category_id,
      product_id,
    });
    const response = h.response({
      status: "success",
      data: {
        report,
      },
    });
    response.code(200);
    return response;
  }
}

module.exports = StockAdjustmentReportHandler;
