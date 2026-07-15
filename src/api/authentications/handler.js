class AuthenticationsHandler {
  constructor(authenticationsService, usersService, tokenManager, validator) {
    this._authenticationsService = authenticationsService;
    this._usersService = usersService;
    this._tokenManager = tokenManager;
    this._validator = validator;
    this.postAuthenticationHandler = this.postAuthenticationHandler.bind(this);
    this.putAuthenticationHandler = this.putAuthenticationHandler.bind(this);
    this.deleteAuthenticationHandler =
      this.deleteAuthenticationHandler.bind(this);
  }
  async postAuthenticationHandler(request, h) {
    try {
      await this._validator.validatePostAuthenticationPayload(request.payload);
      const { username, password } = request.payload;
      const { user_id, role_id } =
        await this._usersService.verifyUserCredential(username, password);
      const accessToken = await this._tokenManager.generateAccessToken({
        user_id,
        role_id,
      });
      const refreshToken = await this._tokenManager.generateRefreshToken({
        user_id,
        role_id,
      });
      await this._authenticationsService.addRefreshToken(user_id, refreshToken);
      const response = h.response({
        status: "success",
        message: "Authentication berhasil ditambahkan",
        data: {
          access_token: accessToken,
          refresh_token: refreshToken,
          role_id,
        },
      });
      response.code(201);
      return response;
    } catch (error) {
      console.error("ERROR postAuthenticationHandler:", error);
      throw error;
    }
  }
  async putAuthenticationHandler(request, h) {
    await this._validator.validatePutAuthenticationPayload(request.payload);
    const { refresh_token } = request.payload;
    await this._authenticationsService.verifyRefreshToken(refresh_token);
    const { user_id, role_id } =
      await this._tokenManager.verifyRefreshToken(refresh_token);
    const access_token = await this._tokenManager.generateAccessToken({
      user_id,
      role_id,
    });
    return {
      status: "success",
      message: "Access Token berhasil diperbarui",
      data: {
        access_token,
      },
    };
  }
  async deleteAuthenticationHandler(request, h) {
    await this._validator.validateDeleteAuthenticationPayload(request.payload);
    const { refresh_token } = request.payload;
    await this._authenticationsService.verifyRefreshToken(refresh_token);
    await this._authenticationsService.deleteRefreshToken(refresh_token);
    return {
      status: "success",
      message: "Refresh token berhasil dihapus",
    };
  }
}
module.exports = AuthenticationsHandler;
