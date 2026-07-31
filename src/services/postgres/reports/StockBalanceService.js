const { Pool } = require("pg");

class StockBalanceService {
  constructor() {
    this._pool = new Pool();
  }

  async getStockBalance() {
    const query = {
      text: `
        WITH movements AS (
          -- GR: Qty In
          SELECT grh.location_id, grd.product_id, grd.qty AS qty_in, 0::numeric AS qty_out
          FROM goods_receipt_detail grd
          JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id

          UNION ALL

          -- ST: Qty In (ke lokasi tujuan)
          SELECT sth.to_loc_id AS location_id, std.product_id, std.qty AS qty_in, 0::numeric AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id

          UNION ALL

          -- ST: Qty Out (dari lokasi asal)
          SELECT sth.from_loc_id AS location_id, std.product_id, 0::numeric AS qty_in, std.qty AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id

          UNION ALL

          -- SA positif: Qty In
          SELECT sah.location_id, sad.product_id, sad.qty_change AS qty_in, 0::numeric AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sad.qty_change > 0

          UNION ALL

          -- SA negatif: Qty Out
          SELECT sah.location_id, sad.product_id, 0::numeric AS qty_in, ABS(sad.qty_change) AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sad.qty_change < 0
        ),
        stock_per_location AS (
          SELECT product_id, location_id, SUM(qty_in - qty_out) AS on_hand_stock
          FROM movements
          GROUP BY product_id, location_id
        )
        SELECT
          p.product_id,
          p.full_description AS product_name,
          c.category_name AS category,
          COALESCE(spl_jnj.on_hand_stock, 0) AS jnj,
          COALESCE(spl_int.on_hand_stock, 0) AS int,
          COALESCE(po.on_po, 0) AS on_po,
          COALESCE(so.on_so, 0) AS on_so,
          COALESCE(spl_jnj.on_hand_stock, 0) + COALESCE(spl_int.on_hand_stock, 0) AS total,
          u.unit_name AS base_unit
        FROM product p
        JOIN category c ON p.category_id = c.category_id
        JOIN unit u ON p.unit_id = u.unit_id
        LEFT JOIN stock_per_location spl_jnj ON p.product_id = spl_jnj.product_id AND spl_jnj.location_id = 'LOC-001'
        LEFT JOIN stock_per_location spl_int ON p.product_id = spl_int.product_id AND spl_int.location_id = 'LOC-002'
        LEFT JOIN (
          SELECT product_id, SUM(base_unit_qty - received_qty) AS on_po
          FROM purchase_order_detail d
          JOIN purchase_order_header h ON d.po_id = h.po_id
          WHERE h.status IN ('open', 'partially received')
          GROUP BY product_id
        ) po ON p.product_id = po.product_id
        LEFT JOIN (
          SELECT product_id, SUM(outstanding_qty) AS on_so
          FROM sales_order_detail d
          JOIN sales_order_header h ON d.so_id = h.so_id
          WHERE h.status IN ('pending', 'partially ship')
          GROUP BY product_id
        ) so ON p.product_id = so.product_id
        WHERE p.status = true
        ORDER BY p.product_id
      `,
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  // amnil daftar batch GR di INT yang masih tersisa (belum sepenuhnya ditarik DO), untuk referensi pilih batch di SO
  // currentDOId: khusus mode edit, agar qty yang sudah terpakai di DO itu sendiri dianggap balik jadi available.
  async getAvailableBatches(product_id, currentDOId = null) {
    const query = {
      text: `
      SELECT
        d.gr_detail_id, d.gr_id, d.product_id, d.ball_qty, d.qty_per_ball,
        d.unit_id, u.unit_name, d.qty AS total_base_qty,
        COALESCE(used.used_qty, 0) AS used_qty,
        (d.qty - COALESCE(used.used_qty, 0)) AS remaining_qty,
        CASE WHEN d.ball_qty > 0
          THEN (d.qty - COALESCE(used.used_qty, 0)) * d.ball_qty / d.qty
          ELSE 0
        END AS remaining_ball
      FROM goods_receipt_detail d
      JOIN goods_receipt_header h ON d.gr_id = h.gr_id
      JOIN unit u ON d.unit_id = u.unit_id
      LEFT JOIN (
        SELECT gr_detail_id, SUM(total) AS used_qty
        FROM delivery_order_detail
        WHERE gr_detail_id IS NOT NULL
        AND ($2::text IS NULL OR do_id != $2)
        GROUP BY gr_detail_id
      ) used ON used.gr_detail_id = d.gr_detail_id
      WHERE d.product_id = $1
      AND h.location_id = 'LOC-002'
      AND (d.qty - COALESCE(used.used_qty, 0)) > 0
      ORDER BY h.created_at ASC
    `,
      values: [product_id, currentDOId],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
}

module.exports = StockBalanceService;
