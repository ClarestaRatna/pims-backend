const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class UnitsService {
  constructor() {
    this._pool = new Pool();
  }
  // cegah duplikasi nama unit di daftar saat menambah data
  async verifyNewName(unit_name) {
    const query = {
      text: "SELECT unit_name FROM unit WHERE LOWER(unit_name) = LOWER($1)",
      values: [unit_name],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal menambahkan unit. Nama unit sudah tersedia",
      );
    }
  }
  // cegah duplikasi nama unit di daftar setelah mengubah nama
  async verifyUpdatedNewName(unit_id, unit_name) {
    const query = {
      text: "SELECT unit_name FROM unit WHERE LOWER(unit_name) = LOWER($1) AND unit_id != $2",
      values: [unit_name, unit_id],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal mengubah unit. Nama unit sudah digunakan oleh unit lain",
      );
    }
  }

  async addUnit({ unit_name, created_by }) {
    await this.verifyNewName(unit_name);
    const queryGetLastId = {
      text: `SELECT unit_id FROM unit ORDER BY unit_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0] ? resultLastID.rows[0].unit_id : null;
    const unit_id = generateID(lastID, "UNT");

    const query = {
      text: "INSERT INTO unit (unit_id, unit_name,created_by) VALUES($1, $2,$3) RETURNING unit_id",
      values: [unit_id, unit_name, created_by || null],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].unit_id) {
      throw new InvariantError("Unit gagal ditambahkan");
    }
    return result.rows[0].unit_id;
  }

  async getUnits(q) {
    const query = {
      text: `
          SELECT * FROM unit 
          WHERE ($1::text IS NULL OR unit_id ILIKE '%' || $1 || '%')
          OR ($1::text IS NULL OR unit_name ILIKE '%' || $1 || '%')
          ORDER BY unit_id ASC
        `,
      values: [q || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getUnitById(unit_id) {
    const query = {
      text: "SELECT * FROM unit WHERE unit_id = $1",
      values: [unit_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editUnitById(unit_id, { unit_name, changed_by }) {
    await this.verifyUpdatedNewName(unit_id, unit_name);
    const query = {
      text: "UPDATE unit SET unit_name = $1, updated_at = NOW(), changed_by = $2 WHERE unit_id = $3 RETURNING *",
      values: [unit_name, changed_by || null, unit_id],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = UnitsService;
