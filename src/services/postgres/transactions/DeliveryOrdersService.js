const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class DeliveryOrdersService {
  constructor(stockBalanceService) {
    this._pool = new Pool();
    this._stockBalanceService = stockBalanceService;
  }
  // perhitungan konversi qty dari unit yang dipakai user ke base unit, agar perhitungan qty konsisten ke satuan terkecil
  async _calculateBaseUnitQty(client, product_id, unit_id, qty) {
    const productResult = await client.query(
      "SELECT unit_id FROM product WHERE product_id = $1",
      [product_id],
    );
    if (!productResult.rows.length) {
      throw new InvariantError(`Produk ${product_id} tidak ditemukan`);
    }
    const baseUnitId = productResult.rows[0].unit_id;
    if (unit_id === baseUnitId) {
      return Number(qty);
    }
    const convResult = await client.query(
      `SELECT volume FROM unit_conversion WHERE product_id = $1 AND unit_id = $2`,
      [product_id, unit_id],
    );
    if (!convResult.rows.length) {
      throw new InvariantError(
        `Konversi unit tidak ditemukan untuk produk ${product_id}`,
      );
    }
    return Number(qty) * Number(convResult.rows[0].volume);
  }

  // memastikan batch terpilih masih ada saat submit DO
  // qty yang diminta tidak melebihi sisa batch
  async _checkBatchAvailability(
    gr_detail_id,
    product_id,
    baseQtyNeeded,
    currentDoId,
  ) {
    const batches = await this._stockBalanceService.getAvailableBatches(
      product_id,
      currentDoId,
    );
    const batch = batches.find((b) => b.gr_detail_id === gr_detail_id);
    if (!batch) {
      throw new InvariantError(
        `Batch ${gr_detail_id} tidak tersedia atau stok sudah habis`,
      );
    }
    if (baseQtyNeeded > parseFloat(batch.remaining_qty)) {
      throw new InvariantError(
        `Qty melebihi sisa stok batch ${gr_detail_id} (tersisa ${parseFloat(batch.remaining_qty)})`,
      );
    }
  }

  async addDeliveryOrder({
    do_date,
    location_id,
    description,
    details,
    created_by,
  }) {
    try {
      const date = new Date(do_date);
      const month = convertedMonth(date.getMonth() + 1);
      const year = date.getFullYear();
      const queryGetLastId = {
        text: "SELECT do_id FROM delivery_order_header WHERE do_id LIKE $1 ORDER BY do_id DESC LIMIT 1",
        values: [`%/JNJ/DO/${month}/${year}`],
      };
      const resultDate = await this._pool.query(queryGetLastId);
      const lastID = resultDate.rows[0] ? resultDate.rows[0].do_id : null;
      const do_id = generateTransactionID(lastID, "DO", do_date);

      const client = await this._pool.connect();
      try {
        await client.query("BEGIN");
        const queryHeader = {
          text: "INSERT INTO delivery_order_header(do_id, do_date, location_id, description, created_by) VALUES($1, $2, $3, $4, $5)",
          values: [
            do_id,
            do_date,
            location_id,
            description || null,
            created_by || null,
          ],
        };
        await client.query(queryHeader);
        const queryDetail = {
          text: `INSERT INTO delivery_order_detail(do_detail_id, do_id, so_id, product_id, qty, unit_id, total, gr_detail_id, created_by, created_at)
             VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
        };
        for (let i = 0; i < details.length; i++) {
          const item = details[i];
          const do_detail_id = `${do_id}-${String(i + 1).padStart(2, "0")}`;
          const total = await this._calculateBaseUnitQty(
            client,
            item.product_id,
            item.unit_id,
            item.qty,
          );
          if (item.gr_detail_id) {
            await this._checkBatchAvailability(
              item.gr_detail_id,
              item.product_id,
              total,
              null,
            );
          }
          await client.query(queryDetail, [
            do_detail_id,
            do_id,
            item.so_id || null,
            item.product_id,
            item.qty,
            item.unit_id,
            total,
            item.gr_detail_id || null,
            created_by || null,
          ]);
          if (item.so_id) {
            await this._updateSOOutstanding(
              client,
              item.so_id,
              item.product_id,
              item.unit_id,
              item.qty,
            );
          }
        }
        await client.query("COMMIT");
        return do_id;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error("Terjadi kesalahan: ", error.message);
      throw error;
    }
  }

  async getDeliveryOrders(do_id, do_date, location_id) {
    try {
      const query = {
        text: `
        SELECT h.do_id, TO_CHAR(h.do_date, 'YYYY-MM-DD') AS do_date, h.location_id, l.location_name, h.description, h.created_at,
        json_agg(
          json_build_object(
            'do_detail_id', d.do_detail_id,
            'so_id', d.so_id,
            'category_name', c.category_name,
            'product_id',   d.product_id,
            'product_name', p.full_description,
            'qty', d.qty,
            'unit_id', d.unit_id,
            'unit_name', u.unit_name,
            'total', d.total,
            'gr_detail_id', d.gr_detail_id
          )
        ) as details
        FROM delivery_order_header h
        LEFT JOIN location l ON h.location_id = l.location_id
        LEFT JOIN delivery_order_detail d ON h.do_id = d.do_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id 
        WHERE ($1::text IS NULL OR h.do_id ILIKE $1 || '%')
        AND ($2::date IS NULL OR h.do_date = $2)
        AND ($3::text IS NULL OR h.location_id = $3)
        GROUP BY h.do_id,  TO_CHAR(h.do_date, 'YYYY-MM-DD'), h.location_id, l.location_name, h.description, h.created_at
        ORDER BY h.created_at ASC
      `,
        values: [do_id || null, do_date || null, location_id || null],
      };
      const result = await this._pool.query(query);
      return result.rows;
    } catch (error) {
      console.error("Terjadi kesalahan :", error.message);
      throw error;
    }
  }

  async getDeliveryOrderById(do_id) {
    const query = {
      text: `
          SELECT h.do_id, TO_CHAR(h.do_date, 'YYYY-MM-DD') AS do_date, h.location_id, l.location_name, h.description, h.created_at,
          json_agg(
            json_build_object(
              'do_detail_id', d.do_detail_id,
              'so_id', d.so_id,
              'category_name', c.category_name,
              'product_id',   d.product_id,
              'product_name', p.full_description,
              'qty', d.qty,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name,
              'total', d.total,
              'gr_detail_id', d.gr_detail_id
            )
          ) as details
          FROM delivery_order_header h
          LEFT JOIN location l ON h.location_id = l.location_id
          LEFT JOIN delivery_order_detail d ON h.do_id = d.do_id
          LEFT JOIN product p ON d.product_id = p.product_id
          LEFT JOIN category c ON p.category_id = c.category_id
          LEFT JOIN unit u ON d.unit_id = u.unit_id
          WHERE h.do_id = $1
          GROUP BY h.do_id,  TO_CHAR(h.do_date, 'YYYY-MM-DD'), h.location_id, l.location_name, h.description, h.created_at
        `,
      values: [do_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  // tampilkan item SO yang outstanding qty masih tersisa di popup referensi
  async getSOAvailableItems(so_id) {
    const query = {
      text: `
        SELECT
          sod.so_id, sod.product_id, p.full_description, c.category_name, COALESCE(uc.volume, 1) as conversion_factor,
          sod.outstanding_qty as base_qty, sod.unit_id, u.unit_name
        FROM sales_order_detail sod
        JOIN product p ON sod.product_id = p.product_id
        JOIN category c ON p.category_id = c.category_id
        JOIN unit u ON sod.unit_id = u.unit_id
        LEFT JOIN unit_conversion uc ON uc.product_id = sod.product_id AND uc.unit_id = sod.unit_id
        WHERE sod.so_id = $1 AND sod.outstanding_qty > 0
        ORDER BY sod.product_id
      `,
      values: [so_id],
    };
    const result = await this._pool.query(query);
    return result.rows.map((row) => {
      const conversionFactor = parseFloat(row.conversion_factor) || 1;
      const baseQty = parseFloat(row.base_qty);
      return {
        ...row,
        qty: baseQty / conversionFactor,
        base_unit_qty: baseQty,
        conversion_factor: conversionFactor,
      };
    });
  }

  async editDeliveryOrderById(
    do_id,
    { do_date, location_id, description, details, changed_by },
  ) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const checkedHeader = {
        text: "SELECT do_id FROM delivery_order_header WHERE do_id = $1 FOR UPDATE",
        values: [do_id],
      };
      const resultHeader = await client.query(checkedHeader);
      if (!resultHeader.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }

      const queryHeader = {
        text: "UPDATE delivery_order_header SET do_date = $1, location_id = $2, description = $3, updated_at = NOW(), changed_by = $4 WHERE do_id = $5",
        values: [
          do_date,
          location_id,
          description || null,
          changed_by || null,
          do_id,
        ],
      };
      await client.query(queryHeader);
      // ambil detail lama beserta qty yang sudah ditarik Stock Transfer per produk
      const queryOldDetails = {
        text: `
          SELECT d.product_id, d.qty, d.unit_id, d.so_id,
          COALESCE(used.qty, 0) AS used_qty
          FROM delivery_order_detail d
          LEFT JOIN (
           SELECT std.product_id, SUM(std.qty) AS qty
           FROM stock_transfer_detail std
           JOIN stock_transfer_header sth ON std.st_id = sth.st_id
           WHERE sth.do_id = $1
           GROUP BY std.product_id
           ) used ON used.product_id = d.product_id
           WHERE d.do_id = $1`,
        values: [do_id],
      };
      const oldDetailsResult = await client.query(queryOldDetails);
      const lockedProducts = oldDetailsResult.rows.filter(
        (d) => Number(d.used_qty) > 0,
      );
      const unlockedOldProducts = oldDetailsResult.rows.filter(
        (d) => Number(d.used_qty) === 0,
      );

      // baris yang sudah ditarik ST wajib tetap identik (qty & unit) di payload baru, tidak boleh dihapus
      for (const locked of lockedProducts) {
        const match = details.find(
          (item) => item.product_id === locked.product_id,
        );
        if (
          !match ||
          Number(match.qty) !== Number(locked.qty) ||
          match.unit_id !== locked.unit_id
        ) {
          throw new InvariantError(
            `Produk ${locked.product_id} sudah ditarik oleh Stock Transfer, qty/unit tidak bisa diubah dan baris tidak bisa dihapus`,
          );
        }
      }

      const lockedIds = lockedProducts.map((d) => d.product_id);

      // kembalikan outstanding qty yang tidak terkunci ST
      for (const old of unlockedOldProducts) {
        if (old.so_id) {
          const baseQty = await this._calculateBaseUnitQty(
            client,
            old.product_id,
            old.unit_id,
            old.qty,
          );
          await client.query(
            `
            UPDATE sales_order_detail SET outstanding_qty = outstanding_qty + $1
            WHERE so_id = $2 AND product_id = $3`,
            [baseQty, old.so_id, old.product_id],
          );
          await this._updateSOStatus(client, old.so_id);
        }
      }

      // hapus hanya detail lama yang TIDAK terkunci
      const queryDeleteUnlocked = {
        text: "DELETE FROM delivery_order_detail WHERE do_id = $1 AND NOT (product_id = ANY($2::text[]))",
        values: [do_id, lockedIds],
      };
      await client.query(queryDeleteUnlocked);

      // ambil do_detail_id terakhir, dan beri penomoran baris baru agar do_detail_id unik
      const lastDetailResult = await client.query(
        `SELECT do_detail_id FROM delivery_order_detail WHERE do_id = $1 ORDER BY do_detail_id DESC LIMIT 1`,
        [do_id],
      );
      let lastDetailId = lastDetailResult.rows[0]?.do_detail_id || null;

      // insert ulang baris yang tidak terkunci (baris terkunci sengaja tidak disentuh)
      const queryDetail = {
        text: "INSERT INTO delivery_order_detail(do_detail_id, do_id, so_id, product_id, qty, unit_id, total, gr_detail_id, created_by, created_at) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())",
      };
      for (const item of details) {
        if (lockedIds.includes(item.product_id)) continue;
        const do_detail_id = generateID(lastDetailId, do_id);
        lastDetailId = do_detail_id; // lanjut penomoran berikutnya di iterasi selanjutnya
        const total = await this._calculateBaseUnitQty(
          client,
          item.product_id,
          item.unit_id,
          item.qty,
        );
        if (item.gr_detail_id) {
          await this._checkBatchAvailability(
            item.gr_detail_id,
            item.product_id,
            total,
            do_id,
          );
        }
        await client.query(queryDetail, [
          do_detail_id,
          do_id,
          item.so_id || null,
          item.product_id,
          item.qty,
          item.unit_id,
          total,
          item.gr_detail_id || null,
          changed_by || null,
        ]);
        if (item.so_id) {
          await this._updateSOOutstanding(
            client,
            item.so_id,
            item.product_id,
            item.unit_id,
            item.qty,
          );
        }
      }
      await client.query("COMMIT");
      return do_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteDeliveryOrderById(do_id, deleted_by) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      // cek apakah ada baris DO yang sudah ditarik ST
      const checkReferenceToSTQuery = {
        text: `
          SELECT std.product_id, SUM(std.qty) AS used_qty
          FROM stock_transfer_detail std
          JOIN stock_transfer_header sth ON std.st_id = sth.st_id
          WHERE sth.do_id = $1
          GROUP BY std.product_id
          HAVING SUM(std.qty) > 0
        `,
        values: [do_id],
      };
      const lockedResult = await client.query(checkReferenceToSTQuery);
      if (lockedResult.rows.length > 0) {
        throw new InvariantError(
          "Delivery Order ini sudah ditarik oleh Stock Transfer sehingga tidak bisa dihapus",
        );
      }
      // kembalikan semua baris outstanding qty yang punya so_id
      const oldDetails = await client.query(
        `
        SELECT so_id, product_id, qty, unit_id FROM delivery_order_detail WHERE do_id = $1
        `,
        [do_id],
      );
      for (const old of oldDetails.rows) {
        if (old.so_id) {
          const baseQty = await this._calculateBaseUnitQty(
            client,
            old.product_id,
            old.unit_id,
            old.qty,
          );
          await client.query(
            `
          UPDATE sales_order_detail 
          SET outstanding_qty = outstanding_qty + $1
          WHERE so_id = $2 AND product_id = $3
          `,
            [baseQty, old.so_id, old.product_id],
          );
          await this._updateSOStatus(client, old.so_id);
        }
      }
      const result = await client.query(
        "DELETE FROM delivery_order_header WHERE do_id = $1",
        [do_id],
      );
      if (result.rowCount === 0)
        throw new NotFoundError("Data tidak ditemukan");
      // catat ke deletion_log untuk laporan Audit Trail
      await client.query(
        "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
        ["Delivery Order", do_id, deleted_by || "unknown"],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // update status header SO berdasarkan sisa outstanding_qty per line item
  async _updateSOStatus(client, so_id) {
    const checkPerLineItem = await client.query(
      "SELECT base_unit_qty, outstanding_qty FROM sales_order_detail WHERE so_id = $1",
      [so_id],
    );
    const rows = checkPerLineItem.rows;
    const closed = rows.every((row) => parseFloat(row.outstanding_qty) === 0);
    const pending = rows.every(
      (row) =>
        parseFloat(row.outstanding_qty) === parseFloat(row.base_unit_qty),
    );
    const newStatus = closed
      ? "closed"
      : pending
        ? "pending"
        : "partially ship";
    await client.query(
      "UPDATE sales_order_header SET status = $1 WHERE so_id = $2",
      [newStatus, so_id],
    );
  }
  // kurangi outstanding_qty SO (tidak boleh minus karena batch fisik kadang melebihi sisa outstanding qty) + update status header SO
  async _updateSOOutstanding(client, so_id, product_id, unit_id, qty) {
    const baseQty = await this._calculateBaseUnitQty(
      client,
      product_id,
      unit_id,
      qty,
    );
    await client.query(
      `
      UPDATE sales_order_detail SET outstanding_qty = CASE 
        WHEN outstanding_qty - $1 < 0 THEN 0
        ELSE outstanding_qty - $1
      END
      WHERE so_id = $2 AND product_id = $3
      `,
      [baseQty, so_id, product_id],
    );
    await this._updateSOStatus(client, so_id);
  }
}

module.exports = DeliveryOrdersService;
