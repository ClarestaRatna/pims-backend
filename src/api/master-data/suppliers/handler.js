class SuppliersHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postSupplierHandler = this.postSupplierHandler.bind(this);
    this.getSuppliersHandler = this.getSuppliersHandler.bind(this);
    this.getSupplierByIdHandler = this.getSupplierByIdHandler.bind(this);
    this.putSupplierByIdHandler = this.putSupplierByIdHandler.bind(this);
    this.patchSupplierByIdHandler = this.patchSupplierByIdHandler.bind(this);
  }
  async postSupplierHandler(request, h) {
    await this._validator.validatePostSupplierPayload(request.payload);
    const supplier_id = await this._service.addSupplier(request.payload);
    const response = h.response({
      status: "success",
      message: "Pemasok berhasil ditambahkan",
      data: {
        supplier_id,
      },
    });
    response.code(201);
    return response;
  }
  async getSuppliersHandler(request) {
    const { q, active_only } = request.query;
    const suppliers = await this._service.getSuppliers(
      q,
      active_only === "true" ? true : active_only === "false" ? false : null,
    );
    return {
      status: "success",
      data: {
        suppliers,
      },
    };
  }
  async getSupplierByIdHandler(request) {
    const { supplier_id } = request.params;
    const supplier = await this._service.getSupplierById(supplier_id);
    return {
      status: "success",
      data: {
        supplier,
      },
    };
  }
  async patchSupplierByIdHandler(request) {
    const { supplier_id } = request.params;
    const status = await this._service.updateSupplierStatus(supplier_id);
    return {
      status: "success",
      message: "Status pemasok berhasil diperbarui",
      data: {
        supplier_id,
        status,
      },
    };
  }
  async putSupplierByIdHandler(request) {
    await this._validator.validatePutSupplierPayload(request.payload);
    const { supplier_id } = request.params;
    await this._service.editSupplierById(supplier_id, request.payload);
    return {
      status: "success",
      message: "Pemasok berhasil diperbarui",
      data: {
        supplier_id,
      },
    };
  }
}

module.exports = SuppliersHandler;
