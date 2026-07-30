const { Pool } = require("pg");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class PurchaseRequisitionsService {
  constructor() {
    this._pool = new Pool();
  }
  async addRequisition({ request_date, details, created_by }) {
    const date = new Date(request_date);
    const month = convertedMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const queryGetLastId = {
      text: "SELECT pr_id FROM purchase_requisition_header WHERE pr_id LIKE $1 ORDER BY pr_id DESC LIMIT 1",
      values: [`%/JNJ/PR/${month}/${year}`],
    };
    const resultDate = await this._pool.query(queryGetLastId);
    const lastID = resultDate.rows[0] ? resultDate.rows[0].pr_id : null;
    const pr_id = generateTransactionID(lastID, "PR", request_date);
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const queryHeader = {
        text: "INSERT INTO purchase_requisition_header(pr_id, request_date, status, created_by) VALUES($1, $2, $3,$4) RETURNING pr_id",
        values: [pr_id, request_date, "pending", created_by || null],
      };
      await client.query(queryHeader);

      const queryDetail = `INSERT INTO purchase_requisition_detail(pr_id, product_id, required_date, qty_requested, fulfilled_qty, unit_id, description, status, received_date, created_by, created_at) VALUES ($1, $2, $3, $4, 0, $5, $6, 'pending', NULL, $7, NOW())`;
      for (const item of details) {
        await client.query(queryDetail, [
          pr_id,
          item.product_id,
          item.required_date,
          item.qty_requested,
          item.unit_id,
          item.description,
          created_by || null,
        ]);
      }
      await client.query("COMMIT");
      return pr_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getRequisitions(pr_id, date, status) {
    const query = {
      text: `
        SELECT 
          h.pr_id, TO_CHAR(h.request_date, 'YYYY-MM-DD') AS request_date, h.status,
          json_agg(
            json_build_object(
              'category_name', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'required_date', d.required_date,
              'qty_requested', d.qty_requested,
              'fulfilled_qty', d.fulfilled_qty,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'description', d.description,
              'status', d.status,
              'received_date', d.received_date
            )
          ) as details
        FROM purchase_requisition_header h 
        LEFT JOIN purchase_requisition_detail d ON h.pr_id = d.pr_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE ($1::text IS NULL OR h.pr_id ILIKE $1 || '%')
        AND ($2::date IS NULL OR h.request_date = $2)
        AND ($3::text IS NULL OR h.status = $3::pr_status)
        GROUP BY h.pr_id
    `,
      values: [pr_id || null, date || null, status || null],
    };

    const result = await this._pool.query(query);
    return result.rows;
  }

  async getRequisitionById(pr_id) {
    const query = {
      text: `
        SELECT 
          h.pr_id, TO_CHAR(h.request_date, 'YYYY-MM-DD') AS request_date, h.status,
          json_agg(
            json_build_object(
              'category', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'required_date', d.required_date,
              'qty_requested', d.qty_requested,
              'fulfilled_qty', d.fulfilled_qty,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'description', d.description,
              'status', d.status,
              'received_date', d.received_date
            )
          ) as details
        FROM purchase_requisition_header h 
        LEFT JOIN purchase_requisition_detail d ON h.pr_id = d.pr_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE h.pr_id = $1
        GROUP BY h.pr_id
      `,
      values: [pr_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editRequisitionById(pr_id, { request_date, details, changed_by }) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");

      // PR yang sudah completed tidak boleh diedit
      const checkedHeaderStatus = {
        text: "SELECT status FROM purchase_requisition_header WHERE pr_id = $1 FOR UPDATE",
        values: [pr_id],
      };
      const resultCheckedHeader = await client.query(checkedHeaderStatus);
      if (!resultCheckedHeader.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      if (resultCheckedHeader.rows[0].status === "completed") {
        throw new InvariantError(
          "PR tidak dapat diedit karena sudah berstatus completed",
        );
      }

      const queryHeader = {
        text: "UPDATE purchase_requisition_header SET request_date = $1, status = 'pending', updated_at = NOW(), changed_by = $2 WHERE pr_id = $3",
        values: [request_date, changed_by || null, pr_id],
      };
      await client.query(queryHeader);

      // hanya boleh hapus line item yang belum diproses PO
      const queryDeleteDetail = {
        text: "DELETE FROM purchase_requisition_detail WHERE pr_id = $1 AND fulfilled_qty = 0",
        values: [pr_id],
      };
      await client.query(queryDeleteDetail);

      // masukkan detail baru
      const queryDetail = `INSERT INTO purchase_requisition_detail(pr_id, product_id, required_date, qty_requested, fulfilled_qty, unit_id, description, status, received_date, created_by, created_at) VALUES ($1, $2, $3, $4, 0, $5, $6, 'pending', NULL, $7, NOW())`;
      for (const item of details) {
        await client.query(queryDetail, [
          pr_id,
          item.product_id,
          item.required_date,
          item.qty_requested,
          item.unit_id,
          item.description,
          changed_by || null,
        ]);
      }
      await client.query("COMMIT");
      return pr_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // header PR menjadi completed saat semua line item sudah completed
  async updatePRStatusHeader(pr_id, client) {
    const checkedDetail = {
      text: `SELECT 1 FROM purchase_requisition_detail WHERE pr_id = $1 AND status != 'completed' LIMIT 1`,
      values: [pr_id],
    };
    const result = await client.query(checkedDetail);
    const newHeaderStatus = result.rowCount === 0 ? "completed" : "pending";
    const updateHeaderStatusQuery = {
      text: "UPDATE purchase_requisition_header SET status = $1 WHERE pr_id = $2",
      values: [newHeaderStatus, pr_id],
    };
    await client.query(updateHeaderStatusQuery);
    return newHeaderStatus;
  }

  async deleteRequisitionById(pr_i, deleted_by) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      // cek apakah ada barang yang sudah completed, sebagian diterima (fulfilled_qty > 0), atau sudah punya received date
      const checked = {
        text: "SELECT 1 FROM purchase_requisition_detail WHERE pr_id = $1 AND (status = 'completed' OR fulfilled_qty > 0 OR received_date IS NOT NULL)",
        values: [pr_id],
      };
      const checkedResult = await client.query(checked);
      if (checkedResult.rowCount > 0) {
        throw new InvariantError(
          "Purchase Requisition tidak dapat dihapus karena sudah ada item yang selesai atau diterima sebagian",
        );
      }
      // jika memungkinkan dihapus, baru lanjut
      // 1. hapus detail dulu
      const queryDetail = {
        text: "DELETE FROM purchase_requisition_detail WHERE pr_id = $1",
        values: [pr_id],
      };
      await client.query(queryDetail);
      // 2. hapus header
      const queryHeader = {
        text: "DELETE FROM purchase_requisition_header WHERE pr_id = $1",
        values: [pr_id],
      };
      const result = await client.query(queryHeader);
      if (result.rowCount === 0) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // catat ke deletion_log untuk laporan Audit Trail
      await client.query(
        "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
        ["Purchase Requisition", pr_id, deleted_by || "unknown"],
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

module.exports = PurchaseRequisitionsService;
