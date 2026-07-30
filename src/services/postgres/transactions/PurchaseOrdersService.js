const { Pool } = require("pg");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class PurchaseOrdersService {
  constructor(purchaseRequisitionsService) {
    this._pool = new Pool();
    this._purchaseRequisitionsService = purchaseRequisitionsService;
  }

  // ambil item PR terpilih yang masih ada sisa qty requested belum dibuatkan PO, untuk referensi buat PO
  async getPRAvailableItemsForPO(pr_id) {
    const query = {
      text: `
        SELECT
          d.pr_id, d.product_id, p.full_description AS product_name,
          c.category_name, d.unit_id, u.unit_name,
          (d.qty_requested - (d.fulfilled_qty / COALESCE(uc.volume, 1))) AS remaining_qty
        FROM purchase_requisition_detail d
        JOIN product p ON d.product_id = p.product_id
        JOIN category c ON p.category_id = c.category_id
        JOIN unit u ON d.unit_id = u.unit_id
        LEFT JOIN unit_conversion uc ON uc.product_id = d.product_id AND uc.unit_id = d.unit_id
        WHERE d.pr_id = $1
        AND d.status != 'completed'
        AND (d.qty_requested - (d.fulfilled_qty / COALESCE(uc.volume, 1))) > 0
        ORDER BY d.product_id
      `,
      values: [pr_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  // update fulfilled_qty di PR jika ada referensi PR dalam pembuatan PO
  async _updatePRFulfilledQty(client, pr_id, product_id, base_unit_qty) {
    await client.query(
      `UPDATE purchase_requisition_detail d SET fulfilled_qty = fulfilled_qty + $1,
         status = CASE 
           WHEN fulfilled_qty + $1 >= (
            d.qty_requested * COALESCE(
              (SELECT volume from unit_conversion uc
              WHERE uc.product_id = d.product_id AND uc.unit_id = d.unit_id), 1
            )
           ) THEN 'completed'::pr_status
           ELSE 'pending'::pr_status
         END
     WHERE d.pr_id = $2 AND d.product_id = $3`,
      [base_unit_qty, pr_id, product_id],
    );
    await this._purchaseRequisitionsService.updatePRStatusHeader(pr_id, client);
  }

  // rollback fulfilled_qty PR saat PO diedit/dihapus/dibatalkan
  async _rollbackPRFulfilledQty(client, pr_id, product_id, base_unit_qty) {
    await client.query(
      `UPDATE purchase_requisition_detail d SET fulfilled_qty = fulfilled_qty - $1, 
        status = CASE
          WHEN (fulfilled_qty - $1) >= (
            d.qty_requested * COALESCE(
              (SELECT volume FROM unit_conversion uc
              WHERE uc.product_id = d.product_id AND uc.unit_id = d.unit_id), 1
            )
          ) THEN 'completed'::pr_status
          ELSE 'pending'::pr_status
        END
      WHERE pr_id = $2 AND product_id = $3`,
      [base_unit_qty, pr_id, product_id],
    );
    await this._purchaseRequisitionsService.updatePRStatusHeader(pr_id, client);
  }

  // cek PO: item kertas (punya weight) dan bukan kertas tidak digabung dalam satu PO
  // total weight PO dengan item kertas wajib memenuhi purchase MOQ supplier (jika ada)
  async _validatePOItemsAndMOQ(client, supplier_id, details) {
    const productIds = details.map((d) => d.product_id);
    const productResult = await client.query(
      `SELECT product_id, weight_per_base_unit FROM product WHERE product_id = ANY($1::text[])`,
      [productIds],
    );
    const weightMap = {};
    productResult.rows.forEach((p) => {
      weightMap[p.product_id] = parseFloat(p.weight_per_base_unit) || 0;
    });

    const hasWeightFlags = details.map(
      (item) => (weightMap[item.product_id] || 0) > 0,
    );
    const allHaveWeight = hasWeightFlags.every(Boolean);
    const noneHaveWeight = hasWeightFlags.every((f) => !f);

    if (!allHaveWeight && !noneHaveWeight) {
      throw new InvariantError(
        "Item kertas dan item bukan kertas tidak boleh digabung dalam satu Purchase Order yang sama!",
      );
    }

    if (allHaveWeight) {
      const supplierResult = await client.query(
        `SELECT purchase_moq FROM supplier WHERE supplier_id = $1`,
        [supplier_id],
      );
      const purchaseMOQ = parseFloat(supplierResult.rows[0]?.purchase_moq) || 0;
      if (purchaseMOQ > 0) {
        const totalWeight = details.reduce(
          (sum, item) => sum + (parseFloat(item.item_weight) || 0),
          0,
        );
        if (totalWeight < purchaseMOQ) {
          throw new InvariantError(
            `Total item weight wajib memenuhi ${purchaseMOQ} kg!`,
          );
        }
      }
    }
  }

  async addPurchaseOrder({
    po_date,
    supplier_id,
    payment_type,
    expected_arrival_date,
    total_weight,
    include_tax,
    tax_value,
    total,
    discount,
    grand_total,
    details,
    created_by,
  }) {
    try {
      const date = new Date(po_date);
      const month = convertedMonth(date.getMonth() + 1);
      const year = date.getFullYear();

      const queryGetLastId = {
        text: "SELECT po_id FROM purchase_order_header WHERE po_id LIKE $1 ORDER BY po_id DESC LIMIT 1",
        values: [`%/JNJ/PO/${month}/${year}`],
      };
      const resultDate = await this._pool.query(queryGetLastId);
      const lastID = resultDate.rows[0] ? resultDate.rows[0].po_id : null;
      const po_id = generateTransactionID(lastID, "PO", po_date);

      const client = await this._pool.connect();
      try {
        await client.query("BEGIN");
        await this._validatePOItemsAndMOQ(client, supplier_id, details);
        await client.query(
          `INSERT INTO purchase_order_header(po_id, po_date, supplier_id, payment_type, expected_arrival_date, status, total_weight, include_tax, tax_value, total, discount, grand_total, created_by)
         VALUES($1, $2, $3, $4, $5, 'open', $6, $7, $8, $9, $10, $11, $12)`,
          [
            po_id,
            po_date,
            supplier_id,
            payment_type,
            expected_arrival_date || null,
            total_weight,
            include_tax,
            tax_value,
            total,
            discount,
            grand_total,
            created_by || null,
          ],
        );
        for (let i = 0; i < details.length; i++) {
          const item = details[i];
          const po_detail_id = `${po_id}-${String(i + 1).padStart(2, "0")}`;
          await client.query(
            `INSERT INTO purchase_order_detail(po_detail_id, po_id, pr_id, product_id, order_qty, unit_id, base_unit_qty, received_qty, item_weight, price, subtotal, description, created_by, created_at)
           VALUES($1, $2, $3, $4, $5, $6, $7, 0, $8, $9, $10, $11, $12, NOW())`,
            [
              po_detail_id,
              po_id,
              item.pr_id || null,
              item.product_id,
              item.order_qty,
              item.unit_id,
              item.base_unit_qty,
              item.item_weight || 0,
              item.price,
              item.subtotal,
              item.description || null,
              created_by || null,
            ],
          );

          // update fulfilled_qty di PR jika ada referensi PR dalam pembuatan PO
          if (item.pr_id) {
            await this._updatePRFulfilledQty(
              client,
              item.pr_id,
              item.product_id,
              item.base_unit_qty,
            );
          }
        }
        await client.query("COMMIT");
        return po_id;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error("addPurchaseOrder error:", error.message);
      throw error;
    }
  }

  async getPurchaseOrders(po_id, po_date, supplier_id, status) {
    try {
      const query = {
        text: `
        SELECT h.po_id, TO_CHAR(h.po_date, 'YYYY-MM-DD') AS po_date,
          h.supplier_id, s.supplier_name, h.payment_type,
          TO_CHAR(h.expected_arrival_date, 'YYYY-MM-DD') AS expected_arrival_date,
          h.status::text AS po_status, h.total_weight, h.include_tax, h.tax_value,
          h.total, h.discount, h.grand_total, h.created_at,
          json_agg(
            json_build_object(
              'po_detail_id', d.po_detail_id,
              'pr_id', d.pr_id,
              'category_name', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'order_qty', d.order_qty,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'base_unit_qty', d.base_unit_qty,
              'received_qty', d.received_qty,
              'item_weight', d.item_weight,
              'price', d.price,
              'subtotal', d.subtotal,
              'description', d.description
            )
          ) AS details
        FROM purchase_order_header h
        JOIN supplier s ON h.supplier_id = s.supplier_id
        LEFT JOIN purchase_order_detail d ON h.po_id = d.po_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE ($1::text IS NULL OR h.po_id ILIKE $1 || '%')
        AND ($2::date IS NULL OR h.po_date = $2)
        AND ($3::text IS NULL OR h.supplier_id = $3)
        AND ($4::text IS NULL OR h.status = $4::po_status)
        GROUP BY h.po_id, h.po_date, h.supplier_id, s.supplier_name, s.status, h.payment_type, h.expected_arrival_date, h.status, h.total_weight, h.include_tax, h.tax_value, h.total, h.discount, h.grand_total, h.created_at
        ORDER BY h.created_at ASC
      `,
        values: [
          po_id || null,
          po_date || null,
          supplier_id || null,
          status || null,
        ],
      };
      const result = await this._pool.query(query);
      return result.rows;
    } catch (error) {
      console.error("Terjadi kesalahan:", error.message);
      throw error;
    }
  }

  async getPurchaseOrderById(po_id) {
    const query = {
      text: `
        SELECT h.po_id, TO_CHAR(h.po_date, 'YYYY-MM-DD') AS po_date,
          h.supplier_id, s.supplier_name, h.payment_type,
          TO_CHAR(h.expected_arrival_date, 'YYYY-MM-DD') AS expected_arrival_date,
          h.status, h.total_weight, h.include_tax, h.tax_value,
          h.total, h.discount, h.grand_total,
          json_agg(
            json_build_object(
              'po_detail_id', d.po_detail_id,
              'pr_id', d.pr_id,
              'pr_remaining_qty', CASE WHEN d.pr_id IS NOT NULL THEN prd.qty_requested - ((prd.fulfilled_qty - d.base_unit_qty) / COALESCE(ucpr.volume, 1))
              ELSE NULL END,
              'category_name', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'supplier_product_code', mir.supplier_product_code,
              'supplier_product_name', mir.supplier_product_name,
              'order_qty', d.order_qty,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'base_unit_qty', d.base_unit_qty,
              'received_qty', d.received_qty,
              'item_weight', d.item_weight,
              'price', d.price,
              'subtotal', d.subtotal,
              'description', d.description
            )
          ) AS details
        FROM purchase_order_header h
        JOIN supplier s ON h.supplier_id = s.supplier_id
        LEFT JOIN purchase_order_detail d ON h.po_id = d.po_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        LEFT JOIN purchase_requisition_detail prd ON d.pr_id = prd.pr_id AND d.product_id = prd.product_id
        LEFT JOIN material_info_record mir ON mir.product_id = d.product_id AND mir.supplier_id = h.supplier_id
        LEFT JOIN unit_conversion ucpr ON ucpr.product_id = prd.product_id AND ucpr.unit_id = prd.unit_id
        WHERE h.po_id = $1
        GROUP BY h.po_id, h.po_date, h.supplier_id, s.supplier_name, h.payment_type, h.expected_arrival_date, h.status, h.total_weight, h.include_tax, h.tax_value, h.total, h.discount, h.grand_total
      `,
      values: [po_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editPurchaseOrderById(
    po_id,
    {
      po_date,
      supplier_id,
      payment_type,
      expected_arrival_date,
      total_weight,
      include_tax,
      tax_value,
      total,
      discount,
      grand_total,
      details,
      changed_by,
    },
  ) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const headerResult = await client.query(
        "SELECT status FROM purchase_order_header WHERE po_id = $1 FOR UPDATE",
        [po_id],
      );
      if (!headerResult.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      const currentStatus = headerResult.rows[0].status;
      if (currentStatus === "completed" || currentStatus === "canceled") {
        throw new InvariantError(
          `PO tidak dapat diedit karena sudah berstatus ${currentStatus}`,
        );
      }
      await this._validatePOItemsAndMOQ(client, supplier_id, details);
      // rollback fulfilled_qty PR dari detail lama
      const oldReceivedQtyMap = {};
      const oldDetails = await client.query(
        "SELECT pr_id, product_id, base_unit_qty, received_qty FROM purchase_order_detail WHERE po_id = $1",
        [po_id],
      );
      for (const old of oldDetails.rows) {
        oldReceivedQtyMap[old.product_id] = old.received_qty;
        if (old.pr_id) {
          await this._rollbackPRFulfilledQty(
            client,
            old.pr_id,
            old.product_id,
            old.base_unit_qty,
          );
        }
      }
      await client.query(
        `UPDATE purchase_order_header SET po_date = $1, supplier_id = $2, payment_type = $3,
         expected_arrival_date = $4, total_weight = $5, include_tax = $6, tax_value = $7,
         total = $8, discount = $9, grand_total = $10, updated_at = NOW(), changed_by = $11 WHERE po_id = $12`,
        [
          po_date,
          supplier_id,
          payment_type,
          expected_arrival_date || null,
          total_weight,
          include_tax,
          tax_value,
          total,
          discount,
          grand_total,
          changed_by || null,
          po_id,
        ],
      );
      await client.query("DELETE FROM purchase_order_detail WHERE po_id = $1", [
        po_id,
      ]);
      for (let i = 0; i < details.length; i++) {
        const item = details[i];
        const po_detail_id = `${po_id}-${String(i + 1).padStart(2, "0")}`;
        const oldReceivedQty = oldReceivedQtyMap[item.product_id] || 0;
        await client.query(
          `INSERT INTO purchase_order_detail(po_detail_id, po_id, pr_id, product_id, order_qty, unit_id, base_unit_qty, received_qty, item_weight, price, subtotal, description, created_by, created_at)
           VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())`,
          [
            po_detail_id,
            po_id,
            item.pr_id || null,
            item.product_id,
            item.order_qty,
            item.unit_id,
            item.base_unit_qty,
            oldReceivedQty,
            item.item_weight || 0,
            item.price,
            item.subtotal,
            item.description || null,
            changed_by || null,
          ],
        );
        if (item.pr_id) {
          await this._updatePRFulfilledQty(
            client,
            item.pr_id,
            item.product_id,
            item.base_unit_qty,
          );
        }
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  // hanya bisa batal PO  berstatus open, dan fulfilled_qty PR terkait ikut di-rollback
  async cancelPurchaseOrder(po_id, status) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const headerResult = await client.query(
        "SELECT status FROM purchase_order_header WHERE po_id = $1 FOR UPDATE",
        [po_id],
      );
      if (!headerResult.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      if (headerResult.rows[0].status !== "open") {
        throw new InvariantError(
          "Hanya PO berstatus open yang dapat dibatalkan",
        );
      }
      // rollback fulfilled_qty PR
      const oldDetails = await client.query(
        "SELECT pr_id, product_id, base_unit_qty FROM purchase_order_detail WHERE po_id = $1",
        [po_id],
      );
      for (const old of oldDetails.rows) {
        if (old.pr_id) {
          await this._rollbackPRFulfilledQty(
            client,
            old.pr_id,
            old.product_id,
            old.base_unit_qty,
          );
        }
      }
      await client.query(
        "UPDATE purchase_order_header SET status = $1 WHERE po_id = $2",
        [status.toLowerCase(), po_id],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  // tidak bisa hapus PO yang sudah completed/partially received, fulfilled_qty PR terkait ikut di-rollback.
  async deletePurchaseOrder(po_id, deleted_by) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const headerResult = await client.query(
        "SELECT status FROM purchase_order_header WHERE po_id = $1 FOR UPDATE",
        [po_id],
      );
      if (!headerResult.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      const currentStatus = headerResult.rows[0].status;
      if (
        currentStatus === "completed" ||
        currentStatus === "partially received"
      ) {
        throw new InvariantError(
          "PO tidak dapat dihapus karena sudah ada penerimaan barang",
        );
      }
      // rollback fulfilled_qty PR
      const oldDetails = await client.query(
        "SELECT pr_id, product_id, base_unit_qty FROM purchase_order_detail WHERE po_id = $1",
        [po_id],
      );
      for (const old of oldDetails.rows) {
        if (old.pr_id) {
          await this._rollbackPRFulfilledQty(
            client,
            old.pr_id,
            old.product_id,
            old.base_unit_qty,
          );
        }
      }
      await client.query("DELETE FROM purchase_order_detail WHERE po_id = $1", [
        po_id,
      ]);
      const result = await client.query(
        "DELETE FROM purchase_order_header WHERE po_id = $1",
        [po_id],
      );
      if (result.rowCount === 0) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // catat ke deletion_log untuk laporan Audit Trail
      await client.query(
        "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
        ["Purchase Order", po_id, deleted_by || "unknown"],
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

module.exports = PurchaseOrdersService;
