class PurchasingReportHandler {
  constructor(purchasingReportService) {
    this._purchasingReportService = purchasingReportService;
    this.getPurchasingReport = this.getPurchasingReport.bind(this);
    this.getFreightReport = this.getFreightReport.bind(this);
  }

  async getPurchasingReport(request, h) {
    const { from, to, category_id, product_id, supplier_id, location_id } =
      request.query;
    const report = await this._purchasingReportService.getPurchasingReport({
      from,
      to,
      category_id,
      product_id,
      supplier_id,
      location_id,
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
  async getFreightReport(request, h) {
    const { from, to, supplier_id } = request.query;
    const report = await this._purchasingReportService.getFreightReport({
      from,
      to,
      supplier_id,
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
module.exports = PurchasingReportHandler;
