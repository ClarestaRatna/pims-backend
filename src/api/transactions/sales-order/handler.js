class SalesOrderHandler {
  constructor(usersService, salesOrdersService, validator) {
    this._usersService = usersService;
    this._salesOrdersService = salesOrdersService;
    this._validator = validator;
    this.postSalesOrderHandler = this.postSalesOrderHandler.bind(this);
    this.getSalesOrdersHandler = this.getSalesOrdersHandler.bind(this);
    this.getSalesOrderByIdHandler = this.getSalesOrderByIdHandler.bind(this);
    this.putSalesOrderByIdHandler = this.putSalesOrderByIdHandler.bind(this);
    this.deleteSalesOrderByIdHandler =
      this.deleteSalesOrderByIdHandler.bind(this);
  }
  async postSalesOrderHandler(request, h) {
    await this._validator.validatePostSalesOrderPayload(request.payload);
    const { cust_id, so_date, description, details, created_by } =
      request.payload;
    const so_id = await this._salesOrdersService.addSalesOrder({
      cust_id,
      so_date,
      description,
      details,
      created_by,
    });
    const response = h.response({
      status: "success",
      message: "Sales Order berhasil ditambahkan",
      data: {
        so_id,
      },
    });
    response.code(201);
    return response;
  }
  async getSalesOrdersHandler(request) {
    const { so_id, date, cust, status } = request.query;
    const so = await this._salesOrdersService.getSalesOrders(
      so_id,
      date,
      cust,
      status,
    );
    return {
      status: "success",
      data: {
        so,
      },
    };
  }
  async getSalesOrderByIdHandler(request) {
    const { so_id } = request.params;
    const so = await this._salesOrdersService.getSalesOrderById(so_id);
    return {
      status: "success",
      data: {
        so,
      },
    };
  }
  async putSalesOrderByIdHandler(request) {
    await this._validator.validatePutSalesOrderPayload(request.payload);
    const { so_id } = request.params;
    const { cust_id, so_date, description, details, changed_by } =
      request.payload;
    await this._salesOrdersService.editSalesOrderById(so_id, {
      cust_id,
      so_date,
      description,
      details,
      changed_by,
    });
    return {
      status: "success",
      message: "Data berhasil diperbarui",
    };
  }
  async deleteSalesOrderByIdHandler(request) {
    const { so_id } = request.params;
    const { deleted_by } = request.query;
    await this._salesOrdersService.deleteSalesOrderById(so_id, deleted_by);
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
}

module.exports = SalesOrderHandler;
