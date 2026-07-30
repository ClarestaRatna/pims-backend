class InfoRecordsHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postInfoRecordHandler = this.postInfoRecordHandler.bind(this);
    this.getInfoRecordsHandler = this.getInfoRecordsHandler.bind(this);
    this.getInfoRecordByIdHandler = this.getInfoRecordByIdHandler.bind(this);
    this.putInfoRecordByIdHandler = this.putInfoRecordByIdHandler.bind(this);
  }
  async postInfoRecordHandler(request, h) {
    await this._validator.validatePostInfoRecordPayload(request.payload);
    const info_record_id = await this._service.addInfoRecord(request.payload);
    const response = h.response({
      status: "success",
      message: "Material Info Record berhasil ditambahkan",
      data: {
        info_record_id,
      },
    });
    response.code(201);
    return response;
  }
  async getInfoRecordsHandler(request) {
    const { info_record_id, supplier_id, product_id, active_only } =
      request.query;
    const info_records = await this._service.getInfoRecords(
      info_record_id,
      supplier_id,
      product_id,
      active_only === "true" ? true : active_only === "false" ? false : null,
    );
    return {
      status: "success",
      data: {
        info_records,
      },
    };
  }
  async getInfoRecordByIdHandler(request) {
    const { info_record_id } = request.params;
    const info_record = await this._service.getInfoRecordById(info_record_id);
    return {
      status: "success",
      data: {
        info_record,
      },
    };
  }
  async putInfoRecordByIdHandler(request) {
    await this._validator.validatePutInfoRecordPayload(request.payload);
    const { info_record_id } = request.params;
    const { supplier_product_code, supplier_product_name, changed_by } =
      request.payload;
    const info_record = await this._service.editInfoRecordById(info_record_id, {
      supplier_product_code,
      supplier_product_name,
      changed_by,
    });
    return {
      status: "success",
      message: "Info Record berhasil diperbarui",
      data: {
        info_record,
      },
    };
  }
}

module.exports = InfoRecordsHandler;
