const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class ConversionsService {
  constructor() {
    this._pool = new Pool();
  }

  async addConversion({ product_id, unit_id, volume, created_by }) {
    const queryGetLastId = {
      text: `SELECT conversion_id FROM unit_conversion ORDER BY conversion_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0]
      ? resultLastID.rows[0].conversion_id
      : null;
    const conversion_id = generateID(lastID, "CONV");

    try {
      const query = {
        text: "INSERT INTO unit_conversion (conversion_id, product_id, unit_id, volume,created_by) VALUES($1, $2, $3, $4,$5) RETURNING conversion_id",
        values: [
          conversion_id,
          product_id,
          unit_id,
          volume,
          created_by || null,
        ],
      };
      const result = await this._pool.query(query);
      if (!result.rows[0].conversion_id) {
        throw new InvariantError("Konversi gagal ditambahkan");
      }
      return result.rows[0].conversion_id;
    } catch (error) {
      // kode error standar pg (menangkap unique violation)
      if (error.code === "23505") {
        throw new InvariantError("Satuan sudah terdaftar");
      }
      throw error;
    }
  }

  async getConversion(product_id) {
    // is_used = true jika total kemunculan unit_id di semua transaksi lebih dari 0
    const query = {
      text: `
      SELECT 
        uc.*,
        CASE WHEN (
          (SELECT COUNT(*) FROM purchase_requisition_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
          + (SELECT COUNT(*) FROM purchase_order_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
          + (SELECT COUNT(*) FROM goods_receipt_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
          + (SELECT COUNT(*) FROM invoice_verification_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
          + (SELECT COUNT(*) FROM adjustment_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
          + (SELECT COUNT(*) FROM delivery_order_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
          + (SELECT COUNT(*) FROM stock_transfer_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
          + (SELECT COUNT(*) FROM sales_order_detail WHERE product_id = $1 AND unit_id = uc.unit_id)
        ) > 0 THEN true ELSE false END AS is_used
      FROM unit_conversion uc
      WHERE uc.product_id = $1
    `,
      values: [product_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async updateConversion(conversion_id, { unit_id, volume, changed_by }) {
    const checkQuery = {
      text: `
      SELECT uc.product_id, uc.unit_id, (
        (SELECT COUNT(*) FROM purchase_requisition_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
        + (SELECT COUNT(*) FROM purchase_order_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
        + (SELECT COUNT(*) FROM goods_receipt_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
        + (SELECT COUNT(*) FROM invoice_verification_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
        + (SELECT COUNT(*) FROM adjustment_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
        + (SELECT COUNT(*) FROM delivery_order_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
        + (SELECT COUNT(*) FROM stock_transfer_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
        + (SELECT COUNT(*) FROM sales_order_detail WHERE product_id = uc.product_id AND unit_id = uc.unit_id)
      ) AS usage_count
      FROM unit_conversion uc
      WHERE uc.conversion_id = $1
    `,
      values: [conversion_id],
    };
    const checkResult = await this._pool.query(checkQuery);
    if (!checkResult.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    if (parseInt(checkResult.rows[0].usage_count) > 0) {
      throw new InvariantError(
        "Unit konversi ini sudah dipakai di transaksi sehingga tidak bisa diubah",
      );
    }
    try {
      const query = {
        text: "UPDATE unit_conversion SET unit_id = $1, volume = $2, updated_at = NOW(), changed_by = $3 WHERE conversion_id = $4 RETURNING conversion_id",
        values: [unit_id, volume, changed_by || null, conversion_id],
      };
      const result = await this._pool.query(query);
      if (!result.rowCount) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      return result.rows[0].conversion_id;
    } catch (error) {
      if (error.code === "23505") {
        throw new InvariantError("Satuan sudah terdaftar");
      }
      throw error;
    }
  }
}

module.exports = ConversionsService;
