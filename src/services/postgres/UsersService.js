const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const InvariantError = require("../../exceptions/InvariantError");
const NotFoundError = require("../../exceptions/NotFoundError");
const AuthenticationError = require("../../exceptions/AuthenticationError");
const AuthorizationError = require("../../exceptions/AuthorizationError");

class UsersService {
  constructor() {
    this._pool = new Pool();
  }
  // cegah duplikasi nama pengguna di daftar saat menambah data
  async verifyNewUsername(username) {
    const query = {
      text: 'SELECT username FROM "user" WHERE username = $1',
      values: [username],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal menambahkan user. Username sudah digunakan",
      );
    }
  }

  async addUser({ username, password, role_id }) {
    await this.verifyNewUsername(username);
    const hashedPassword = await bcrypt.hash(password, 10);
    const query = {
      text: 'INSERT INTO "user"(username, hashed_password, role_id) VALUES($1, $2, $3) RETURNING user_id',
      values: [username, hashedPassword, role_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].user_id) {
      throw new InvariantError("User gagal ditambahkan");
    }
    return result.rows[0].user_id;
  }

  // Pemimpin melihat daftar pengguna
  async getUsers() {
    const query = {
      text: 'SELECT user_id, username, role_id, status FROM "user" ORDER BY user_id',
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getUserById(userId) {
    const query = {
      text: 'SELECT user_id, username, role_id, status FROM "user" WHERE user_id = $1',
      values: [userId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("User tidak ditemukan");
    }
    return result.rows[0];
  }

  async updateUserStatus(userId) {
    const query = {
      text: 'UPDATE "user" SET status = NOT status WHERE user_id = $1 RETURNING user_id, status',
      values: [userId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("User tidak ditemukan");
    }
    return result.rows[0];
  }

  async updateUserPassword(userId, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const query = {
      text: 'UPDATE "user" SET hashed_password = $1 WHERE user_id = $2 RETURNING user_id',
      values: [hashedPassword, userId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("User tidak ditemukan");
    }
    return result.rows[0].user_id;
  }

  // mengecek kredensial pengguna
  async verifyUserCredential(username, password) {
    const query = {
      text: 'SELECT user_id, hashed_password, role_id, status FROM "user" WHERE username = $1',
      values: [username],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new AuthenticationError("Kredensial yang Anda berikan salah");
    }
    const { user_id, hashed_password, role_id, status } = result.rows[0];

    if (status === false) {
      throw new AuthenticationError("Akun Anda telah dinonaktifkan");
    }
    const match = await bcrypt.compare(password, hashed_password);
    if (!match) {
      throw new AuthenticationError("Kredensial yang Anda berikan salah");
    }
    return { user_id, role_id };
  }

  // mengecek akses dari pengguna
  async verifyRootUser(userId) {
    const query = {
      text: 'SELECT role_id FROM "user" WHERE user_id = $1',
      values: [userId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Root user tidak ditemukan");
    }
    const rootUser = result.rows[0];
    if (rootUser.role_id !== 1) {
      throw new AuthorizationError("Anda tidak berhak mengakses resource ini");
    }
  }

  // mengecek hak yang dimiliki pengguna
  async verifyPermission(user_id, permission) {
    const query = {
      text: `
        SELECT 1 FROM "user" u
        JOIN roles_permission rp ON u.role_id = rp.role_id
        JOIN permission p ON rp.permission_id = p.permission_id  
        WHERE u.user_id = $1 AND p.permission_name = $2
      `,
      values: [user_id, permission],
    };
    const result = await this._pool.query(query);
    if (result.rowCount === 0) {
      throw new AuthorizationError("Anda tidak berhak mengakses resource ini");
    }
  }
}

module.exports = UsersService;
