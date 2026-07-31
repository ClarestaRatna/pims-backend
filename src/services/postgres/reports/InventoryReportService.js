const { Pool } = require("pg");

class InventoryReportService {
  constructor() {
    this._pool = new Pool();
  }
  // cek lokasi untuk menentukan tampilan laporan berdasarkan lokasi
  async _getLocationType(location_id) {
    const result = await this._pool.query(
      "SELECT location_name FROM location WHERE location_id = $1",
      [location_id],
    );
    if (!result.rows.length) {
      return null;
    }
    return result.rows[0].location_name.includes("INT") ? "INT" : "JNJ";
  }

  /**
   * Mode JNJ
   * Di baris dibedakan berdasarkan per produk, qty per base unit
   * Stok dihitung berdasarkan GR + ST masuk + Adjustment positif - ST keluar - Adjustment (sama seperti Stock Balance)
   */
  async _getJNJStock(location_id, category_id, product_id) {
    const query = {
      text: `
        WITH movements AS (
          SELECT grh.location_id, grd.product_id, grd.qty AS qty_in, 0::numeric AS qty_out
          FROM goods_receipt_detail grd
          JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id

          UNION ALL

          SELECT sth.to_loc_id AS location_id, std.product_id, std.qty AS qty_in, 0::numeric AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id

          UNION ALL

          SELECT sth.from_loc_id AS location_id, std.product_id, 0::numeric AS qty_in, std.qty AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id

          UNION ALL

          SELECT sah.location_id, sad.product_id, sad.qty_change AS qty_in, 0::numeric AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sad.qty_change > 0

          UNION ALL

          SELECT sah.location_id, sad.product_id, 0::numeric AS qty_in, ABS(sad.qty_change) AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sad.qty_change < 0
        )
        SELECT
          p.product_id, p.full_description AS product_name,
          c.category_name, COALESCE(SUM(m.qty_in - m.qty_out), 0) AS qty, p.unit_id, u.unit_name
        FROM product p
        JOIN category c ON p.category_id = c.category_id
        JOIN unit u ON p.unit_id = u.unit_id
        LEFT JOIN movements m ON m.product_id = p.product_id AND m.location_id = $1
        WHERE p.status = true
        AND ($2::text IS NULL OR p.category_id = $2)
        AND ($3::text IS NULL OR p.product_id = $3)
        GROUP BY p.product_id, p.full_description, c.category_name, p.unit_id, u.unit_name
        HAVING COALESCE(SUM(m.qty_in - m.qty_out), 0) > 0
        ORDER BY p.product_id
      `,
      values: [location_id, category_id || null, product_id || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  /**
   * Mode INT
   * Tiap baris dibedakan berdasarkan per produk, qty per base unit, unit kemasan
   * Stok dihitung berdasarkan sisa batch GR (qty GR dikurangi qty DO)
   */
  async _getINTStock(location_id, category_id, product_id) {
    const query = {
      text: `
        WITH remaining_batch AS (
        SELECT d.product_id, d.qty_per_ball, d.unit_id,
          (d.qty - COALESCE(used.used_qty, 0)) AS remaining_base_qty,
          COALESCE(uc.volume, 1) AS conversion_factor
        FROM goods_receipt_detail d
        JOIN goods_receipt_header h ON d.gr_id = h.gr_id
        LEFT JOIN unit_conversion uc
          ON uc.product_id = d.product_id AND uc.unit_id = d.unit_id
        LEFT JOIN (
          SELECT gr_detail_id, SUM(total) AS used_qty
          FROM delivery_order_detail
          WHERE gr_detail_id IS NOT NULL
          GROUP BY gr_detail_id
        ) used ON used.gr_detail_id = d.gr_detail_id
        WHERE h.location_id = $1
        AND d.qty_per_ball > 0
        AND (d.qty - COALESCE(used.used_qty, 0)) > 0
      )
      SELECT
        br.product_id, p.full_description AS product_name, c.category_name, br.qty_per_ball, br.unit_id, u.unit_name,
        SUM(br.remaining_base_qty) / (br.qty_per_ball * br.conversion_factor) AS qty_ball,
        SUM(br.remaining_base_qty) AS total_base_qty
      FROM remaining_batch br
      JOIN product p ON br.product_id = p.product_id
      JOIN category c ON p.category_id = c.category_id
      JOIN unit u ON br.unit_id = u.unit_id
      WHERE p.status = true
      AND ($2::text IS NULL OR p.category_id = $2)
      AND ($3::text IS NULL OR br.product_id = $3)
      GROUP BY br.product_id, p.full_description, c.category_name, br.qty_per_ball, br.unit_id, u.unit_name, br.conversion_factor
      ORDER BY br.product_id, br.qty_per_ball
      `,
      values: [location_id, category_id || null, product_id || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getInventoryReport({ location_id, category_id, product_id, based_on }) {
    const locationType = await this._getLocationType(location_id);
    if (!locationType) {
      return { locationType: null, rows: [] };
    }

    // dapatkan data stok berdasarkan lokasi untuk baris kolom
    const rows =
      locationType === "INT"
        ? await this._getINTStock(location_id, category_id, product_id)
        : await this._getJNJStock(location_id, category_id, product_id);

    if (based_on !== "stock_value") {
      return { locationType, rows };
    }

    // tambahkan kolom Value (nilai persediaan) per baris, dihitung dari harga terakhir produk
    const rowsWithValue = await Promise.all(
      rows.map(async (row) => {
        const price = await this._getLastPricePerBaseUnit(row.product_id);
        const baseQty =
          locationType === "INT"
            ? parseFloat(row.total_base_qty)
            : parseFloat(row.qty);
        return {
          ...row,
          price_per_base_unit: price,
          total: baseQty * price,
        };
      }),
    );
    return { locationType, rows: rowsWithValue };
  }

  async _getLastPricePerBaseUnit(product_id) {
    // 1. coba dari Invoice Verification dulu (harga paling akurat/final, per produk, tidak peduli GR/batch mana asalnya - kalau ada histori IV manapun untuk produk ini, itu yang dipakai)
    const ivResult = await this._pool.query(
      `
      SELECT ivd.invoice_price
      FROM invoice_verification_detail ivd
      JOIN invoice_verification_header ivh ON ivd.iv_id = ivh.iv_id
      WHERE ivd.product_id = $1
      ORDER BY ivh.posting_date DESC, ivd.iv_detail_id DESC
      LIMIT 1
    `,
      [product_id],
    );
    if (ivResult.rows.length) {
      return parseFloat(ivResult.rows[0].invoice_price);
    }

    // 2. kalau belum pernah ada IV, cari PO PALING BARU yang harganya terisi (otomatis melompati PO yang harganya kosong/0, mundur ke PO lama yang berharga)
    const poResult = await this._pool.query(
      `
      SELECT pod.price / COALESCE(uc.volume, 1) AS price_per_base_unit
      FROM purchase_order_detail pod
      JOIN purchase_order_header poh ON pod.po_id = poh.po_id
      LEFT JOIN unit_conversion uc
        ON uc.product_id = pod.product_id AND uc.unit_id = pod.unit_id
      WHERE pod.product_id = $1
      AND pod.price IS NOT NULL AND pod.price > 0
      ORDER BY poh.po_date DESC, pod.po_detail_id DESC
      LIMIT 1
    `,
      [product_id],
    );
    if (poResult.rows.length) {
      return parseFloat(poResult.rows[0].price_per_base_unit);
    }

    // 3. tidak ada IV maupun PO berharga sama sekali untuk produk ini
    return 0;
  }
}

module.exports = InventoryReportService;
