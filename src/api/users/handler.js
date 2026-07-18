const InvariantError = require("../../exceptions/InvariantError");

class UsersHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postUserHandler = this.postUserHandler.bind(this);
    this.getUsersHandler = this.getUsersHandler.bind(this);
    this.getUserByIdHandler = this.getUserByIdHandler.bind(this);
    this.patchUserStatusByIdHandler =
      this.patchUserStatusByIdHandler.bind(this);
    this.patchUserPasswordByIdHandler =
      this.patchUserPasswordByIdHandler.bind(this);
  }
  async postUserHandler(request, h) {
    await this._validator.validateUserPayload(request.payload);
    const { id: credentialId } = request.auth.credentials;
    await this._service.verifyRootUser(credentialId);
    const { username, password, role_id } = request.payload;
    const user_id = await this._service.addUser({
      username,
      password,
      role_id,
    });
    const response = h.response({
      status: "success",
      message: "User berhasil ditambahkan",
      data: {
        user_id,
      },
    });
    response.code(201);
    return response;
  }
  async getUsersHandler(request) {
    const { id: credentialId } = request.auth.credentials;
    await this._service.verifyRootUser(credentialId);
    const users = await this._service.getUsers();
    return {
      status: "success",
      data: {
        users,
      },
    };
  }
  async getUserByIdHandler(request, h) {
    const { user_id } = request.params;
    const { id: credentialId } = request.auth.credentials;
    await this._service.verifyRootUser(credentialId);
    const user = await this._service.getUserById(user_id);
    return {
      status: "success",
      data: {
        user,
      },
    };
  }
  async patchUserStatusByIdHandler(request) {
    const { user_id } = request.params;
    const { id: credentialId } = request.auth.credentials;
    await this._service.verifyRootUser(credentialId);
    const updatedData = await this._service.updateUserStatus(user_id);
    return {
      status: "success",
      message: "Status user berhasil diperbarui",
      data: {
        user_id: updatedData.user_id,
        status: updatedData.status,
      },
    };
  }
  async patchUserPasswordByIdHandler(request) {
    await this._validator.validateUserPasswordPayload(request.payload);
    const { user_id } = request.params;
    const { id: credentialId } = request.auth.credentials;
    const { new_password, confirm_password } = request.payload;
    if (new_password !== confirm_password) {
      throw new InvariantError("Konfirmasi password baru tidak cocok");
    }
    await this._service.verifyRootUser(credentialId);
    await this._service.updateUserPassword(user_id, new_password);
    return {
      status: "success",
      message: "Password user berhasil diperbarui",
      data: {},
    };
  }
}

module.exports = UsersHandler;
