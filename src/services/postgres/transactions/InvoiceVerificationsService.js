const { Pool } = require("pg");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const NotFoundError = require("../../../exceptions/NotFoundError");
const InvariantError = require("../../../exceptions/InvariantError");

class InvoiceVerificationsService {
  constructor() {
    this._pool = new Pool();
  }

  async addInvoiceVerification({
    invoice_no,
    posting_date,
    supplier_id,
    total_invoice,
    rounding_value,
    total_freight,
    description,
    include_tax,
    tax_value,
    discount,
    subtotal_invoice,
    freight_id,
    freight_note,
    details,
    created_by,
  }) {
    const date = new Date(posting_date);
    const month = convertedMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const queryGetLastId = {
      text: "SELECT iv_id FROM invoice_verification_header WHERE iv_id LIKE $1 ORDER BY iv_id DESC LIMIT 1",
      values: [`%/JNJ/IV/${month}/${year}`],
    };
    const resultDate = await this._pool.query(queryGetLastId);
    const lastID = resultDate.rows[0] ? resultDate.rows[0].iv_id : null;
    const iv_id = generateTransactionID(lastID, "IV", posting_date);

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");

      const queryHeader = {
        text: `INSERT INTO invoice_verification_header(
          iv_id, invoice_no, posting_date, supplier_id, total_invoice, rounding_value, total_freight,
          description, include_tax, tax_value, discount, subtotal_invoice, freight_note, created_by
        ) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        values: [
          iv_id,
          invoice_no,
          posting_date,
          supplier_id,
          total_invoice,
          rounding_value,
          total_freight,
          description || null,
          include_tax,
          tax_value,
          discount,
          subtotal_invoice,
          freight_note,
          created_by || null,
        ],
      };
      await client.query(queryHeader);

      if (freight_id) {
        const checkFreightMode = await client.query(
          "SELECT freight_id FROM freight_header WHERE freight_id = $1 AND iv_id IS NULL FOR UPDATE",
          [freight_id],
        );
        if (!checkFreightMode.rows.length) {
          throw new InvariantError(
            "Freight tidak ditemukan atau sudah dibuatkan Invoice Verification",
          );
        }
        // menambahkan iv_id ke freight, karena 1 freight hanya utk 1 IV.
        await client.query(
          "UPDATE freight_header SET iv_id = $1 WHERE freight_id = $2",
          [iv_id, freight_id],
        );
      } else {
        const queryDetail = {
          text: `INSERT INTO invoice_verification_detail(
          iv_detail_id, iv_id, gr_detail_id, gr_id, product_id, invoice_qty, qty, unit_id, invoice_price, price, invoice_amount, amount, created_by, created_at
        ) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())`,
        };
        for (let i = 0; i < details.length; i++) {
          const item = details[i];
          const iv_detail_id = `${iv_id}-${String(i + 1).padStart(2, "0")}`;
          await client.query(queryDetail, [
            iv_detail_id,
            iv_id,
            item.gr_detail_id,
            item.gr_id,
            item.product_id,
            item.invoice_qty,
            item.qty,
            item.unit_id,
            item.invoice_price,
            typeof item.price === "number" ? item.price : null,
            item.invoice_amount,
            typeof item.amount === "number" ? item.amount : null,
            created_by || null,
          ]);
        }
      }
      await client.query("COMMIT");
      return iv_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getInvoiceVerifications(iv_id, posting_date, supplier_id) {
    const query = {
      text: `
        SELECT h.iv_id, h.invoice_no, TO_CHAR(h.posting_date, 'YYYY-MM-DD') AS posting_date,
          h.supplier_id, s.supplier_name, h.total_invoice, h.rounding_value, h.total_freight, h.freight_note, h.description,
          h.include_tax, h.tax_value, h.discount, h.subtotal_invoice, h.created_at,
          json_agg(
            json_build_object(
              'gr_id', d.gr_id,
              'category_name', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'qty', d.qty,
              'invoice_qty', d.invoice_qty,
              'price', d.price,
              'invoice_price', d.invoice_price,
              'amount', d.amount,
              'invoice_amount', d.invoice_amount
            )
          ) AS details
        FROM invoice_verification_header h
        JOIN supplier s ON h.supplier_id = s.supplier_id
        LEFT JOIN invoice_verification_detail d ON h.iv_id = d.iv_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        LEFT JOIN freight_header fh ON fh.iv_id = h.iv_id
        LEFT JOIN freight_detail fd ON fd.freight_id = fh.freight_id
        LEFT JOIN supplier fs ON fh.supplier_id = fs.supplier_id
        WHERE ($1::text IS NULL OR h.iv_id ILIKE $1 || '%')
        AND ($2::date IS NULL OR h.posting_date = $2)
        AND ($3::text IS NULL OR h.supplier_id = $3)
        GROUP BY h.iv_id, h.invoice_no, h.posting_date, h.supplier_id, s.supplier_name, h.total_invoice, h.rounding_value, h.total_freight, h.description, h.freight_note, h.include_tax, h.tax_value, h.discount, h.subtotal_invoice, h.created_at, fh.freight_id, fh.supplier_id, fs.supplier_name, fd.description
        ORDER BY h.created_at ASC
      `,
      values: [iv_id || null, posting_date || null, supplier_id || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getInvoiceVerificationById(iv_id) {
    const query = {
      text: `
        SELECT h.iv_id, h.invoice_no, TO_CHAR(h.posting_date, 'YYYY-MM-DD') AS posting_date, h.supplier_id, s.supplier_name, h.total_invoice, h.rounding_value, h.total_freight, h.freight_note, h.description, h.include_tax, h.tax_value, h.discount, h.subtotal_invoice, h.created_at, fh.freight_id, fh.supplier_id as freight_supplier_id, fs.supplier_name as freight_supplier_name, fd.description as freight_description,
          json_agg(
            json_build_object(
              'gr_id', d.gr_id,
              'category_name', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'qty', d.qty,
              'invoice_qty', d.invoice_qty,
              'price', d.price,
              'invoice_price', d.invoice_price,
              'amount', d.amount,
              'invoice_amount', d.invoice_amount
            )
          ) AS details
        FROM invoice_verification_header h
        JOIN supplier s ON h.supplier_id = s.supplier_id
        LEFT JOIN invoice_verification_detail d ON h.iv_id = d.iv_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        LEFT JOIN freight_header fh ON fh.iv_id = h.iv_id
        LEFT JOIN freight_detail fd ON fd.freight_id = fh.freight_id
        LEFT JOIN supplier fs ON fh.supplier_id = fs.supplier_id
        WHERE h.iv_id = $1
        GROUP BY h.iv_id, h.invoice_no, h.posting_date, h.supplier_id, s.supplier_name, h.total_invoice, h.rounding_value, h.total_freight, h.description, h.freight_note, h.include_tax, h.tax_value, h.discount, h.subtotal_invoice, h.created_at, fh.freight_id, fh.supplier_id, fs.supplier_name, fd.description
      `,
      values: [iv_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async deleteInvoiceVerificationById(iv_id, deleted_by) {
    const query = {
      text: "DELETE FROM invoice_verification_header WHERE iv_id = $1",
      values: [iv_id],
    };
    const result = await this._pool.query(query);
    if (result.rowCount === 0) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    // catat ke deletion_log untuk laporan Audit Trail
    await client.query(
      "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
      ["Invoice Verification", iv_id, deleted_by || "unknown"],
    );
  }

  // item GR terpilih belum direferensikan IV,
  // lengkap dengan tipe lokasi (INT/JNJ) dan harga PO (kalau ada), untuk referensi buat IV mode GR
  async getGRItemsForIV(gr_id) {
    const query = {
      text: `
        SELECT
          d.gr_detail_id, d.product_id, c.category_name, p.full_description AS product_name,
          d.qty, d.ball_qty, d.qty_per_ball, p.unit_id, bu.unit_name,
          d.received_weight, h.location_id, l.location_name,
          pod.price / COALESCE(uc.volume, 1) AS price
        FROM goods_receipt_detail d
        JOIN goods_receipt_header h ON d.gr_id = h.gr_id
        JOIN product p ON d.product_id = p.product_id
        JOIN category c ON p.category_id = c.category_id
        JOIN unit bu ON p.unit_id = bu.unit_id
        JOIN location l ON h.location_id = l.location_id
        LEFT JOIN purchase_order_detail pod
          ON pod.po_detail_id = d.po_detail_id
        LEFT JOIN unit_conversion uc
          ON uc.product_id = pod.product_id AND uc.unit_id = pod.unit_id
        WHERE d.gr_id = $1
        AND NOT EXISTS (
          SELECT 1 FROM invoice_verification_detail iv
          WHERE iv.gr_detail_id = d.gr_detail_id
        )
        ORDER BY d.product_id
      `,
      values: [gr_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
}

module.exports = InvoiceVerificationsService;
