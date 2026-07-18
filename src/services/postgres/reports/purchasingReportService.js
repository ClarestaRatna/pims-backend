const { Pool } = require("pg");

class PurchasingReportService {
  constructor() {
    this._pool = new Pool();
  }
  // laporan pembelian dari Invoice Verification
  async getPurchasingReport({
    from,
    to,
    category_id,
    product_id,
    supplier_id,
    location_id,
  }) {
    const query = {
      text: `
        SELECT
          ivh.posting_date, ivh.invoice_no, s.supplier_name, ivd.product_id, p.full_description AS product_name, u.unit_name, ivd.invoice_qty, ivd.invoice_price, ivd.invoice_amount AS total, poh.payment_type
        FROM invoice_verification_header ivh
        JOIN invoice_verification_detail ivd ON ivh.iv_id = ivd.iv_id
        JOIN supplier s ON ivh.supplier_id = s.supplier_id
        JOIN goods_receipt_detail grd ON ivd.gr_id = grd.gr_id AND ivd.product_id = grd.product_id
        JOIN goods_receipt_header grh ON ivd.gr_id = grh.gr_id
        JOIN purchase_order_header poh ON grd.po_id = poh.po_id
        JOIN product p ON ivd.product_id = p.product_id
        JOIN unit u ON ivd.unit_id = u.unit_id
        WHERE ($1::date IS NULL OR ivh.posting_date >= $1)
          AND ($2::date IS NULL OR ivh.posting_date <= $2)
          AND ($3::varchar IS NULL OR p.category_id = $3)
          AND ($4::varchar IS NULL OR ivd.product_id = $4)
          AND ($5::varchar IS NULL OR ivh.supplier_id = $5)
          AND ($6::varchar IS NULL OR grh.location_id = $6)
        ORDER BY ivh.posting_date, ivh.iv_id, ivd.iv_detail_id
      `,
      values: [
        from || null,
        to || null,
        category_id || null,
        product_id || null,
        supplier_id || null,
        location_id || null,
      ],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
  // laporan biaya pengiriman berdasarkan dokumen freight tercatat
  async getFreightReport({ from, to, supplier_id }) {
    const query = {
      text: `
        SELECT fh.freight_id, fh.date, fh.supplier_id, s.supplier_name, fd.description, fh.total
        FROM freight_header fh
        JOIN supplier s ON fh.supplier_id = s.supplier_id
        JOIN freight_detail fd ON fh.freight_id = fd.freight_id
        WHERE ($1::date IS NULL OR fh.date >= $1)
        AND ($2::date IS NULL OR fh.date <= $2)
        AND ($3::varchar IS NULL OR fh.supplier_id = $3)
        ORDER BY fh.date, fh.freight_id
      `,
      values: [from || null, to || null, supplier_id || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
}

module.exports = PurchasingReportService;
