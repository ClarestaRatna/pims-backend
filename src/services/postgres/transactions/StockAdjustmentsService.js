const { Pool } = require("pg");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const NotFoundError = require("../../../exceptions/NotFoundError");
const InvariantError = require("../../../exceptions/InvariantError");

class StockAdjustmentsService {
  constructor() {
    this._pool = new Pool();
  }

  async getCurrentStock(product_id, location_id) {
    const query = {
      text: `
        WITH movements AS (
          SELECT grd.product_id, grd.qty AS qty_in, 0::numeric AS qty_out
          FROM goods_receipt_detail grd
          JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
          WHERE grh.location_id = $2 AND grd.product_id = $1

          UNION ALL

          SELECT std.product_id, std.qty AS qty_in, 0::numeric AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id
          WHERE sth.to_loc_id = $2 AND std.product_id = $1

          UNION ALL

          SELECT std.product_id, 0::numeric AS qty_in, std.qty AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id
          WHERE sth.from_loc_id = $2 AND std.product_id = $1

          UNION ALL

          SELECT sad.product_id, sad.qty_change AS qty_in, 0::numeric AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sah.location_id = $2 AND sad.product_id = $1 AND sad.qty_change > 0

          UNION ALL

          SELECT sad.product_id, 0::numeric AS qty_in, ABS(sad.qty_change) AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sah.location_id = $2 AND sad.product_id = $1 AND sad.qty_change < 0
        )
        SELECT COALESCE(SUM(qty_in - qty_out), 0) AS current_stock
        FROM movements
      `,
      values: [product_id, location_id],
    };
    const result = await this._pool.query(query);
    return result.rows[0] ? parseFloat(result.rows[0].current_stock) : 0;
  }

  // qty_change negatif tidak boleh membuat stock menjadi minus
  async _validateNegativeStock(client, product_id, location_id, qty_change) {
    const qtyChange = parseFloat(qty_change);
    const currentStock = await this.getCurrentStock(product_id, location_id);
    const resultQtyChange = currentStock + qtyChange;
    if (resultQtyChange < 0) {
      throw new InvariantError(
        `Penyesuaian stok tidak valid: stok produk hanya tersisa ${currentStock}`,
      );
    }
  }
  async _updateStockSummary(client, product_id, location_id, qty_change) {
    // upsert: kalau belum ada baris di stock_summary, buat dulu
    await client.query(
      `INSERT INTO stock_summary(product_id, location_id, on_hand_stock)
       VALUES($1, $2, $3)
       ON CONFLICT (product_id, location_id)
       DO UPDATE SET on_hand_stock = stock_summary.on_hand_stock + $3`,
      [product_id, location_id, qty_change],
    );
  }

  async addStockAdjustment({
    adj_date,
    location_id,
    reason,
    created_by,
    details,
    changed_by,
  }) {
    const date = new Date(adj_date);
    const month = convertedMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const queryGetLastId = {
      text: "SELECT adj_id FROM adjustment_header WHERE adj_id LIKE $1 ORDER BY adj_id DESC LIMIT 1",
      values: [`%/JNJ/SA/${month}/${year}`],
    };
    const resultDate = await this._pool.query(queryGetLastId);
    const lastID = resultDate.rows[0] ? resultDate.rows[0].adj_id : null;
    const adj_id = generateTransactionID(lastID, "SA", adj_date);

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO adjustment_header(adj_id, adj_date, location_id, reason, created_by)
         VALUES($1, $2, $3, $4, $5)`,
        [adj_id, adj_date, location_id, reason, created_by || null],
      );
      for (const item of details) {
        await this._validateNegativeStock(
          client,
          item.product_id,
          location_id,
          item.qty_change,
        );
        await client.query(
          `INSERT INTO adjustment_detail(adj_id, product_id, current_stock, qty_change, unit_id, description, created_by, created_at)
           VALUES($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [
            adj_id,
            item.product_id,
            item.current_stock,
            item.qty_change,
            item.unit_id,
            item.description || null,
            created_by || null,
          ],
        );
        await this._updateStockSummary(
          client,
          item.product_id,
          location_id,
          item.qty_change,
        );
      }
      await client.query("COMMIT");
      return adj_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getStockAdjustments(adj_id, adj_date, location_id) {
    const query = {
      text: `
        SELECT h.adj_id, TO_CHAR(h.adj_date, 'YYYY-MM-DD') AS adj_date,
          h.location_id, l.location_name, h.reason, h.created_by, h.created_at,
          json_agg(
            json_build_object(
              'product_id', d.product_id,
              'product_name', p.full_description,
              'category_name', c.category_name,
              'current_stock', d.current_stock,
              'qty_change', d.qty_change,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'description', d.description
            )
          ) AS details
        FROM adjustment_header h
        JOIN location l ON h.location_id = l.location_id
        LEFT JOIN adjustment_detail d ON h.adj_id = d.adj_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE ($1::text IS NULL OR h.adj_id ILIKE $1 || '%')
          AND ($2::date IS NULL OR h.adj_date = $2)
          AND ($3::text IS NULL OR h.location_id = $3)
        GROUP BY h.adj_id, TO_CHAR(h.adj_date, 'YYYY-MM-DD'),
          h.location_id, l.location_name, h.reason, h.created_by, h.created_at
        ORDER BY h.created_at ASC
      `,
      values: [adj_id || null, adj_date || null, location_id || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getStockAdjustmentById(adj_id) {
    const query = {
      text: `
        SELECT h.adj_id, TO_CHAR(h.adj_date, 'YYYY-MM-DD') AS adj_date,
          h.location_id, l.location_name, h.reason, h.created_by,
          json_agg(
            json_build_object(
              'product_id', d.product_id,
              'product_name', p.full_description,
              'category_name', c.category_name,
              'current_stock', d.current_stock,
              'qty_change', d.qty_change,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'description', d.description
            )
          ) AS details
        FROM adjustment_header h
        JOIN location l ON h.location_id = l.location_id
        LEFT JOIN adjustment_detail d ON h.adj_id = d.adj_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE h.adj_id = $1
        GROUP BY h.adj_id, TO_CHAR(h.adj_date, 'YYYY-MM-DD'),
          h.location_id, l.location_name, h.reason, h.created_by
      `,
      values: [adj_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
  /* 
  1. rollback stock_summary dari detail lama (agar stock_summary bersih seolah SA belum pernah ada)
  2. kemudian validasi (agar perhitungan current stock tidak menghitung baris lama)
  3. baru insert detail baru */
  async editStockAdjustmentById(
    adj_id,
    { adj_date, location_id, reason, created_by, details, changed_by },
  ) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const headerResult = await client.query(
        "SELECT location_id FROM adjustment_header WHERE adj_id = $1 FOR UPDATE",
        [adj_id],
      );
      if (!headerResult.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      const oldLocationId = headerResult.rows[0].location_id;

      // rollback stock_summary dari detail lama
      const oldDetails = await client.query(
        "SELECT product_id, qty_change FROM adjustment_detail WHERE adj_id = $1",
        [adj_id],
      );
      for (const old of oldDetails.rows) {
        await this._updateStockSummary(
          client,
          old.product_id,
          oldLocationId,
          -old.qty_change,
        );
      }

      await client.query(
        `UPDATE adjustment_header SET adj_date = $1, location_id = $2, reason = $3, updated_at = NOW(), changed_by = $4 WHERE adj_id = $5`,
        [adj_date, location_id, reason || null, changed_by || null, adj_id],
      );
      await client.query("DELETE FROM adjustment_detail WHERE adj_id = $1", [
        adj_id,
      ]);

      for (const item of details) {
        await this._validateNegativeStock(
          client,
          item.product_id,
          location_id,
          item.qty_change,
        );
        await client.query(
          `INSERT INTO adjustment_detail(adj_id, product_id, current_stock, qty_change, unit_id, description, created_by, created_at)
           VALUES($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [
            adj_id,
            item.product_id,
            item.current_stock,
            item.qty_change,
            item.unit_id,
            item.description || null,
            changed_by || null,
          ],
        );
        await this._updateStockSummary(
          client,
          item.product_id,
          location_id,
          item.qty_change,
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  // rollback stock_summary dari detail yang dihapus
  async deleteStockAdjustmentById(adj_id, deleted_by) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const headerResult = await client.query(
        "SELECT location_id FROM adjustment_header WHERE adj_id = $1 FOR UPDATE",
        [adj_id],
      );
      if (!headerResult.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      const { location_id } = headerResult.rows[0];

      // rollback stock_summary
      const oldDetails = await client.query(
        "SELECT product_id, qty_change FROM adjustment_detail WHERE adj_id = $1",
        [adj_id],
      );
      for (const old of oldDetails.rows) {
        await this._updateStockSummary(
          client,
          old.product_id,
          location_id,
          -old.qty_change,
        );
      }
      await client.query("DELETE FROM adjustment_detail WHERE adj_id = $1", [
        adj_id,
      ]);
      await client.query("DELETE FROM adjustment_header WHERE adj_id = $1", [
        adj_id,
      ]);
      // catat ke deletion_log untuk laporan Audit Trail
      await client.query(
        "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
        ["Stock Adjustment", adj_id, deleted_by || "unknown"],
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = StockAdjustmentsService;
