const { Pool } = require("pg");

class InventoryLedgerService {
  constructor() {
    this._pool = new Pool();
  }

  async getInventoryLedger({ from, to, category_id, product_id, location_id }) {
    const query = {
      text: `
        WITH all_movements AS (
          -- GR: Qty In (barang diterima dari supplier)
          SELECT
            TO_CHAR(grh.gr_date, 'YYYY-MM-DD') AS trans_date,
            grd.gr_id AS ref_id,
            grd.product_id,
            grd.qty AS qty_in,
            0::numeric AS qty_out,
            grh.created_at
          FROM goods_receipt_detail grd
          JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
          JOIN product p ON grd.product_id = p.product_id
          WHERE grh.location_id = $5
            AND ($3::varchar IS NULL OR p.category_id = $3)
            AND ($4::varchar IS NULL OR grd.product_id = $4)

          UNION ALL

          -- ST: Qty In (barang masuk ke lokasi tujuan)
          SELECT
            TO_CHAR(sth.transfer_date, 'YYYY-MM-DD') AS trans_date,
            std.st_id AS ref_id,
            std.product_id,
            std.qty AS qty_in,
            0::numeric AS qty_out,
            sth.created_at
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id
          JOIN product p ON std.product_id = p.product_id
          WHERE sth.to_loc_id = $5
            AND ($3::varchar IS NULL OR p.category_id = $3)
            AND ($4::varchar IS NULL OR std.product_id = $4)

          UNION ALL

          -- ST: Qty Out (barang keluar dari lokasi asal)
          SELECT
            TO_CHAR(sth.transfer_date, 'YYYY-MM-DD') AS trans_date,
            std.st_id AS ref_id,
            std.product_id,
            0::numeric AS qty_in,
            std.qty AS qty_out,
            sth.created_at
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id
          JOIN product p ON std.product_id = p.product_id
          WHERE sth.from_loc_id = $5
            AND ($3::varchar IS NULL OR p.category_id = $3)
            AND ($4::varchar IS NULL OR std.product_id = $4)

          UNION ALL

          -- SA positif: Qty In
          SELECT
            TO_CHAR(sah.adj_date, 'YYYY-MM-DD') AS trans_date,
            sad.adj_id AS ref_id,
            sad.product_id,
            sad.qty_change AS qty_in,
            0::numeric AS qty_out,
            sah.created_at
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          JOIN product p ON sad.product_id = p.product_id
          WHERE sah.location_id = $5
            AND sad.qty_change > 0
            AND ($3::varchar IS NULL OR p.category_id = $3)
            AND ($4::varchar IS NULL OR sad.product_id = $4)

          UNION ALL

          -- SA negatif: Qty Out
          SELECT
            TO_CHAR(sah.adj_date, 'YYYY-MM-DD') AS trans_date,
            sad.adj_id AS ref_id,
            sad.product_id,
            0::numeric AS qty_in,
            ABS(sad.qty_change) AS qty_out,
            sah.created_at
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          JOIN product p ON sad.product_id = p.product_id
          WHERE sah.location_id = $5
            AND sad.qty_change < 0
            AND ($3::varchar IS NULL OR p.category_id = $3)
            AND ($4::varchar IS NULL OR sad.product_id = $4)
        ),
        -- opening: hitung saldo sebelum periode
        opening AS (
          SELECT
            product_id,
            SUM(qty_in - qty_out) AS balance
          FROM all_movements
          WHERE $1::date IS NOT NULL AND trans_date < $1::text
          GROUP BY product_id
        ),
        period_rows AS (
          SELECT trans_date, ref_id, product_id, qty_in, qty_out, created_at
          FROM all_movements
          WHERE ($1::text IS NULL OR trans_date >= $1::text)
            AND ($2::text IS NULL OR trans_date <= $2::text)
        ),
        combined AS (
          SELECT
            NULL::varchar AS trans_date,
            NULL::varchar AS ref_id,
            product_id,
            0::numeric AS qty_in,
            0::numeric AS qty_out,
            balance AS init_balance,
            0 AS row_order,
            NULL::timestamptz AS created_at
          FROM opening

          UNION ALL

          SELECT
            trans_date,
            ref_id,
            product_id,
            qty_in,
            qty_out,
            0::numeric AS init_balance,
            1 AS row_order,
            created_at
          FROM period_rows
        )
        SELECT
          trans_date,
          ref_id,
          product_id,
          row_order,
          CASE WHEN row_order = 0 THEN NULL ELSE qty_in END AS qty_in,
          CASE WHEN row_order = 0 THEN NULL ELSE qty_out END AS qty_out,
          SUM(init_balance + qty_in - qty_out)
            OVER (
              PARTITION BY product_id
              ORDER BY row_order ASC, created_at ASC NULLS FIRST ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
            ) AS qty_balance
        FROM combined
        ORDER BY product_id, row_order ASC, created_at ASC NULLS FIRST
      `,
      values: [
        from || null,
        to || null,
        category_id || null,
        product_id || null,
        location_id,
      ],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
}

module.exports = InventoryLedgerService;
