class InventoryReportHandler {
  constructor(service) {
    this._service = service;
    this.getInventoryReport = this.getInventoryReport.bind(this);
  }
  async getInventoryReport(request, h) {
    const { location_id, category_id, product_id, based_on } = request.query;
    if (!location_id) {
      const response = h.response({
        status: "fail",
        message: "Location wajib dipilih",
      });
      response.code(400);
      return response;
    }
    const result = await this._service.getInventoryReport({
      location_id,
      category_id,
      product_id,
      based_on,
    });
    const response = h.response({
      status: "success",
      data: result,
    });
    response.code(200);
    return response;
  }
}

module.exports = InventoryReportHandler;
