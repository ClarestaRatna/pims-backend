const { Pool } = require("pg");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class SalesOrderService {
  constructor() {
    this._pool = new Pool();
  }
  // konversi order_qty dari unit yang dipakai user ke base unit, agar perhitungan qty konsisten dalam satuan terkecil
  async _calculateBaseUnitQty(client, product_id, unit_id, order_qty) {
    const result = await client.query(
      "SELECT unit_id FROM product WHERE product_id = $1",
      [product_id],
    );
    if (!result.rows.length) {
      throw new NotFoundError("Produk tidak ditemukan");
    }

    let volume;
    if (unit_id === result.rows[0].unit_id) {
      volume = 1;
    } else {
      const conversionResult = await client.query(
        "SELECT volume FROM unit_conversion WHERE product_id = $1 AND unit_id = $2",
        [product_id, unit_id],
      );
      if (!conversionResult.rows.length) {
        throw new InvariantError("Konversi unit tidak ditemukan");
      }
      volume = conversionResult.rows[0].volume;
    }
    return parseFloat(order_qty) * parseFloat(volume);
  }

  async addSalesOrder({ cust_id, so_date, description, details, created_by }) {
    // cek duplikat produk dalam satu SO
    const productIds = details.map((item) => item.product_id);
    if (productIds.length !== new Set(productIds).size) {
      throw new InvariantError("Tidak boleh ada produk duplikat dalam satu SO");
    }

    const date = new Date(so_date);
    const month = convertedMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const queryGetLastId = {
      text: "SELECT so_id FROM sales_order_header WHERE so_id LIKE $1 ORDER BY so_id DESC LIMIT 1",
      values: [`%/JNJ/SO/${month}/${year}`],
    };
    const resultLastId = await this._pool.query(queryGetLastId);
    const lastID = resultLastId.rows[0] ? resultLastId.rows[0].so_id : null;
    const so_id = generateTransactionID(lastID, "SO", so_date);

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const queryHeader = {
        text: "INSERT INTO sales_order_header(so_id, cust_id, so_date, status, description, created_by) VALUES($1, $2, $3, $4, $5, $6) RETURNING so_id",
        values: [
          so_id,
          cust_id,
          so_date,
          "pending",
          description || null,
          created_by || null,
        ],
      };
      await client.query(queryHeader);

      const queryDetail = `INSERT INTO sales_order_detail(so_id, product_id, order_qty, unit_id, base_unit_qty, outstanding_qty, created_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`;
      for (const item of details) {
        const base_unit_qty = await this._calculateBaseUnitQty(
          client,
          item.product_id,
          item.unit_id,
          item.order_qty,
        );
        await client.query(queryDetail, [
          so_id,
          item.product_id,
          item.order_qty,
          item.unit_id,
          base_unit_qty,
          base_unit_qty, // outstanding_qty = base_unit_qty
          created_by || null,
        ]);
      }
      await client.query("COMMIT");
      return so_id;
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("Error addSalesOrder:", error.message);
      throw error;
    } finally {
      client.release();
    }
  }

  async getSalesOrders(so_id, date, cust, status) {
    const query = {
      text: `
        SELECT
        h.so_id, h.cust_id, cu.cust_name, TO_CHAR(h.so_date, 'YYYY-MM-DD') AS so_date, h.status, h.description,
        json_agg(
          json_build_object(
            'category_name', c.category_name,
            'product_id', d.product_id,
            'product_name', p.full_description,
            'order_qty', d.order_qty,
            'unit_id', d.unit_id,
            'unit_name', u.unit_name,
            'base_unit_qty', d.base_unit_qty,
            'outstanding_qty', d.outstanding_qty
          )
        ) as details
        FROM sales_order_header h
        LEFT JOIN customer cu ON h.cust_id = cu.cust_id
        LEFT JOIN sales_order_detail d ON h.so_id = d.so_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE ($1::text IS NULL OR h.so_id ILIKE $1 || '%')
        AND ($2::date IS NULL OR h.so_date = $2)
        AND ($3::text IS NULL OR cu.cust_name ILIKE '%' || $3 || '%')
        AND ($4::text IS NULL OR h.status = $4::so_status)
        GROUP BY h.so_id, cu.cust_name
        ORDER BY h.so_id
      `,
      values: [so_id || null, date || null, cust || null, status || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getSalesOrderById(so_id) {
    const query = {
      text: `
      SELECT 
          h.so_id, h.cust_id, cu.cust_name, TO_CHAR(h.so_date, 'YYYY-MM-DD') AS so_date, h.status, h.description,
          json_agg(
            json_build_object(
              'category', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'order_qty', d.order_qty,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'base_unit_qty', d.base_unit_qty,
              'outstanding_qty', d.outstanding_qty
            )
          ) as details
        FROM sales_order_header h
        LEFT JOIN customer cu ON h.cust_id = cu.cust_id
        LEFT JOIN sales_order_detail d ON h.so_id = d.so_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE h.so_id = $1
        GROUP BY h.so_id, cu.cust_name
      `,
      values: [so_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editSalesOrderById(
    so_id,
    { cust_id, so_date, description, details, changed_by },
  ) {
    // cek duplikat produk
    const productIds = details.map((item) => item.product_id);
    if (productIds.length !== new Set(productIds).size) {
      throw new InvariantError("Tidak boleh ada produk duplikat dalam satu SO");
    }

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      // SO yang sudah closed (outstanding_qty = 0) tidak boleh diedit
      const checkedHeader = {
        text: "SELECT status FROM sales_order_header WHERE so_id = $1 FOR UPDATE",
        values: [so_id],
      };
      const resultHeader = await client.query(checkedHeader);
      if (!resultHeader.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      if (resultHeader.rows[0].status === "closed") {
        throw new InvariantError(
          "SO tidak dapat diedit karena sudah berstatus closed",
        );
      }

      const queryHeader = {
        text: "UPDATE sales_order_header SET cust_id = $1, so_date = $2, description = $3, updated_at = NOW(), changed_by = $4 WHERE so_id = $5",
        values: [
          cust_id,
          so_date,
          description || null,
          changed_by || null,
          so_id,
        ],
      };
      await client.query(queryHeader);

      // ambil produk yang sudah ada pengiriman (terkunci, tidak boleh dihapus/diinsert ulang)
      const lockedResult = await client.query(
        "SELECT product_id FROM sales_order_detail WHERE so_id = $1 AND outstanding_qty < base_unit_qty",
        [so_id],
      );
      const lockedIds = lockedResult.rows.map((r) => r.product_id);

      // hanya boleh hapus detail yang belum ada pengiriman
      const queryDelete = {
        text: "DELETE FROM sales_order_detail WHERE so_id = $1 AND outstanding_qty = base_unit_qty",
        values: [so_id],
      };
      await client.query(queryDelete);

      const queryDetail = `INSERT INTO sales_order_detail(so_id, product_id, order_qty, unit_id, base_unit_qty, outstanding_qty, created_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`;
      for (const item of details) {
        if (lockedIds.includes(item.product_id)) {
          continue; // skip product yang sudah terkunci
        }
        const base_unit_qty = await this._calculateBaseUnitQty(
          client,
          item.product_id,
          item.unit_id,
          item.order_qty,
        );
        await client.query(queryDetail, [
          so_id,
          item.product_id,
          item.order_qty,
          item.unit_id,
          base_unit_qty,
          base_unit_qty,
          changed_by || null,
        ]);
      }
      await client.query("COMMIT");
      return so_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  // tidak bisa hapus SO yang sudah ada dikirim (outstanding_qty < base_unit_qty)
  async deleteSalesOrderById(so_id, deleted_by) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const checked = {
        text: "SELECT 1 FROM sales_order_detail WHERE so_id = $1 AND outstanding_qty < base_unit_qty",
        values: [so_id],
      };
      const checkedResult = await client.query(checked);
      if (checkedResult.rowCount > 0) {
        throw new InvariantError(
          "Sales Order tidak dapat dihapus karena sudah ada pengiriman",
        );
      }
      await client.query("DELETE FROM sales_order_detail WHERE so_id = $1", [
        so_id,
      ]);
      const result = await client.query(
        "DELETE FROM sales_order_header WHERE so_id = $1",
        [so_id],
      );
      if (result.rowCount === 0) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // catat ke deletion_log untuk laporan Audit Trail
      await client.query(
        "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
        ["Sales Order", so_id, deleted_by || "unknown"],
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

module.exports = SalesOrderService;
