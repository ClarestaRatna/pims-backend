class GoodsReceiptsHandler {
  constructor(usersService, goodsReceiptsService, validator) {
    this._usersService = usersService;
    this._goodsReceiptsService = goodsReceiptsService;
    this._validator = validator;
    this.postGoodsReceiptHandler = this.postGoodsReceiptHandler.bind(this);
    this.getGoodsReceiptsHandler = this.getGoodsReceiptsHandler.bind(this);
    this.getPOAvailableItemsForGRHandler =
      this.getPOAvailableItemsForGRHandler.bind(this);
    this.getGoodsReceiptByIdHandler =
      this.getGoodsReceiptByIdHandler.bind(this);
    this.putGoodsReceiptByIdHandler =
      this.putGoodsReceiptByIdHandler.bind(this);
    this.deleteGoodsReceiptByIdHandler =
      this.deleteGoodsReceiptByIdHandler.bind(this);
    this.getGoodsReceiptsBySupplierHandler =
      this.getGoodsReceiptsBySupplierHandler.bind(this);
  }
  async postGoodsReceiptHandler(request, h) {
    await this._validator.validatePostGoodsReceiptPayload(request.payload);
    const gr_id = await this._goodsReceiptsService.addGoodsReceipt(
      request.payload,
    );
    const response = h.response({
      status: "success",
      message: "Goods Receipt berhasil ditambahkan",
      data: {
        gr_id,
      },
    });
    response.code(201);
    return response;
  }
  async getGoodsReceiptsHandler(request) {
    const { gr_id, gr_date, supplier_id, location_id } = request.query;
    const goodsReceipts = await this._goodsReceiptsService.getGoodsReceipts(
      gr_id,
      gr_date,
      supplier_id,
      location_id,
    );
    return {
      status: "success",
      data: {
        goodsReceipts,
      },
    };
  }
  async getGoodsReceiptByIdHandler(request) {
    const { gr_id } = request.params;
    const goodsReceipt =
      await this._goodsReceiptsService.getGoodsReceiptById(gr_id);
    return {
      status: "success",
      data: {
        goodsReceipt,
      },
    };
  }
  async putGoodsReceiptByIdHandler(request) {
    await this._validator.validatePutRequisitionPayload(request.payload);
    const { gr_id } = request.params;
    await this._goodsReceiptsService.editGoodsReceiptById(
      gr_id,
      request.payload,
    );
    return {
      status: "success",
      message: "Data berhasil diperbarui",
    };
  }
  async deleteGoodsReceiptByIdHandler(request) {
    const { gr_id } = request.params;
    const { deleted_by } = request.query;
    await this._goodsReceiptsService.deleteGoodsReceipt(gr_id, deleted_by);
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
  async getPOAvailableItemsForGRHandler(request) {
    const { po_id } = request.params;
    // ambil daftar item PO terpilih yang belum diterima sepenuhnya, untuk referensi membuat GR
    const items =
      await this._goodsReceiptsService.getPOAvailableItemsForGR(po_id);
    return {
      status: "success",
      data: {
        items,
      },
    };
  }
  async getGoodsReceiptsBySupplierHandler(request) {
    const { supplier_id } = request.params;
    // ambil daftar GR berdasarkan supplier terpilih yang masih belum direferensikan IV, untuk referensi membuat IV
    const goodsReceipts =
      await this._goodsReceiptsService.getGoodsReceiptsBySupplier(supplier_id);
    return {
      status: "success",
      data: {
        goodsReceipts,
      },
    };
  }
}
module.exports = GoodsReceiptsHandler;
