class PurchaseOrdersHandler {
  constructor(usersService, purchaseOrdersService, validator) {
    this._usersService = usersService;
    this._purchaseOrdersService = purchaseOrdersService;
    this._validator = validator;
    this.postPurchaseOrderHandler = this.postPurchaseOrderHandler.bind(this);
    this.getPurchaseOrdersHandler = this.getPurchaseOrdersHandler.bind(this);
    this.getPurchaseOrderByIdHandler =
      this.getPurchaseOrderByIdHandler.bind(this);
    this.putPurchaseOrderByIdHandler =
      this.putPurchaseOrderByIdHandler.bind(this);
    this.deletePurchaseOrderByIdHandler =
      this.deletePurchaseOrderByIdHandler.bind(this);
    this.cancelPurchaseOrderByIdHandler =
      this.cancelPurchaseOrderByIdHandler.bind(this);
    this.getPRAvailableItemsForPOHandler =
      this.getPRAvailableItemsForPOHandler.bind(this);
  }
  async postPurchaseOrderHandler(request, h) {
    await this._validator.validatePostPurchaseOrderPayload(request.payload);
    const po_id = await this._purchaseOrdersService.addPurchaseOrder(
      request.payload,
    );
    const response = h.response({
      status: "success",
      message: "Purchase Order berhasil ditambahkan",
      data: {
        po_id,
      },
    });
    response.code(201);
    return response;
  }
  async getPurchaseOrdersHandler(request) {
    const { po_id, po_date, supplier_id, status } = request.query;
    const purchaseOrders = await this._purchaseOrdersService.getPurchaseOrders(
      po_id,
      po_date,
      supplier_id,
      status,
    );
    return {
      status: "success",
      data: {
        purchaseOrders,
      },
    };
  }
  async getPurchaseOrderByIdHandler(request) {
    const { po_id } = request.params;
    const purchaseOrder =
      await this._purchaseOrdersService.getPurchaseOrderById(po_id);
    return {
      status: "success",
      data: {
        purchaseOrder,
      },
    };
  }
  async putPurchaseOrderByIdHandler(request) {
    await this._validator.validatePutPurchaseOrderPayload(request.payload);
    const { po_id } = request.params;
    await this._purchaseOrdersService.editPurchaseOrderById(
      po_id,
      request.payload,
    );
    return {
      status: "success",
      message: "Data berhasil diperbarui",
    };
  }
  async deletePurchaseOrderByIdHandler(request) {
    const { po_id } = request.params;
    const { deleted_by } = request.query;
    await this._purchaseOrdersService.deletePurchaseOrder(po_id, deleted_by);
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
  async cancelPurchaseOrderByIdHandler(request) {
    const { po_id } = request.params;
    const { status } = request.payload;
    await this._purchaseOrdersService.cancelPurchaseOrder(po_id, status);
    return {
      status: "success",
      message: "Purchase Order berhasil dibatalkan",
    };
  }
  async getPRAvailableItemsForPOHandler(request) {
    const { pr_id } = request.params;
    // ambil daftar item PR terpilih yang belum sepenuhnya dibuatkan PO, untuk referensi membuat PO
    const items =
      await this._purchaseOrdersService.getPRAvailableItemsForPO(pr_id);
    return {
      status: "success",
      data: {
        items,
      },
    };
  }
}
module.exports = PurchaseOrdersHandler;
