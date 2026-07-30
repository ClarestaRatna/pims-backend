const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class CategoriesService {
  constructor() {
    this._pool = new Pool();
  }
  // cegah duplikasi nama kategori di daftar saat menambah data
  async verifyNewName(category_name) {
    const query = {
      text: "SELECT category_name FROM category WHERE LOWER(category_name) = LOWER($1)",
      values: [category_name],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal menambahkan kategori. Nama kategori sudah tersedia",
      );
    }
  }
  // cegah duplikasi nama kategori di daftar setelah mengubah nama
  async verifyUpdatedNewName(category_id, category_name) {
    const query = {
      text: "SELECT category_name FROM category WHERE LOWER(category_name) = LOWER($1) AND category_id != $2",
      values: [category_name, category_id],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal mengubah kategori. Nama kategori sudah digunakan oleh kategori lain",
      );
    }
  }

  async addCategory({ category_name, created_by }) {
    await this.verifyNewName(category_name);
    const queryGetLastId = {
      text: `SELECT category_id FROM category ORDER BY category_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0]
      ? resultLastID.rows[0].category_id
      : null;
    const category_id = generateID(lastID, "CAT");

    const query = {
      text: "INSERT INTO category (category_id, category_name, created_by) VALUES($1, $2, $3) RETURNING category_id",
      values: [category_id, category_name, created_by || null],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].category_id) {
      throw new InvariantError("Kategori gagal ditambahkan");
    }
    return result.rows[0].category_id;
  }

  async getCategories(q) {
    const query = {
      text: `
        SELECT * FROM category 
        WHERE ($1::text IS NULL OR category_id ILIKE '%' || $1 || '%')
        OR ($1::text IS NULL OR category_name ILIKE '%' || $1 || '%')
        ORDER BY category_id ASC
      `,
      values: [q || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getCategoryById(category_id) {
    const query = {
      text: "SELECT * FROM category WHERE category_id = $1",
      values: [category_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editCategoryById(category_id, { category_name, changed_by }) {
    await this.verifyUpdatedNewName(category_id, category_name);
    const query = {
      text: "UPDATE category SET category_name = $1, updated_at = NOW(), changed_by = $2 WHERE category_id = $3 RETURNING *",
      values: [category_name, changed_by || null, category_id],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = CategoriesService;
