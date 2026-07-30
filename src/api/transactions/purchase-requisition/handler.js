class PurchaseRequisitionsHandler {
  constructor(usersService, purchaseRequisitionsService, validator) {
    this._usersService = usersService;
    this._purchaseRequisitionsService = purchaseRequisitionsService;
    this._validator = validator;
    this.postPurchaseRequisitionHandler =
      this.postPurchaseRequisitionHandler.bind(this);
    this.getPurchaseRequisitionsHandler =
      this.getPurchaseRequisitionsHandler.bind(this);
    this.getPurchaseRequisitionByIdHandler =
      this.getPurchaseRequisitionByIdHandler.bind(this);
    this.putPurchaseRequisitionByIdHandler =
      this.putPurchaseRequisitionByIdHandler.bind(this);
    this.deletePurchaseRequisitionByIdHandler =
      this.deletePurchaseRequisitionByIdHandler.bind(this);
  }
  async postPurchaseRequisitionHandler(request, h) {
    await this._validator.validatePostRequisitionPayload(request.payload);
    const { request_date, details, created_by } = request.payload;
    const pr_id = await this._purchaseRequisitionsService.addRequisition({
      request_date,
      details,
      created_by,
    });
    const response = h.response({
      status: "success",
      message: "Purchase Requisition berhasil ditambahkan",
      data: {
        pr_id,
      },
    });
    response.code(201);
    return response;
  }
  async getPurchaseRequisitionsHandler(request, h) {
    const { pr_id, date, status } = request.query;
    const pr = await this._purchaseRequisitionsService.getRequisitions(
      pr_id,
      date,
      status,
    );
    return {
      status: "success",
      data: {
        pr,
      },
    };
  }
  async getPurchaseRequisitionByIdHandler(request) {
    const { pr_id } = request.params;
    const pr =
      await this._purchaseRequisitionsService.getRequisitionById(pr_id);
    return {
      status: "success",
      data: {
        pr,
      },
    };
  }
  async putPurchaseRequisitionByIdHandler(request, h) {
    await this._validator.validatePutRequisitionPayload(request.payload);
    const { pr_id } = request.params;
    const { request_date, details, changed_by } = request.payload;
    await this._purchaseRequisitionsService.editRequisitionById(pr_id, {
      request_date,
      details,
      changed_by,
    });
    return {
      status: "success",
      message: "Data berhasil diperbarui",
    };
  }
  async deletePurchaseRequisitionByIdHandler(request, h) {
    const { pr_id } = request.params;
    const { deleted_by } = request.query;
    await this._purchaseRequisitionsService.deleteRequisitionById(
      pr_id,
      deleted_by,
    );
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
}

module.exports = PurchaseRequisitionsHandler;
