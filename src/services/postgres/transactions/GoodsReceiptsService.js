const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class GoodsReceiptsService {
  constructor(purchaseOrdersService) {
    this._pool = new Pool();
    this._purchaseOrdersService = purchaseOrdersService;
  }

  // ambil item PO yang belum diterima sepenuhnya untuk dibuatkan GR
  async getPOAvailableItemsForGR(po_id) {
    const query = {
      text: `
        SELECT
          d.po_detail_id, d.po_id, h.po_date, d.product_id, p.full_description AS product_name, c.category_name, c.category_id, d.unit_id, u.unit_name, p.unit_id AS base_unit_id, pu.unit_name AS base_unit_name, p.weight_per_base_unit, d.base_unit_qty, d.received_qty, (d.base_unit_qty - d.received_qty) AS remaining_qty, d.item_weight, d.price, d.subtotal, d.description, mir.supplier_product_name
        FROM purchase_order_detail d
        JOIN purchase_order_header h ON d.po_id = h.po_id
        JOIN product p ON d.product_id = p.product_id
        JOIN category c ON p.category_id = c.category_id
        JOIN unit u ON d.unit_id = u.unit_id -- unit yang dipakai di baris PO
        JOIN unit pu ON p.unit_id = pu.unit_id -- base unit dari product
        LEFT JOIN material_info_record mir ON mir.product_id = d.product_id AND mir.supplier_id = h.supplier_id
        WHERE d.po_id = $1
        AND d.received_qty < d.base_unit_qty
        ORDER BY d.product_id
      `,
      values: [po_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
  // received date dihitung ulang dari MAX(gr_date) seluruh GR yang masih ada untuk line item  PR tersebut. Mengambil tanggal GE paling terbaru / akhir
  async _updatePRReceivedDate(client, pr_id, product_id) {
    if (!pr_id) {
      return;
    }
    await client.query(
      `
    UPDATE purchase_requisition_detail prd
    SET received_date = sub.max_gr_date
    FROM (
      SELECT $1::text AS pr_id, $2::text AS product_id, MAX(grh.gr_date) AS max_gr_date
      FROM purchase_order_detail pod
      JOIN goods_receipt_detail grd ON grd.po_detail_id = pod.po_detail_id
      JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
      WHERE pod.pr_id = $1 AND pod.product_id = $2
    ) sub
    WHERE prd.pr_id = sub.pr_id AND prd.product_id = sub.product_id
    `,
      [pr_id, product_id],
    );
  }
  // received_qty di PO bertambah dan status PO header berubah (open/partially received/completed) saat ada penerimaan barang (GR)
  async _updatePOReceivedQty(
    client,
    po_id,
    product_id,
    base_unit_qty,
    po_detail_id = null,
  ) {
    let updateResult;
    if (po_detail_id) {
      updateResult = await client.query(
        `UPDATE purchase_order_detail
       SET received_qty = received_qty + $1
       WHERE po_detail_id = $2 RETURNING pr_id, product_id`,
        [base_unit_qty, po_detail_id],
      );
    } else {
      updateResult = await client.query(
        `UPDATE purchase_order_detail
       SET received_qty = received_qty + $1
       WHERE po_id = $2 AND product_id = $3 RETURNING pr_id, product_id`,
        [base_unit_qty, po_id, product_id],
      );
    }
    // cascade received_date ke PR line terkait (kalau PO line ini direferensikan dari PR)
    // saat po_detail_id kosong, maka po_id + product_id bisa kena banyak baris, jadi loop membantu jalan lebih dari 1 kali.
    for (const row of updateResult.rows) {
      await this._updatePRReceivedDate(client, row.pr_id, row.product_id);
    }
    // update status PO header
    const result = await client.query(
      `SELECT 
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE received_qty >= base_unit_qty) AS completed
       FROM purchase_order_detail
       WHERE po_id = $1`,
      [po_id],
    );
    const { total, completed } = result.rows[0];
    const newStatus =
      parseInt(completed) === parseInt(total)
        ? "completed"
        : "partially received";
    await client.query(
      "UPDATE purchase_order_header SET status = $1 WHERE po_id = $2",
      [newStatus, po_id],
    );
  }
  // kembalikan kondisi (rollback) received_qty di PO saat GR dihapus / diedit
  async _rollbackPOReceivedQty(
    client,
    po_id,
    product_id,
    base_unit_qty,
    po_detail_id = null,
  ) {
    let updateResult;
    if (po_detail_id) {
      updateResult = await client.query(
        `UPDATE purchase_order_detail
       SET received_qty = CASE
         WHEN received_qty - $1 < 0 THEN 0
         ELSE received_qty - $1
       END
       WHERE po_detail_id = $2
       RETURNING pr_id, product_id`,
        [base_unit_qty, po_detail_id],
      );
    } else {
      updateResult = await client.query(
        `UPDATE purchase_order_detail
       SET received_qty = CASE
         WHEN received_qty - $1 < 0 THEN 0
         ELSE received_qty - $1
       END
       WHERE po_id = $2 AND product_id = $3
       RETURNING pr_id, product_id`,
        [base_unit_qty, po_id, product_id],
      );
    }
    for (const row of updateResult.rows) {
      await this._updatePRReceivedDate(client, row.pr_id, row.product_id);
    }
    // rollback status PO ke open atau partially received
    const result = await client.query(
      `SELECT 
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE received_qty > 0) AS has_received
       FROM purchase_order_detail
       WHERE po_id = $1`,
      [po_id],
    );
    const { has_received } = result.rows[0];
    const newStatus =
      parseInt(has_received) > 0 ? "partially received" : "open";
    await client.query(
      "UPDATE purchase_order_header SET status = $1 WHERE po_id = $2",
      [newStatus, po_id],
    );
  }
  // LTD supplier: perhitungan rata-rata selisih hari antara po_date dan GR pertama
  async _updateSupplierLeadTime(client, supplier_id) {
    const result = await client.query(
      `
      SELECT AVG(fg.first_gr_date - poh.po_date) AS avg_days
      FROM purchase_order_header poh
      JOIN (
        SELECT pod.po_id, MIN(grh.gr_date) AS first_gr_date
        FROM purchase_order_detail pod
        JOIN goods_receipt_detail grd ON grd.po_id = pod.po_id
        JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
        GROUP BY pod.po_id
      ) fg ON fg.po_id = poh.po_id
      WHERE poh.supplier_id = $1
      `,
      [supplier_id],
    );
    const avgDays = result.rows[0]?.avg_days;
    const leadTimeDays = avgDays !== null ? Math.round(parseFloat(avgDays)) : 0;
    await client.query(
      `UPDATE supplier SET lead_time_days = $1 WHERE supplier_id = $2`,
      [leadTimeDays, supplier_id],
    );
  }
  // gr_date tidak boleh lebih awal dari po_date yang direferensikan
  async _validateGRDateAgainstPO(client, gr_date, details) {
    const poIds = [
      ...new Set(details.map((item) => item.po_id).filter(Boolean)),
    ];
    if (poIds.length === 0) {
      return;
    } // tidak ada referensi PO, skip validasi

    // ANY($1::text[]): cek apakah po_id cocok dengan salah satu daftar id di array $1, karena GR bisa referensi ke beberapa PO sekaligus
    const result = await client.query(
      `SELECT po_id, po_date FROM purchase_order_header WHERE po_id = ANY($1::text[]) AND po_date > $2`,
      [poIds, gr_date],
    );
    if (result.rows.length > 0) {
      const invalidPO = result.rows
        .map(
          (row) => `${row.po_id} (${row.po_date.toISOString().split("T")[0]})`,
        )
        .join(", ");
      throw new InvariantError(
        `Tanggal Goods Receipt tidak boleh lebih awal dari tanggal Purchase Order yang direferensikan: ${invalidPO}`,
      );
    }
  }

  async addGoodsReceipt({
    gr_date,
    supplier_id,
    location_id,
    total_weight,
    description,
    details,
    created_by,
  }) {
    const date = new Date(gr_date);
    const month = convertedMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const queryGetLastId = {
      text: "SELECT gr_id FROM goods_receipt_header WHERE gr_id LIKE $1 ORDER BY gr_id DESC LIMIT 1",
      values: [`%/JNJ/GR/${month}/${year}`],
    };
    const resultDate = await this._pool.query(queryGetLastId);
    const lastID = resultDate.rows[0] ? resultDate.rows[0].gr_id : null;
    const gr_id = generateTransactionID(lastID, "GR", gr_date);

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      await this._validateGRDateAgainstPO(client, gr_date, details);
      await client.query(
        `INSERT INTO goods_receipt_header(gr_id, gr_date, supplier_id, location_id, total_weight, description, created_by) VALUES($1, $2, $3, $4, $5, $6, $7)`,
        [
          gr_id,
          gr_date,
          supplier_id,
          location_id,
          total_weight,
          description || null,
          created_by || null,
        ],
      );
      for (let i = 0; i < details.length; i++) {
        const item = details[i];
        const gr_detail_id = `${gr_id}-${String(i + 1).padStart(2, "0")}`;
        await client.query(
          `INSERT INTO goods_receipt_detail(gr_detail_id, gr_id, po_id, po_detail_id, product_id, qty, ball_qty, qty_per_ball, unit_id, received_weight, created_by, created_at) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
          [
            gr_detail_id,
            gr_id,
            item.po_id || null,
            item.po_detail_id || null,
            item.product_id,
            item.qty,
            item.ball_qty || null,
            item.qty_per_ball || null,
            item.unit_id,
            item.received_weight,
            created_by || null,
          ],
        );
        // perhitungan base unit qty untuk INT = ball qty * qty per ball * conversion factor, untuk JNJ = qty
        if (item.po_id) {
          await this._updatePOReceivedQty(
            client,
            item.po_id,
            item.product_id,
            item.qty,
            item.po_detail_id || null,
          );
        }
      }
      // update LTD supplier kalau ada item yang referensi PO
      const hasPOReference = details.some((item) => item.po_id);
      if (hasPOReference) {
        await this._updateSupplierLeadTime(client, supplier_id);
      }
      await client.query("COMMIT");
      return gr_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // daftar gr_id milik 1 supplier yang masih punya minimal 1 baris belum direferensikan IV,
  // dipakai utk dropdown referensi GR di Invoice Verification
  async getGoodsReceiptsBySupplier(supplier_id) {
    const query = {
      text: `
        SELECT DISTINCT h.gr_id
        FROM goods_receipt_header h
        JOIN goods_receipt_detail d ON h.gr_id = d.gr_id
        WHERE h.supplier_id = $1
        AND NOT EXISTS (
          SELECT 1 FROM invoice_verification_detail iv WHERE iv.gr_detail_id = d.gr_detail_id
        )
        ORDER BY h.gr_id
      `,
      values: [supplier_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getGoodsReceipts(gr_id, gr_date, supplier_id, location_id) {
    const query = {
      text: `
        SELECT h.gr_id, TO_CHAR(h.gr_date, 'YYYY-MM-DD') AS gr_date, h.supplier_id, s.supplier_name, h.location_id, l.location_name, h.total_weight, h.description, h.created_at,
          json_agg(
            json_build_object(
              'gr_detail_id', d.gr_detail_id,
              'po_id', d.po_id,
              'category_name', c.category_name,
              'product_id', d.product_id,
              'product_name', p.full_description,
              'qty', d.qty,
              'ball_qty', d.ball_qty,
              'qty_per_ball', d.qty_per_ball,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'received_weight', d.received_weight
            )
          ) AS details
        FROM goods_receipt_header h
        JOIN supplier s ON h.supplier_id = s.supplier_id
        JOIN location l ON h.location_id = l.location_id
        LEFT JOIN goods_receipt_detail d ON h.gr_id = d.gr_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE ($1::text IS NULL OR h.gr_id ILIKE $1 || '%')
        AND ($2::date IS NULL OR h.gr_date = $2)
        AND ($3::text IS NULL OR h.supplier_id = $3)
        AND ($4::text IS NULL OR h.location_id = $4)
        GROUP BY h.gr_id, h.gr_date, h.supplier_id, s.supplier_name,
          h.location_id, l.location_name, h.total_weight, h.description, h.created_at
        ORDER BY h.created_at ASC
      `,
      values: [
        gr_id || null,
        gr_date || null,
        supplier_id || null,
        location_id || null,
      ],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getGoodsReceiptById(gr_id) {
    const query = {
      text: `
          SELECT h.gr_id, TO_CHAR(h.gr_date, 'YYYY-MM-DD') AS gr_date, h.supplier_id, s.supplier_name, h.location_id, l.location_name, h.total_weight, h.description,
            json_agg(
              json_build_object(
                'gr_detail_id', d.gr_detail_id,
                'po_id', d.po_id,
                'po_detail_id', d.po_detail_id,
                'category_name', c.category_name,
                'category_id', c.category_id,
                'product_id', d.product_id,
                'product_name', p.full_description,
                'qty', d.qty,
                'ball_qty', d.ball_qty,
                'qty_per_ball', d.qty_per_ball,
                'unit_id', d.unit_id,
                'unit_name', u.unit_name,
                'received_weight', d.received_weight,
                'is_referenced_by_iv', EXISTS(SELECT 1 FROM invoice_verification_detail iv WHERE iv.gr_detail_id = d.gr_detail_id),
                'po_remaining_qty', CASE WHEN d.po_id IS NOT NULL
                THEN (pod.base_unit_qty - pod.received_qty + d.qty)
                ELSE NULL END
              )
            ) AS details
          FROM goods_receipt_header h
          JOIN supplier s ON h.supplier_id = s.supplier_id
          JOIN location l ON h.location_id = l.location_id
          LEFT JOIN goods_receipt_detail d ON h.gr_id = d.gr_id
          LEFT JOIN product p ON d.product_id = p.product_id
          LEFT JOIN category c ON p.category_id = c.category_id
          LEFT JOIN unit u ON d.unit_id = u.unit_id
          LEFT JOIN purchase_order_detail pod ON pod.po_detail_id = d.po_detail_id
          WHERE h.gr_id = $1
          GROUP BY h.gr_id, h.gr_date, h.supplier_id, s.supplier_name,
            h.location_id, l.location_name, h.total_weight, h.description
        `,
      values: [gr_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editGoodsReceiptById(
    gr_id,
    {
      gr_date,
      supplier_id,
      location_id,
      total_weight,
      description,
      details,
      changed_by,
    },
  ) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const headerResult = await client.query(
        "SELECT gr_id FROM goods_receipt_header WHERE gr_id = $1 FOR UPDATE",
        [gr_id],
      );
      if (!headerResult.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      await this._validateGRDateAgainstPO(client, gr_date, details);
      await client.query(
        `UPDATE goods_receipt_header SET gr_date=$1, supplier_id=$2, location_id=$3, total_weight=$4, description=$5, updated_at = NOW(), changed_by = $6 WHERE gr_id = $7`,
        [
          gr_date,
          supplier_id,
          location_id,
          total_weight,
          description || null,
          changed_by || null,
          gr_id,
        ],
      );

      // ambil detail lama + tandai baris yang sudah direferensikan IV atau dikirim keluar (terkunci)
      // supaya baris yang Id nya sudah terkunci tidak terhapus
      const oldDetailsResult = await client.query(
        `SELECT d.po_id, d.po_detail_id, d.product_id, d.qty, d.ball_qty, d.qty_per_ball, d.unit_id, d.received_weight,
                (
            EXISTS(
              SELECT 1 FROM invoice_verification_detail iv WHERE iv.gr_detail_id = d.gr_detail_id
            )
            OR EXISTS(
              SELECT 1 FROM delivery_order_detail dod
              WHERE dod.gr_detail_id = d.gr_detail_id
            )
          ) AS is_locked
         FROM goods_receipt_detail d
         WHERE d.gr_id = $1`,
        [gr_id],
      );
      const oldDetails = oldDetailsResult.rows;
      const lockedDetails = oldDetails.filter((d) => d.is_locked);

      // baris yang sudah direferensikan IV wajib tetap identik, tidak boleh diubah/dihapus
      for (const locked of lockedDetails) {
        const match = details.find(
          (item) => item.product_id === locked.product_id,
        );
        if (
          !match ||
          Number(match.qty) !== Number(locked.qty) ||
          match.unit_id !== locked.unit_id ||
          (match.po_id || null) !== (locked.po_id || null) ||
          Number(match.ball_qty || 0) !== Number(locked.ball_qty || 0) ||
          Number(match.qty_per_ball || 0) !==
            Number(locked.qty_per_ball || 0) ||
          Number(match.received_weight) !== Number(locked.received_weight)
        ) {
          throw new InvariantError(
            `Produk ${locked.product_id} sudah direferensikan Invoice Verification, tidak bisa diubah/dihapus`,
          );
        }
      }
      const lockedIds = lockedDetails.map((d) => d.product_id);

      // hapus hanya baris yang TIDAK terkunci
      await client.query(
        `DELETE FROM goods_receipt_detail WHERE gr_id = $1 AND NOT (product_id = ANY($2::text[]))`,
        [gr_id, lockedIds],
      );

      // rollback received_qty PO hanya utk baris yang TIDAK terkunci (akan dihapus & diganti)
      for (const old of oldDetails) {
        if (lockedIds.includes(old.product_id)) {
          continue;
        }
        if (old.po_id) {
          await this._rollbackPOReceivedQty(
            client,
            old.po_id,
            old.product_id,
            old.qty,
            old.po_detail_id || null,
          );
        }
      }

      const lastDetailResult = await client.query(
        `SELECT gr_detail_id FROM goods_receipt_detail WHERE gr_id = $1 ORDER BY gr_detail_id DESC LIMIT 1`,
        [gr_id],
      );
      let lastDetailId = lastDetailResult.rows[0]?.gr_detail_id || null;

      // insert ulang baris yang tidak terkunci dari payload baru (baris terkunci sengaja tidak disentuh)
      for (const item of details) {
        if (lockedIds.includes(item.product_id)) {
          continue;
        }
        const gr_detail_id = generateID(lastDetailId, gr_id);
        lastDetailId = gr_detail_id; // lanjut penomoran berikutnya di iterasi selanjutnya
        await client.query(
          `INSERT INTO goods_receipt_detail(gr_detail_id, gr_id, po_id, po_detail_id, product_id, qty, ball_qty, qty_per_ball, unit_id, received_weight, created_by, created_at)
             VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
          [
            gr_detail_id,
            gr_id,
            item.po_id || null,
            item.po_detail_id || null,
            item.product_id,
            item.qty,
            item.ball_qty || null,
            item.qty_per_ball || null,
            item.unit_id,
            item.received_weight,
            changed_by || null,
          ],
        );
        if (item.po_id) {
          await this._updatePOReceivedQty(
            client,
            item.po_id,
            item.product_id,
            item.qty,
            item.po_detail_id,
          );
        }
      }
      const hasPOReference =
        oldDetails.some((d) => d.po_id) || details.some((item) => item.po_id);
      if (hasPOReference) {
        await this._updateSupplierLeadTime(client, supplier_id);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // blokir karena IV, dan blokir karena DO
  async deleteGoodsReceipt(gr_id, deleted_by) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const headerResult = await client.query(
        "SELECT gr_id, supplier_id FROM goods_receipt_header WHERE gr_id = $1 FOR UPDATE",
        [gr_id],
      );
      if (!headerResult.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // cek line item yang sudah direferensi IV
      const ivCheck = await client.query(
        "SELECT iv_detail_id FROM invoice_verification_detail WHERE gr_id = $1",
        [gr_id],
      );
      if (ivCheck.rows.length > 0) {
        throw new InvariantError(
          "GR tidak dapat dihapus karena sudah ada Invoice yang mereferensikan GR ini. Hapus Invoice terlebih dahulu.",
        );
      }
      // cek line item yang sudah direferensikan DO
      const doCheck = await client.query(
        `SELECT dod.do_detail_id FROM delivery_order_detail dod
         JOIN goods_receipt_detail grd ON dod.gr_detail_id = grd.gr_detail_id
         WHERE grd.gr_id = $1`,
        [gr_id],
      );
      if (doCheck.rows.length > 0) {
        throw new InvariantError(
          "GR tidak dapat dihapus karena sudah ada Delivery Order yang mereferensikan GR ini. Hapus Delivery Order terlebih dahulu.",
        );
      }
      // kembalikan kondisi received_qty PO akibat GR dihapus
      const oldDetails = await client.query(
        "SELECT po_id, po_detail_id, product_id, qty FROM goods_receipt_detail WHERE gr_id = $1",
        [gr_id],
      );
      await client.query("DELETE FROM goods_receipt_detail WHERE gr_id = $1", [
        gr_id,
      ]);
      for (const old of oldDetails.rows) {
        if (old.po_id) {
          await this._rollbackPOReceivedQty(
            client,
            old.po_id,
            old.product_id,
            old.qty,
            old.po_detail_id || null,
          );
        }
      }
      const hasPOReference = oldDetails.rows.some((old) => old.po_id);
      if (hasPOReference) {
        await this._updateSupplierLeadTime(
          client,
          headerResult.rows[0].supplier_id,
        );
      }
      const result = await client.query(
        "DELETE FROM goods_receipt_header WHERE gr_id = $1",
        [gr_id],
      );
      if (result.rowCount === 0) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // catat ke deletion_log untuk laporan Audit Trail
      await client.query(
        "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
        ["Goods Receipt", gr_id, deleted_by || "unknown"],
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

module.exports = GoodsReceiptsService;
