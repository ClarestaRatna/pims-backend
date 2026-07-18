class InventoryLedgerHandler {
  constructor(service) {
    this._service = service;
    this.getInventoryLedger = this.getInventoryLedger.bind(this);
  }
  async getInventoryLedger(request, h) {
    try {
      const { from, to, category_id, product_id, location_id } = request.query;
      const ledger = await this._service.getInventoryLedger({
        from,
        to,
        category_id,
        product_id,
        location_id,
      });
      const response = h.response({
        status: "success",
        data: {
          ledger,
        },
      });
      response.code(200);
      return response;
    } catch (error) {
      console.error("InventoryLedger error:", error.message);
      throw error;
    }
  }
}

module.exports = InventoryLedgerHandler;
