const { Pool } = require("pg");

class StockAdjustmentReportService {
  constructor() {
    this._pool = new Pool();
  }

  async getStockAdjustmentReport({ from, to, category_id, product_id }) {
    const query = {
      text: `
        SELECT
          TO_CHAR(h.adj_date, 'YYYY-MM-DD') AS adj_date, h.adj_id, l.location_name, c.category_name, d.product_id, p.full_description AS product_name, u.unit_name, d.current_stock, d.qty_change, h.reason, h.created_by, TO_CHAR(h.created_at, 'YYYY-MM-DD') AS created_at
        FROM adjustment_header h
        JOIN location l ON h.location_id = l.location_id
        JOIN adjustment_detail d ON h.adj_id = d.adj_id
        JOIN product p ON d.product_id = p.product_id
        JOIN category c ON p.category_id = c.category_id
        JOIN unit u ON d.unit_id = u.unit_id
        WHERE ($1::date IS NULL OR h.adj_date >= $1)
          AND ($2::date IS NULL OR h.adj_date <= $2)
          AND ($3::varchar IS NULL OR p.category_id = $3)
          AND ($4::varchar IS NULL OR d.product_id = $4)
        ORDER BY h.adj_date, h.adj_id
      `,
      values: [
        from || null,
        to || null,
        category_id || null,
        product_id || null,
      ],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
}

module.exports = StockAdjustmentReportService;
