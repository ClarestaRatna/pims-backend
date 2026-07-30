const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class ProductsService {
  constructor(infoRecordsService) {
    this._pool = new Pool();
    this._infoRecordsService = infoRecordsService;
  }

  async addProducts({
    product_id,
    first_description,
    height,
    width,
    weight,
    brand_id,
    category_id,
    unit_id,
    weight_per_base_unit,
    full_description,
    min_stock,
    created_by,
  }) {
    const queryGetLastId = {
      text: `SELECT product_id FROM product ORDER BY product_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0]
      ? resultLastID.rows[0].product_id
      : null;
    const id = generateID(lastID, "PRD");

    const query = {
      text: "INSERT INTO product (product_id,first_description, height, width, weight, brand_id, category_id, unit_id, weight_per_base_unit, full_description, min_stock, status,created_by) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,$13) RETURNING product_id",
      values: [
        id,
        first_description,
        height,
        width,
        weight,
        brand_id,
        category_id,
        unit_id,
        weight_per_base_unit,
        full_description,
        min_stock,
        true,
        created_by || null,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].product_id) {
      throw new InvariantError("Produk gagal ditambahkan");
    }
    return result.rows[0].product_id;
  }

  async getProducts(q, active_only) {
    const query = {
      text: `
       SELECT 
        p.product_id,
        p.first_description,
        p.full_description,
        p.height,
        p.width,
        p.weight,
        p.brand_id,
        b.brand_name,
        p.category_id,
        c.category_name,
        p.unit_id,
        u.unit_name,
        p.weight_per_base_unit,
        p.min_stock,
        p.status
      FROM product p
      LEFT JOIN brand b ON p.brand_id = b.brand_id
      LEFT JOIN category c ON p.category_id = c.category_id
      LEFT JOIN unit u ON p.unit_id = u.unit_id
      WHERE (($1::text IS NULL OR p.product_id ILIKE '%' || $1 || '%')
      OR ($1::text IS NULL OR p.full_description ILIKE '%' || $1 || '%'))
      AND ($2::boolean IS NULL OR p.status = $2)
      ORDER BY p.product_id ASC
      `,
      values: [q || null, active_only ?? null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getProductById(product_id) {
    const query = {
      text: "SELECT * FROM product WHERE product_id = $1",
      values: [product_id],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  // mengatur status product
  async checkProductInActiveTransactions(product_id) {
    const query = {
      text: `
      SELECT DISTINCT 'PR' as source FROM purchase_requisition_detail prd
      JOIN purchase_requisition_header prh ON prd.pr_id = prh.pr_id
      WHERE prd.product_id = $1 AND prh.status != 'completed'
      UNION ALL
      SELECT DISTINCT 'PO' as source FROM purchase_order_detail pod
      JOIN purchase_order_header poh ON pod.po_id = poh.po_id
      WHERE pod.product_id = $1 AND poh.status IN ('open', 'partially received')
      UNION ALL
      SELECT DISTINCT 'GR' as source FROM goods_receipt_detail grd
      JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
      JOIN purchase_order_header poh ON grd.po_id = poh.po_id
      WHERE grd.product_id = $1 AND poh.status IN ('open', 'partially received')
      UNION ALL
      SELECT DISTINCT 'IV' as source FROM goods_receipt_detail grd
      JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
      WHERE grd.product_id = $1
      AND NOT EXISTS (
        SELECT 1 FROM invoice_verification_detail iv WHERE iv.gr_detail_id = grd.gr_detail_id
      )
      UNION ALL
      SELECT DISTINCT 'SO' as source FROM sales_order_detail sod
      JOIN sales_order_header soh ON sod.so_id = soh.so_id
      WHERE sod.product_id = $1 AND soh.status IN ('pending', 'partially ship')
      UNION ALL
      SELECT DISTINCT 'Stock' as source FROM (
        SELECT
          COALESCE(SUM(
            CASE WHEN src = 'gr_in' THEN qty
                 WHEN src = 'st_in' THEN qty
                 WHEN src = 'st_out' THEN -qty
                 WHEN src = 'sa_in' THEN qty
                 WHEN src = 'sa_out' THEN -qty
                 ELSE 0 END
          ), 0) AS total_stock
        FROM (
          SELECT 'gr_in' AS src, grd.qty
          FROM goods_receipt_detail grd
          WHERE grd.product_id = $1

          UNION ALL

          SELECT 'st_in' AS src, std.qty
          FROM stock_transfer_detail std
          WHERE std.product_id = $1

          UNION ALL

          SELECT 'st_out' AS src, std.qty
          FROM stock_transfer_detail std
          WHERE std.product_id = $1

          UNION ALL

          SELECT 'sa_in' AS src, sad.qty_change AS qty
          FROM adjustment_detail sad
          WHERE sad.product_id = $1 AND sad.qty_change > 0

          UNION ALL

          SELECT 'sa_out' AS src, ABS(sad.qty_change) AS qty
          FROM adjustment_detail sad
          WHERE sad.product_id = $1 AND sad.qty_change < 0
        ) movements
      ) stock_calc
      WHERE stock_calc.total_stock > 0
    `,
      values: [product_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  // blokir jika ada transaksi aktif
  // jika update berhasil, MIF terkait ikut dinonaktifkan/aktifkan (cascading)
  async updateProductStatus(product_id) {
    const currentStatus = await this._pool.query(
      "SELECT status FROM product WHERE product_id = $1",
      [product_id],
    );
    if (!currentStatus.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    const isCurrentlyActive = currentStatus.rows[0].status;

    if (isCurrentlyActive) {
      const isActive = await this.checkProductInActiveTransactions(product_id);
      if (isActive.length > 0) {
        const message = isActive.map((u) => u.source).join(", ");
        throw new InvariantError(
          `Product masih digunakan di transaksi ${message} yang belum selesai sehingga tidak bisa dinonaktifkan`,
        );
      }
    }

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        "UPDATE product SET status = NOT status WHERE product_id = $1 RETURNING status",
        [product_id],
      );
      if (!result.rowCount) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // cascading: status MIF menyesuaikan (non/aktif) status produk
      const newStatus = result.rows[0].status;
      await this._infoRecordsService.updateStatusByParent(
        client,
        "product",
        product_id,
        newStatus,
      );
      await client.query("COMMIT");
      return newStatus;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async editProductById(
    product_id,
    {
      first_description,
      height,
      width,
      weight,
      brand_id,
      category_id,
      unit_id,
      weight_per_base_unit,
      full_description,
      min_stock,
      changed_by,
    },
  ) {
    const query = {
      text: "UPDATE product SET first_description = $1, height = $2, width = $3, weight = $4, brand_id = $5, category_id = $6, unit_id = $7, weight_per_base_unit = $8, full_description = $9, min_stock = $10, updated_at = NOW(), changed_by = $11 WHERE product_id = $12 RETURNING product_id",
      values: [
        first_description,
        height,
        width,
        weight,
        brand_id,
        category_id,
        unit_id,
        weight_per_base_unit,
        full_description,
        min_stock,
        changed_by || null,
        product_id,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = ProductsService;
