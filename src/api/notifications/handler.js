class NotificationsHandler {
  constructor(service) {
    this._service = service;
    this.getNotificationsHandler = this.getNotificationsHandler.bind(this);
  }
  async getNotificationsHandler(request) {
    const { id: credentialId } = request.auth.credentials;
    const notifications =
      await this._service.getNotificationsForUser(credentialId);
    return {
      status: "success",
      data: {
        notifications,
      },
    };
  }
}

module.exports = NotificationsHandler;
