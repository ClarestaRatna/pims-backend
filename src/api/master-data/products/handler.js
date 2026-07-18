class ProductsHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postProductHandler = this.postProductHandler.bind(this);
    this.getProductsHandler = this.getProductsHandler.bind(this);
    this.getProductByIdHandler = this.getProductByIdHandler.bind(this);
    this.putProductByIdHandler = this.putProductByIdHandler.bind(this);
    this.patchProductByIdHandler = this.patchProductByIdHandler.bind(this);
  }
  async postProductHandler(request, h) {
    await this._validator.validatePostProductPayload(request.payload);
    const product_id = await this._service.addProducts(request.payload);
    const response = h.response({
      status: "success",
      message: "Produk berhasil ditambahkan",
      data: {
        product_id,
      },
    });
    response.code(201);
    return response;
  }
  async getProductsHandler(request) {
    const { q, active_only } = request.query;
    const products = await this._service.getProducts(
      q,
      active_only === "true" ? true : active_only === "false" ? false : null,
    );
    return {
      status: "success",
      data: {
        products,
      },
    };
  }
  async getProductByIdHandler(request) {
    const { product_id } = request.params;
    const product = await this._service.getProductById(product_id);
    return {
      status: "success",
      data: {
        product,
      },
    };
  }
  async putProductByIdHandler(request) {
    await this._validator.validatePutProductPayload(request.payload);
    const { product_id } = request.params;
    const product = await this._service.editProductById(
      product_id,
      request.payload,
    );
    return {
      status: "success",
      message: "Produk berhasil diperbarui",
      data: {
        product,
      },
    };
  }
  async patchProductByIdHandler(request) {
    const { product_id } = request.params;
    const status = await this._service.updateProductStatus(product_id);
    return {
      status: "success",
      message: "Status produk berhasil diperbarui",
      data: {
        product_id,
        status,
      },
    };
  }
}

module.exports = ProductsHandler;
