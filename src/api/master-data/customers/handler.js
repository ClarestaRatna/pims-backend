class CustomersHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postCustomerHandler = this.postCustomerHandler.bind(this);
    this.getCustomersHandler = this.getCustomersHandler.bind(this);
    this.getCustomerByIdHandler = this.getCustomerByIdHandler.bind(this);
    this.putCustomerByIdHandler = this.putCustomerByIdHandler.bind(this);
    this.patchCustomerByIdHandler = this.patchCustomerByIdHandler.bind(this);
  }
  async postCustomerHandler(request, h) {
    await this._validator.validatePostCustomerPayload(request.payload);
    const customer_id = await this._service.addCustomer(request.payload);
    const response = h.response({
      status: "success",
      message: "Pelanggan berhasil ditambahkan",
      data: {
        customer_id,
      },
    });
    response.code(201);
    return response;
  }
  async getCustomersHandler(request) {
    const { q, active_only } = request.query;
    const customers = await this._service.getCustomers(
      q,
      active_only === "true" ? true : active_only === "false" ? false : null,
    );
    return {
      status: "success",
      data: {
        customers,
      },
    };
  }
  async getCustomerByIdHandler(request) {
    const { cust_id } = request.params;
    const customer = await this._service.getCustomerById(cust_id);
    return {
      status: "success",
      data: {
        customer,
      },
    };
  }
  async putCustomerByIdHandler(request) {
    await this._validator.validatePutCustomerPayload(request.payload);
    const { cust_id } = request.params;
    const customer = await this._service.editCustomerById(
      cust_id,
      request.payload,
    );
    return {
      status: "success",
      message: "Pelanggan berhasil diperbarui",
      data: {
        customer,
      },
    };
  }
  async patchCustomerByIdHandler(request) {
    const { cust_id } = request.params;
    const status = await this._service.updateCustomerStatus(cust_id);
    return {
      status: "success",
      message: "Status pelanggan berhasil diperbarui",
      data: {
        customer_id: cust_id,
        status,
      },
    };
  }
}

module.exports = CustomersHandler;
