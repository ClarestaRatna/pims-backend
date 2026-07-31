class AuditTrailHandler {
  constructor(service) {
    this._service = service;
    this.getAuditTrail = this.getAuditTrail.bind(this);
    this.getAuditTrailByEntityTypes =
      this.getAuditTrailByEntityTypes.bind(this);
  }
  async getAuditTrail(request, h) {
    try {
      const { from, to, entity_type, actor } = request.query;
      const auditTrail = await this._service.getAuditTrail({
        from,
        to,
        entity_type,
        actor,
      });
      const response = h.response({
        status: "success",
        data: {
          auditTrail,
        },
      });
      response.code(200);
      return response;
    } catch (error) {
      console.error("AuditTrail error:", error.message);
      throw error;
    }
  }
  async getAuditTrailByEntityTypes(request, h) {
    const entityTypes = await this._service.getEntityTypes();
    const response = h.response({
      status: "success",
      data: {
        entityTypes,
      },
    });
    response.code(200);
    return response;
  }
}

module.exports = AuditTrailHandler;
