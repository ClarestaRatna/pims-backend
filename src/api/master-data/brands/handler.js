const AuthorizationError = require("../../../exceptions/AuthorizationError");

class BrandsHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postBrandHandler = this.postBrandHandler.bind(this);
    this.getBrandsHandler = this.getBrandsHandler.bind(this);
    this.getBrandByIdHandler = this.getBrandByIdHandler.bind(this);
    this.putBrandByIdHandler = this.putBrandByIdHandler.bind(this);
  }
  async postBrandHandler(request, h) {
    await this._validator.validatePostBrandPayload(request.payload);
    const { brand_name, created_by } = request.payload;
    const brand_id = await this._service.addBrand({ brand_name, created_by });
    const response = h.response({
      status: "success",
      message: "Merek berhasil ditambahkan",
      data: {
        brand_id,
        brand_name,
      },
    });
    response.code(201);
    return response;
  }
  async getBrandsHandler(request) {
    const { q } = request.query;
    const brands = await this._service.getBrands(q);
    return {
      status: "success",
      data: {
        brands,
      },
    };
  }
  async getBrandByIdHandler(request) {
    const { brand_id } = request.params;
    const brand = await this._service.getBrandById(brand_id);
    return {
      status: "success",
      data: {
        brand,
      },
    };
  }
  async putBrandByIdHandler(request) {
    await this._validator.validatePutBrandPayload(request.payload);
    const { brand_id } = request.params;
    const { brand_name, changed_by } = request.payload;
    const brand = await this._service.editBrandById(brand_id, {
      brand_name,
      changed_by,
    });
    return {
      status: "success",
      message: "Merek berhasil diperbarui",
      data: {
        brand,
      },
    };
  }
}

module.exports = BrandsHandler;
