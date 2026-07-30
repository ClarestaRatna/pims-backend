class ConversionsHandler {
  constructor(productsService, conversionsService, validator) {
    this._productsService = productsService;
    this._conversionsService = conversionsService;
    this._validator = validator;
    this.postConversionHandler = this.postConversionHandler.bind(this);
    this.getConversionsHandler = this.getConversionsHandler.bind(this);
    this.putConversionByIdHandler = this.putConversionByIdHandler.bind(this);
  }
  async postConversionHandler(request, h) {
    await this._validator.validatePostConversionPayload(request.payload);
    const { product_id } = request.params;
    const { unit_id, volume, created_by } = request.payload;
    // mengecek apakah product_id benar-benar ada
    await this._productsService.getProductById(product_id);
    const conversion_id = await this._conversionsService.addConversion({
      product_id,
      unit_id,
      volume,
      created_by,
    });
    const response = h.response({
      status: "success",
      message: "Konversi berhasil ditambahkan",
      data: {
        conversion_id,
      },
    });
    response.code(201);
    return response;
  }
  async getConversionsHandler(request) {
    const { product_id } = request.params;
    // validasi keberadaan produk
    await this._productsService.getProductById(product_id);
    const conversions =
      await this._conversionsService.getConversion(product_id);
    return {
      status: "success",
      data: {
        conversions,
      },
    };
  }
  async putConversionByIdHandler(request) {
    await this._validator.validatePutConversionPayload(request.payload);
    const { product_id, conversion_id } = request.params;
    const { unit_id, volume, changed_by } = request.payload;
    await this._productsService.getProductById(product_id);
    await this._conversionsService.updateConversion(conversion_id, {
      unit_id,
      volume,
      changed_by,
    });
    return {
      status: "success",
      message: "Konversi berhasil diperbarui",
    };
  }
}

module.exports = ConversionsHandler;
