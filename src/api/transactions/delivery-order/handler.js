class DeliveryOrderHandler {
  constructor(usersService, deliveryOrdersService, validator) {
    this._usersService = usersService;
    this._deliveryOrdersService = deliveryOrdersService;
    this._validator = validator;
    this.postDeliveryOrderHandler = this.postDeliveryOrderHandler.bind(this);
    this.getDeliveryOrdersHandler = this.getDeliveryOrdersHandler.bind(this);
    this.getDeliveryOrderByIdHandler =
      this.getDeliveryOrderByIdHandler.bind(this);
    this.putDeliveryOrderByIdHandler =
      this.putDeliveryOrderByIdHandler.bind(this);
    this.deleteDeliveryOrderByIdHandler =
      this.deleteDeliveryOrderByIdHandler.bind(this);
    this.getSOAvailableItemsHandler =
      this.getSOAvailableItemsHandler.bind(this);
  }
  async postDeliveryOrderHandler(request, h) {
    await this._validator.validatePostDeliveryOrdersPayload(request.payload);
    const { do_date, location_id, description, details, created_by } =
      request.payload;
    const do_id = await this._deliveryOrdersService.addDeliveryOrder({
      do_date,
      location_id,
      description,
      details,
      created_by,
    });
    const response = h.response({
      status: "success",
      message: "Delivery Order berhasil ditambahkan",
      data: {
        do_id,
      },
    });
    response.code(201);
    return response;
  }
  async getDeliveryOrdersHandler(request) {
    const { do_id, do_date, location_id } = request.query;
    const deliveryOrders = await this._deliveryOrdersService.getDeliveryOrders(
      do_id,
      do_date,
      location_id,
    );
    return {
      status: "success",
      data: {
        deliveryOrders,
      },
    };
  }
  async getDeliveryOrderByIdHandler(request) {
    const { do_id } = request.params;
    const deliveryOrder =
      await this._deliveryOrdersService.getDeliveryOrderById(do_id);
    return {
      status: "success",
      data: {
        deliveryOrder,
      },
    };
  }
  async putDeliveryOrderByIdHandler(request) {
    await this._validator.validatePutDeliveryOrdersPayload(request.payload);
    const { do_id } = request.params;
    const { do_date, location_id, description, details, changed_by } =
      request.payload;
    await this._deliveryOrdersService.editDeliveryOrderById(do_id, {
      do_date,
      location_id,
      description,
      details,
      changed_by,
    });
    return {
      status: "success",
      message: "Data berhasil diperbarui",
    };
  }
  async deleteDeliveryOrderByIdHandler(request) {
    const { do_id } = request.params;
    const { deleted_by } = request.query;
    await this._deliveryOrdersService.deleteDeliveryOrderById(
      do_id,
      deleted_by,
    );
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
  // ambil item SO terpilih yang masih tersedia/outstanding
  async getSOAvailableItemsHandler(request) {
    const { so_id } = request.params;
    const availableItems =
      await this._deliveryOrdersService.getSOAvailableItems(so_id);
    return {
      status: "success",
      data: {
        availableItems,
      },
    };
  }
}

module.exports = DeliveryOrderHandler;
