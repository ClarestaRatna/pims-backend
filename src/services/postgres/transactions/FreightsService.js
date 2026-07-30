const { Pool } = require("pg");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");

class FreightsService {
  constructor() {
    this._pool = new Pool();
  }

  async addFreight({
    iv_id,
    supplier_id,
    date,
    total,
    description,
    created_by,
  }) {
    const dateObj = new Date(date);
    const month = convertedMonth(dateObj.getMonth() + 1);
    const year = dateObj.getFullYear();
    const queryGetLastId = {
      text: "SELECT freight_id FROM freight_header WHERE freight_id LIKE $1 ORDER BY freight_id DESC LIMIT 1",
      values: [`%/JNJ/FR/${month}/${year}`],
    };
    const resultDate = await this._pool.query(queryGetLastId);
    const lastID = resultDate.rows[0] ? resultDate.rows[0].freight_id : null;
    const freight_id = generateTransactionID(lastID, "FR", date);

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");

      const queryHeader = {
        text: "INSERT INTO freight_header(freight_id, supplier_id, date, total, iv_id, created_by) VALUES($1, $2, $3, $4, $5, $6)",
        values: [
          freight_id,
          supplier_id,
          date,
          total,
          iv_id,
          created_by || null,
        ],
      };
      await client.query(queryHeader);

      const queryDetail = {
        text: "INSERT INTO freight_detail(freight_id, description, subtotal, created_by, created_at) VALUES($1, $2, $3, $4, NOW())",
        values: [freight_id, description || null, total, created_by || null],
      };
      await client.query(queryDetail);
      await client.query("COMMIT");
      return freight_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // ambil freight milik supplier tertentu yang belum dibuatkan IV, sebagai referensi membuat IV mode freight
  async getAvailableFreightsBySupplier(supplier_id) {
    const query = {
      text: `
        SELECT fh.freight_id, fh.supplier_id, fh.date, fh.total, fd.description
        FROM freight_header fh
        JOIN freight_detail fd ON fh.freight_id = fd.freight_id
        WHERE fh.supplier_id = $1 AND fh.iv_id IS NULL
        ORDER BY fh.date ASC
      `,
      values: [supplier_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
}

module.exports = FreightsService;
