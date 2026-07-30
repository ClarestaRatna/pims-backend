class FreightsHandler {
  constructor(usersService, freightsService, validator) {
    this._usersService = usersService;
    this._freightsService = freightsService;
    this._validator = validator;
    this.postFreightHandler = this.postFreightHandler.bind(this);
    this.getAvailableFreightsHandler =
      this.getAvailableFreightsHandler.bind(this);
  }
  async postFreightHandler(request, h) {
    await this._validator.validatePostFreightsPayload(request.payload);
    const { iv_id, supplier_id, date, total, description, created_by } =
      request.payload;
    const freight_id = await this._freightsService.addFreight({
      iv_id,
      supplier_id,
      date,
      total,
      description,
      created_by,
    });
    const response = h.response({
      status: "success",
      message: "Freight berhasil ditambahkan",
      data: {
        freight_id,
      },
    });
    response.code(201);
    return response;
  }
  async getAvailableFreightsHandler(request) {
    const { supplier_id } = request.params;
    // ambil freight milik supplier yang belum direferensikan IV untuk membuat IV mode freight
    const freights =
      await this._freightsService.getAvailableFreightsBySupplier(supplier_id);
    return {
      status: "success",
      data: {
        freights,
      },
    };
  }
}
module.exports = FreightsHandler;
