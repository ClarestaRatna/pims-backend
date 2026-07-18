const { Pool } = require("pg");

const roleMap = {
  1: "admin",
  2: "purchasing",
  3: "inventory",
  4: "toko",
};

class NotificationsService {
  constructor() {
    this._pool = new Pool();
  }

  // PR berstatus pending dan butuh dibuatkan PO (untuk staf Purchasing)
  async _getWaitingPO() {
    const query = {
      text: `
        SELECT pr_id FROM purchase_requisition_header
        WHERE status = 'pending'
        ORDER BY request_date ASC
      `,
    };
    const result = await this._pool.query(query);
    return result.rows.map((row) => ({
      type: "PR_WAITING_PO",
      message: `Purchase Requisition ${row.pr_id} menunggu dibuatkan Purchase Order`,
      link: "/transactions/purchase-order/add",
      reference_id: row.pr_id,
    }));
  }

  // PO menunggu penerimaan barang alias GR (untuk Staf Inventory)
  async _getWaitingGR() {
    const query = {
      text: `
        SELECT po_id FROM purchase_order_header
        WHERE status IN ('open', 'partially received')
        ORDER BY po_date ASC
      `,
    };
    const result = await this._pool.query(query);
    return result.rows.map((row) => ({
      type: "PO_WAITING_GR",
      message: `Purchase Order ${row.po_id} menunggu diterima (Goods Receipt)`,
      link: "/transactions/goods-receipt/add",
      reference_id: row.po_id,
    }));
  }

  // GR menunggu ditagih (Invoice Verification) (untuk Staf Purchasing)
  async _getWaitingIV() {
    const query = {
      text: `
      SELECT DISTINCT h.gr_id FROM goods_receipt_header h
      JOIN goods_receipt_detail d ON h.gr_id = d.gr_id
      WHERE NOT EXISTS(
        SELECT 1 FROM invoice_verification_detail iv
        WHERE iv.gr_id = d.gr_id AND iv.product_id = d.product_id
      )
      ORDER BY h.gr_id
    `,
    };
    const result = await this._pool.query(query);
    return result.rows.map((row) => ({
      type: "GR_WAITING_IV",
      message: `Goods Receipt ${row.gr_id} menunggu Invoice Verification`,
      link: "/transactions/invoice-verification/add",
      reference_id: row.gr_id,
    }));
  }

  // cek stok INT untuk keperluan pemenuhan SO outstanding (untuk Staf Inventory)
  async _getSOFollowUp() {
    const query = {
      text: `
        WITH movements AS (
          SELECT grd.product_id, grd.qty AS qty_in, 0::numeric AS qty_out
          FROM goods_receipt_detail grd
          JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
          WHERE grh.location_id = 'LOC-002'

          UNION ALL

          SELECT std.product_id, std.qty AS qty_in, 0::numeric AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id
          WHERE sth.to_loc_id = 'LOC-002'

          UNION ALL

          SELECT std.product_id, 0::numeric AS qty_in, std.qty AS qty_out
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id
          WHERE sth.from_loc_id = 'LOC-002'

          UNION ALL

          SELECT sad.product_id, sad.qty_change AS qty_in, 0::numeric AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sah.location_id = 'LOC-002' AND sad.qty_change > 0

          UNION ALL

          SELECT sad.product_id, 0::numeric AS qty_in, ABS(sad.qty_change) AS qty_out
          FROM adjustment_detail sad
          JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
          WHERE sah.location_id = 'LOC-002' AND sad.qty_change < 0
        ),
        int_stock_totals AS (
          SELECT product_id, SUM(qty_in - qty_out) AS int_stock
          FROM movements
          GROUP BY product_id
        )
        SELECT sod.so_id, sod.product_id, sod.outstanding_qty,
          COALESCE(st.int_stock, 0) AS int_stock
        FROM sales_order_detail sod
        JOIN sales_order_header soh ON sod.so_id = soh.so_id
        LEFT JOIN int_stock_totals st ON st.product_id = sod.product_id
        WHERE sod.outstanding_qty > 0 AND soh.status IN ('pending', 'partially ship')
        ORDER BY sod.so_id
      `,
    };
    const result = await this._pool.query(query);
    return result.rows.map((row) => {
      const stock = parseFloat(row.int_stock);
      const outstanding = parseFloat(row.outstanding_qty);
      if (outstanding > stock) {
        return {
          type: "SO_WAITING_PR",
          message: `Sales Order ${row.so_id} untuk Product ${row.product_id} tidak cukup dan perlu dibuatkan Purchase Requisition`,
          link: "/transactions/purchase-requisition/add",
          reference_id: `${row.so_id} - ${row.product_id}`,
        };
      }
      return {
        type: "SO_WAITING_DO",
        message: `Sales Order ${row.so_id} untuk Product ${row.product_id} cukup dan siap dibuatkan Delivery Order`,
        link: "/transactions/delivery-order/add",
        reference_id: `${row.so_id} - ${row.product_id}`,
      };
    });
  }

  // produk yang mencapai minimum on hand stock (total di stock balance) (untuk Staf Inventory)
  async _getLowStock() {
    const query = {
      text: `
        WITH movements AS (
          SELECT grd.product_id, grd.qty AS qty_in, 0::numeric AS qty_out
          FROM goods_receipt_detail grd

          UNION ALL

          SELECT std.product_id, std.qty AS qty_in, 0::numeric AS qty_out
          FROM stock_transfer_detail std

          UNION ALL

          SELECT std.product_id, 0::numeric AS qty_in, std.qty AS qty_out
          FROM stock_transfer_detail std

          UNION ALL

          SELECT sad.product_id, sad.qty_change AS qty_in, 0::numeric AS qty_out
          FROM adjustment_detail sad
          WHERE sad.qty_change > 0

          UNION ALL

          SELECT sad.product_id, 0::numeric AS qty_in, ABS(sad.qty_change) AS qty_out
          FROM adjustment_detail sad
          WHERE sad.qty_change < 0
        ),
        stock_totals AS (
          SELECT product_id, SUM(qty_in - qty_out) AS on_hand_stock
          FROM movements
          GROUP BY product_id
        )
        SELECT p.product_id, COALESCE(st.on_hand_stock, 0) AS on_hand_stock, p.min_stock
        FROM product p
        LEFT JOIN stock_totals st ON st.product_id = p.product_id
        WHERE p.status = true
        AND COALESCE(st.on_hand_stock, 0) <= p.min_stock
        ORDER BY p.product_id
      `,
    };
    const result = await this._pool.query(query);
    return result.rows.map((row) => ({
      type: "LOW_STOCK",
      message: `Stok Product ${row.product_id} sudah mencapai batas minimum (${parseFloat(row.on_hand_stock)} / min. ${parseFloat(row.min_stock)}), perlu dibuatkan Purchase Requisition`,
      link: "/transactions/purchase-requisition/add",
      reference_id: row.product_id,
    }));
  }

  async getNotifications(role) {
    if (role === "admin") {
      const [waitingPO, waitingIV, waitingGR, soFollowUp, lowStock] =
        await Promise.all([
          this._getWaitingPO(),
          this._getWaitingIV(),
          this._getWaitingGR(),
          this._getSOFollowUp(),
          this._getLowStock(),
        ]);
      return [
        ...waitingPO,
        ...waitingIV,
        ...waitingGR,
        ...soFollowUp,
        ...lowStock,
      ];
    }
    if (role === "purchasing") {
      const [waitingPO, waitingIV] = await Promise.all([
        this._getWaitingPO(),
        this._getWaitingIV(),
      ]);
      return [...waitingPO, ...waitingIV];
    }
    if (role === "inventory") {
      const [waitingGR, soFollowUp, lowStock] = await Promise.all([
        this._getWaitingGR(),
        this._getSOFollowUp(),
        this._getLowStock(),
      ]);
      return [...waitingGR, ...soFollowUp, ...lowStock];
    }
    return [];
  }

  async getNotificationsForUser(userId) {
    const query = {
      text: `SELECT role_id FROM "user" WHERE user_id = $1`,
      values: [userId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      return [];
    }
    const role = roleMap[result.rows[0].role_id] || null;
    return this.getNotifications(role);
  }
}

module.exports = NotificationsService;
