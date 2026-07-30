class UnitsHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postUnitHandler = this.postUnitHandler.bind(this);
    this.getUnitsHandler = this.getUnitsHandler.bind(this);
    this.getUnitByIdHandler = this.getUnitByIdHandler.bind(this);
    this.putUnitByIdHandler = this.putUnitByIdHandler.bind(this);
  }
  async postUnitHandler(request, h) {
    await this._validator.validatePostUnitPayload(request.payload);
    const { unit_name, created_by } = request.payload;
    const unit_id = await this._service.addUnit({ unit_name, created_by });
    const response = h.response({
      status: "success",
      message: "Unit berhasil ditambahkan",
      data: {
        unit_id,
        unit_name,
      },
    });
    response.code(201);
    return response;
  }
  async getUnitsHandler(request) {
    const { q } = request.query;
    const units = await this._service.getUnits(q);
    return {
      status: "success",
      data: {
        units,
      },
    };
  }
  async getUnitByIdHandler(request) {
    const { unit_id } = request.params;
    const unit = await this._service.getUnitById(unit_id);
    return {
      status: "success",
      data: {
        unit,
      },
    };
  }
  async putUnitByIdHandler(request, h) {
    await this._validator.validatePutUnitPayload(request.payload);
    const { unit_id } = request.params;
    const { unit_name, changed_by } = request.payload;
    const unit = await this._service.editUnitById(unit_id, {
      unit_name,
      changed_by,
    });
    return {
      status: "success",
      message: "Unit berhasil diperbarui",
      data: {
        unit,
      },
    };
  }
}

module.exports = UnitsHandler;
