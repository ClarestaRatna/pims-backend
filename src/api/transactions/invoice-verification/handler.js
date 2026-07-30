class InvoiceVerificationsHandler {
  constructor(usersService, invoiceVerificationsService, validator) {
    this._usersService = usersService;
    this._invoiceVerificationsService = invoiceVerificationsService;
    this._validator = validator;
    this.postInvoiceVerificationHandler =
      this.postInvoiceVerificationHandler.bind(this);
    this.getInvoiceVerificationsHandler =
      this.getInvoiceVerificationsHandler.bind(this);
    this.getInvoiceVerificationByIdHandler =
      this.getInvoiceVerificationByIdHandler.bind(this);
    this.deleteInvoiceVerificationByIdHandler =
      this.deleteInvoiceVerificationByIdHandler.bind(this);
    this.getGRItemsForIVHandler = this.getGRItemsForIVHandler.bind(this);
  }
  async postInvoiceVerificationHandler(request, h) {
    await this._validator.validatePostInvoiceVerificationPayload(
      request.payload,
    );
    const iv_id =
      await this._invoiceVerificationsService.addInvoiceVerification(
        request.payload,
      );
    const response = h.response({
      status: "success",
      message: "Invoice Verification berhasil ditambahkan",
      data: {
        iv_id,
      },
    });
    response.code(201);
    return response;
  }
  async getInvoiceVerificationsHandler(request) {
    const { iv_id, posting_date, supplier_id } = request.query;
    const invoiceVerifications =
      await this._invoiceVerificationsService.getInvoiceVerifications(
        iv_id,
        posting_date,
        supplier_id,
      );
    return {
      status: "success",
      data: {
        invoiceVerifications,
      },
    };
  }
  async getInvoiceVerificationByIdHandler(request) {
    const { iv_id } = request.params;
    const invoiceVerification =
      await this._invoiceVerificationsService.getInvoiceVerificationById(iv_id);
    return {
      status: "success",
      data: {
        invoiceVerification,
      },
    };
  }
  async deleteInvoiceVerificationByIdHandler(request) {
    const { iv_id } = request.params;
    await this._invoiceVerificationsService.deleteInvoiceVerificationById(
      iv_id,
    );
    return {
      status: "success",
      message: "Data berhasil dihapus",
    };
  }
  async getGRItemsForIVHandler(request) {
    const { gr_id } = request.params;
    const { deleted_by } = request.query;
    // ambil daftar item GR terpilih yang belum direferensikan IV, untuk referensi membuat IV mode GR
    const items = await this._invoiceVerificationsService.getGRItemsForIV(
      gr_id,
      deleted_by,
    );
    return {
      status: "success",
      data: {
        items,
      },
    };
  }
}

module.exports = InvoiceVerificationsHandler;
