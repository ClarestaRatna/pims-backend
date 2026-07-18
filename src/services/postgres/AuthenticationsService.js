const { Pool } = require("pg");
const InvariantError = require("../../exceptions/InvariantError");

class AuthenticationsService {
  constructor() {
    this._pool = new Pool();
  }
  async addRefreshToken(userId, token) {
    const expiredAt = new Date();
    expiredAt.setDate(expiredAt.getDate() + 7);
    const query = {
      text: "INSERT INTO access_token_user (user_id, token, expired_at) VALUES($1, $2, $3)",
      values: [userId, token, expiredAt],
    };
    await this._pool.query(query);
  }
  // mengecek token ada di database dan valid
  async verifyRefreshToken(token) {
    const query = {
      text: "SELECT token FROM access_token_user WHERE token = $1",
      values: [token],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new InvariantError("Refresh token tidak valid");
    }
  }
  async deleteRefreshToken(token) {
    const query = {
      text: "DELETE FROM access_token_user WHERE token = $1",
      values: [token],
    };
    await this._pool.query(query);
  }
}

module.exports = AuthenticationsService;
