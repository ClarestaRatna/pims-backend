const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class BrandsService {
  constructor() {
    this._pool = new Pool();
  }
  // cegah duplikasi nama merek di daftar saat menambah data
  async verifyNewName(brand_name) {
    const query = {
      text: "SELECT brand_name FROM brand WHERE LOWER(brand_name) = LOWER($1)",
      values: [brand_name],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal menambahkan merek. Nama merek sudah tersedia",
      );
    }
  }
  // cegah duplikasi nama merek di daftar setelah mengubah nama
  async verifyUpdatedNewName(brand_id, brand_name) {
    const query = {
      text: "SELECT brand_name FROM brand WHERE LOWER(brand_name) = LOWER($1) AND brand_id != $2",
      values: [brand_name, brand_id],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal mengubah merek. Nama merek sudah digunakan oleh merek lain",
      );
    }
  }

  async addBrand({ brand_name, created_by }) {
    await this.verifyNewName(brand_name);
    const queryGetLastId = {
      text: `SELECT brand_id FROM brand ORDER BY brand_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0] ? resultLastID.rows[0].brand_id : null;
    const brand_id = generateID(lastID, "BR");

    const query = {
      text: "INSERT INTO brand (brand_id, brand_name,created_by) VALUES($1, $2,$3) RETURNING brand_id",
      values: [brand_id, brand_name, created_by || null],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].brand_id) {
      throw new InvariantError("Brand gagal ditambahkan");
    }
    return result.rows[0].brand_id;
  }

  async getBrands(q) {
    const query = {
      text: `
        SELECT * FROM brand 
        WHERE ($1::text IS NULL OR brand_id ILIKE '%' || $1 || '%')
        OR ($1::text IS NULL OR brand_name ILIKE '%' || $1 || '%')
        ORDER BY brand_id ASC
      `,
      values: [q || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getBrandById(brand_id) {
    const query = {
      text: "SELECT * FROM brand WHERE brand_id = $1",
      values: [brand_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editBrandById(brand_id, { brand_name, changed_by }) {
    await this.verifyUpdatedNewName(brand_id, brand_name);
    const query = {
      text: "UPDATE brand SET brand_name = $1, updated_at = NOW(), changed_by = $2 WHERE brand_id = $3 RETURNING *",
      values: [brand_name, changed_by || null, brand_id],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = BrandsService;
