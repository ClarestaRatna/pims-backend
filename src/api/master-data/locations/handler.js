class LocationsHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postLocationHandler = this.postLocationHandler.bind(this);
    this.getLocationsHandler = this.getLocationsHandler.bind(this);
    this.getLocationByIdHandler = this.getLocationByIdHandler.bind(this);
    this.putLocationByIdHandler = this.putLocationByIdHandler.bind(this);
    this.patchLocationByIdHandler = this.patchLocationByIdHandler.bind(this);
  }
  async postLocationHandler(request, h) {
    await this._validator.validatePostLocationPayload(request.payload);
    const location_id = await this._service.addLocations(request.payload);
    const response = h.response({
      status: "success",
      message: "Lokasi berhasil ditambahkan",
      data: {
        location_id,
      },
    });
    response.code(201);
    return response;
  }
  async getLocationsHandler(request) {
    const { q, active_only } = request.query;
    const locations = await this._service.getLocations(
      q,
      active_only === "true" ? true : active_only === "false" ? false : null,
    );
    return {
      status: "success",
      data: {
        locations,
      },
    };
  }
  async getLocationByIdHandler(request) {
    const { location_id } = request.params;
    const location = await this._service.getLocationById(location_id);
    return {
      status: "success",
      data: {
        location,
      },
    };
  }
  async patchLocationByIdHandler(request) {
    const { location_id } = request.params;
    const status = await this._service.updateLocationStatus(location_id);
    return {
      status: "success",
      message: "Status lokasi berhasil diperbarui",
      data: {
        location_id,
        status,
      },
    };
  }
  async putLocationByIdHandler(request) {
    await this._validator.validatePutLocationPayload(request.payload);
    const { location_id } = request.params;
    const location = await this._service.editLocationById(
      location_id,
      request.payload,
    );
    return {
      status: "success",
      message: "Lokasi berhasil diperbarui",
      data: {
        location,
      },
    };
  }
}

module.exports = LocationsHandler;
