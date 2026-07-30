class StockAdjustmentsHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postStockAdjustmentHandler =
      this.postStockAdjustmentHandler.bind(this);
    this.getStockAdjustmentsHandler =
      this.getStockAdjustmentsHandler.bind(this);
    this.getStockAdjustmentByIdHandler =
      this.getStockAdjustmentByIdHandler.bind(this);
    this.putStockAdjustmentByIdHandler =
      this.putStockAdjustmentByIdHandler.bind(this);
    this.deleteStockAdjustmentByIdHandler =
      this.deleteStockAdjustmentByIdHandler.bind(this);
    this.getCurrentStockHandler = this.getCurrentStockHandler.bind(this);
  }
  async postStockAdjustmentHandler(request, h) {
    try {
      await this._validator.validatePostAdjustmentPayload(request.payload);
      const adj_id = await this._service.addStockAdjustment(request.payload);
      const response = h.response({
        status: "success",
        message: "Stock Adjustment berhasil ditambahkan",
        data: {
          adj_id,
        },
      });
      response.code(201);
      return response;
    } catch (error) {
      console.error("SA error:", error.message);
      throw error;
    }
  }
  async getStockAdjustmentsHandler(request) {
    const { adj_id, adj_date, location_id } = request.query;
    const stockAdjustments = await this._service.getStockAdjustments(
      adj_id,
      adj_date,
      location_id,
    );
    return {
      status: "success",
      data: {
        stockAdjustments,
      },
    };
  }
  async getStockAdjustmentByIdHandler(request) {
    const { adj_id } = request.params;
    const stockAdjustment = await this._service.getStockAdjustmentById(adj_id);
    return {
      status: "success",
      data: {
        stockAdjustment,
      },
    };
  }
  async putStockAdjustmentByIdHandler(request) {
    await this._validator.validatePutAdjustmentPayload(request.payload);
    const { adj_id } = request.params;
    await this._service.editStockAdjustmentById(adj_id, request.payload);
    return {
      status: "success",
      message: "Data berhasil diperbarui",
    };
  }
  async deleteStockAdjustmentByIdHandler(request) {
    const { adj_id } = request.params;
    const { deleted_by } = request.query;
    await this._service.deleteStockAdjustmentById(adj_id, deleted_by);
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
  async getCurrentStockHandler(request) {
    const { product_id, location_id } = request.params;
    const current_stock = await this._service.getCurrentStock(
      product_id,
      location_id,
    );
    return {
      status: "success",
      data: {
        current_stock,
      },
    };
  }
}

module.exports = StockAdjustmentsHandler;
