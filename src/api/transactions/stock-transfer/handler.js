class StockTransferHandler {
  constructor(usersService, stockTransfersService, validator) {
    this._usersService = usersService;
    this._stockTransfersService = stockTransfersService;
    this._validator = validator;
    this.postStockTransferHandler = this.postStockTransferHandler.bind(this);
    this.getStockTransfersHandler = this.getStockTransfersHandler.bind(this);
    this.getStockTransferByIdHandler =
      this.getStockTransferByIdHandler.bind(this);
    this.putStockTransferByIdHandler =
      this.putStockTransferByIdHandler.bind(this);
    this.deleteStockTransferByIdHandler =
      this.deleteStockTransferByIdHandler.bind(this);
    this.getDOAvailableItemsForSTHandler =
      this.getDOAvailableItemsForSTHandler.bind(this);
    this.getAvailableDOsForSTHandler =
      this.getAvailableDOsForSTHandler.bind(this);
  }
  async postStockTransferHandler(request, h) {
    await this._validator.validatePostStockTransferPayload(request.payload);
    const {
      do_id,
      transfer_date,
      from_loc_id,
      to_loc_id,
      description,
      details,
      created_by,
    } = request.payload;
    const st_id = await this._stockTransfersService.addStockTransfer({
      do_id,
      transfer_date,
      from_loc_id,
      to_loc_id,
      description,
      details,
      created_by,
    });
    const response = h.response({
      status: "success",
      message: "Stock Transfer berhasil ditambahkan",
      data: {
        st_id,
      },
    });
    response.code(201);
    return response;
  }
  async getStockTransfersHandler(request) {
    const { st_id, transfer_date, do_id } = request.query;
    const stockTransfers = await this._stockTransfersService.getStockTransfers(
      st_id,
      transfer_date,
      do_id,
    );
    return {
      status: "success",
      data: {
        stockTransfers,
      },
    };
  }
  async getStockTransferByIdHandler(request) {
    const { st_id } = request.params;
    const stockTransfer =
      await this._stockTransfersService.getStockTransferById(st_id);
    return {
      status: "success",
      data: { stockTransfer },
    };
  }
  async putStockTransferByIdHandler(request) {
    await this._validator.validatePutStockTransferPayload(request.payload);
    const { st_id } = request.params;
    const {
      transfer_date,
      from_loc_id,
      to_loc_id,
      description,
      details,
      changed_by,
    } = request.payload;
    await this._stockTransfersService.editStockTransferById(st_id, {
      transfer_date,
      from_loc_id,
      to_loc_id,
      description,
      details,
      changed_by,
    });
    return {
      status: "success",
      message: "Data berhasil diperbarui",
    };
  }
  async deleteStockTransferByIdHandler(request) {
    const { st_id } = request.params;
    const { deleted_by } = request.query;
    await this._stockTransfersService.deleteStockTransferById(
      st_id,
      deleted_by,
    );
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
  async getAvailableDOsForSTHandler() {
    // ambil daftar DO yang masih punya sisa qty untuk ditarik ST, untuk referensi DO di ST
    const deliveryOrders =
      await this._stockTransfersService.getAvailableDOIds();
    return {
      status: "success",
      data: {
        deliveryOrders,
      },
    };
  }
  async getDOAvailableItemsForSTHandler(request) {
    const { do_id } = request.params;
    // ambil item DO terpilih yang belum sepenuhnya ditarik ST, untuk referensi membuat ST
    const items =
      await this._stockTransfersService.getDOAvailableItemsForST(do_id);
    return {
      status: "success",
      data: {
        items,
      },
    };
  }
}

module.exports = StockTransferHandler;
