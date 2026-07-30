const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class CustomersService {
  constructor() {
    this._pool = new Pool();
  }
  // cegah duplikasi nama pelanggan di daftar saat menambah data
  async verifyNewCustomer(cust_name) {
    const query = {
      text: `
        SELECT cust_name FROM customer WHERE LOWER(cust_name) = LOWER($1)
      `,
      values: [cust_name],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal menambahkan pelanggan. Nama pelanggan sudah tersedia",
      );
    }
  }
  // cegah duplikasi nama pelanggan di daftar setelah mengubah nama
  async verifyUpdatedNewName(cust_id, cust_name) {
    const query = {
      text: "SELECT cust_name FROM customer WHERE LOWER(cust_name) = LOWER($1) AND cust_id != $2",
      values: [cust_name, cust_id],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal mengubah pelanggan. Nama pelanggan sudah digunakan oleh pelanggan lain",
      );
    }
  }

  async addCustomer({ cust_name, phone, email, address, created_by }) {
    await this.verifyNewCustomer(cust_name);
    const queryGetLastId = {
      text: `SELECT cust_id FROM customer ORDER BY cust_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0] ? resultLastID.rows[0].cust_id : null;
    const cust_id = generateID(lastID, "CUS");

    const query = {
      text: "INSERT INTO customer (cust_id, cust_name, phone, email, address, status,created_by) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING cust_id",
      values: [
        cust_id,
        cust_name,
        phone,
        email,
        address,
        true,
        created_by || null,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].cust_id) {
      throw new InvariantError("Pelanggan gagal ditambahkan");
    }
    return result.rows[0].cust_id;
  }

  async getCustomers(q, active_only) {
    const query = {
      text: `
          SELECT * FROM customer 
          WHERE (($1::text IS NULL OR cust_id ILIKE '%' || $1 || '%')
          OR ($1::text IS NULL OR cust_name ILIKE '%' || $1 || '%'))
          AND ($2::boolean IS NULL OR status = $2)
          ORDER BY cust_id ASC
        `,
      values: [q || null, active_only ?? null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getCustomerById(cust_id) {
    const query = {
      text: "SELECT * FROM customer WHERE cust_id = $1",
      values: [cust_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  // cek pelanggan masih punya SO berjalan (pending/partially ship) sebagai syarat menonaktifkan status pelanggan
  async checkCustomerInActiveTransactions(cust_id) {
    const query = {
      text: `
        SELECT DISTINCT 'SO' as source FROM sales_order_header
        WHERE cust_id = $1 AND status IN ('pending', 'partially ship');
      `,
      values: [cust_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async updateCustomerStatus(cust_id) {
    const currentStatus = {
      text: "SELECT status FROM customer WHERE cust_id = $1",
      values: [cust_id],
    };
    const currentResult = await this._pool.query(currentStatus);
    if (!currentResult.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    const isStatusCurrentlyActive = currentResult.rows[0].status;
    if (isStatusCurrentlyActive) {
      const isActive = await this.checkCustomerInActiveTransactions(cust_id);
      if (isActive.length > 0) {
        const message = isActive.map((u) => u.source).join(", ");
        throw new InvariantError(
          `Pelanggan masih digunakan di transaksi ${message} yang belum selesai sehingga tidak bisa dinonaktifkan`,
        );
      }
    }
    const query = {
      text: `UPDATE customer SET status = NOT status WHERE cust_id = $1 RETURNING status`,
      values: [cust_id],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0].status;
  }

  async editCustomerById(cust_id, payload) {
    const { cust_name, phone, email, address, changed_by } = payload;
    await this.verifyUpdatedNewName(cust_id, cust_name);
    const query = {
      text: "UPDATE customer SET cust_name = $1, phone = $2, email = $3, address = $4, updated_at = NOW(), changed_by = $5 WHERE cust_id = $6 RETURNING cust_id",
      values: [cust_name, phone, email, address, changed_by || null, cust_id],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = CustomersService;
