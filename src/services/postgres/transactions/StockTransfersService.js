const { Pool } = require("pg");
const {
  generateTransactionID,
  convertedMonth,
} = require("../../../utils/autoGenerateTransactionID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class StockTransfersService {
  constructor() {
    this._pool = new Pool();
  }

  // ST selalu base unit, jadi unit_id yang dikirimkan harus base unit dari tabel product
  async _validateBaseUnit(client, product_id, unit_id) {
    const queryProduct = {
      text: "SELECT unit_id FROM product WHERE product_id = $1",
      values: [product_id],
    };
    const result = await client.query(queryProduct);
    if (!result.rows.length) {
      throw new InvariantError(`Produk ${product_id} tidak ditemukan`);
    }
    if (result.rows[0].unit_id !== unit_id) {
      throw new InvariantError(
        `Unit untuk produk ${product_id} harus base unit (${result.rows[0].unit_id})`,
      );
    }
  }

  // total qty produk ini yang sudah dipakai di ST lain dalam DO yg sama
  // excludeStId <- st dikecualikan
  async _getUsedQty(client, do_detail_id, excludeStId = null) {
    const queryUsed = {
      text: `
      SELECT SUM(std.qty) AS used_qty
      FROM stock_transfer_detail std
      WHERE std.do_detail_id = $1
      ${excludeStId ? "AND std.st_id != $2" : ""}
    `,
      values: excludeStId ? [do_detail_id, excludeStId] : [do_detail_id],
    };
    const result = await client.query(queryUsed);
    return Number(result.rows[0].used_qty); // null -> 0 otomatis
  }

  // validasi qty, base unit, dan ketersediaan sisa qty di DO untuk tiap item ST
  async _validateDetails(client, do_id, details, excludeStId = null) {
    for (const item of details) {
      if (!item.qty || Number(item.qty) <= 0) {
        throw new InvariantError(
          `Qty untuk produk ${item.product_id} harus lebih dari 0`,
        );
      }
      await this._validateBaseUnit(client, item.product_id, item.unit_id);

      const queryDoDetail = {
        text: "SELECT total FROM delivery_order_detail WHERE do_detail_id = $1 AND do_id = $2 AND product_id = $3",
        values: [item.do_detail_id, do_id, item.product_id],
      };
      const doDetailResult = await client.query(queryDoDetail);
      if (!doDetailResult.rows.length) {
        throw new InvariantError(
          `Baris Delivery Order ${item.do_detail_id} untuk produk ${item.product_id} tidak ditemukan`,
        );
      }
      const doQty = Number(doDetailResult.rows[0].total);
      const usedQty = await this._getUsedQty(
        client,
        item.do_detail_id,
        excludeStId,
      );
      const remaining = doQty - usedQty;
      if (Number(item.qty) > remaining) {
        throw new InvariantError(
          `Qty untuk produk ${item.product_id} melebihi sisa yang tersedia di Delivery Order (${remaining})`,
        );
      }
    }
  }

  async addStockTransfer({
    do_id,
    transfer_date,
    from_loc_id,
    to_loc_id,
    description,
    details,
    created_by,
  }) {
    const date = new Date(transfer_date);
    const month = convertedMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const queryGetLastId = {
      text: "SELECT st_id FROM stock_transfer_header WHERE st_id LIKE $1 ORDER BY st_id DESC LIMIT 1",
      values: [`%/JNJ/ST/${month}/${year}`],
    };
    const resultDate = await this._pool.query(queryGetLastId);
    const lastID = resultDate.rows[0] ? resultDate.rows[0].st_id : null;
    const st_id = generateTransactionID(lastID, "ST", transfer_date);

    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const queryDoCheck = {
        text: "SELECT do_id FROM delivery_order_header WHERE do_id = $1 FOR UPDATE",
        values: [do_id],
      };
      const doCheck = await client.query(queryDoCheck);
      if (!doCheck.rows.length) {
        throw new NotFoundError("Delivery Order tidak ditemukan");
      }

      await this._validateDetails(client, do_id, details);

      const queryHeader = {
        text: "INSERT INTO stock_transfer_header(st_id, do_id, transfer_date, from_loc_id, to_loc_id, description, created_by) VALUES($1, $2, $3, $4, $5, $6, $7)",
        values: [
          st_id,
          do_id,
          transfer_date,
          from_loc_id,
          to_loc_id,
          description || null,
          created_by || null,
        ],
      };
      await client.query(queryHeader);

      const queryDetail = {
        text: "INSERT INTO stock_transfer_detail(st_id, product_id, qty, unit_id, do_detail_id, created_by, created_at) VALUES($1, $2, $3, $4, $5, $6, NOW())",
      };
      for (const item of details) {
        await client.query(queryDetail, [
          st_id,
          item.product_id,
          item.qty,
          item.unit_id,
          item.do_detail_id,
          created_by || null,
        ]);
      }
      await client.query("COMMIT");
      return st_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getStockTransfers(st_id, transfer_date, do_id) {
    const query = {
      text: `
        SELECT h.st_id, TO_CHAR(h.transfer_date, 'YYYY-MM-DD') AS transfer_date, h.do_id, h.from_loc_id, fl.location_name AS from_loc_name, h.to_loc_id, tl.location_name AS to_loc_name, h.description, h.created_at,
          json_agg(
            json_build_object(
              'product_id', d.product_id,
              'category_name', c.category_name,
              'product_name', p.full_description,
              'qty', d.qty,
              'unit_id', d.unit_id,
              'unit_name', u.unit_name
            )
          ) AS details
        FROM stock_transfer_header h
        LEFT JOIN location fl ON h.from_loc_id = fl.location_id
        LEFT JOIN location tl ON h.to_loc_id = tl.location_id
        LEFT JOIN stock_transfer_detail d ON h.st_id = d.st_id
        LEFT JOIN product p ON d.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        LEFT JOIN unit u ON d.unit_id = u.unit_id
        WHERE ($1::text IS NULL OR h.st_id ILIKE $1 || '%')
        AND ($2::date IS NULL OR h.transfer_date = $2)
        AND ($3::text IS NULL OR h.do_id = $3)
        GROUP BY h.st_id, TO_CHAR(h.transfer_date, 'YYYY-MM-DD'), h.do_id, h.from_loc_id, fl.location_name, h.to_loc_id, tl.location_name, h.description, h.created_at
        ORDER BY h.created_at ASC
      `,
      values: [st_id || null, transfer_date || null, do_id || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getStockTransferById(st_id) {
    const query = {
      text: `
          SELECT h.st_id, TO_CHAR(h.transfer_date, 'YYYY-MM-DD') AS transfer_date, h.do_id, h.from_loc_id, fl.location_name AS from_loc_name,
            h.to_loc_id, tl.location_name AS to_loc_name, h.description, h.created_at,
            json_agg(
              json_build_object(
                'product_id', d.product_id,
                'do_detail_id', d.do_detail_id,
                'category_name', c.category_name,
                'product_name', p.full_description,
                'qty', d.qty,
                'unit_id', d.unit_id,
                'unit_name', u.unit_name,
                'do_total_qty', dod.total - COALESCE((
                  SELECT SUM(std2.qty)
                  FROM stock_transfer_detail std2
                  WHERE std2.do_detail_id = d.do_detail_id
                  AND std2.st_id != h.st_id
                ), 0)
              )
            ) AS details
          FROM stock_transfer_header h
          LEFT JOIN location fl ON h.from_loc_id = fl.location_id
          LEFT JOIN location tl ON h.to_loc_id = tl.location_id
          LEFT JOIN stock_transfer_detail d ON h.st_id = d.st_id
          LEFT JOIN product p ON d.product_id = p.product_id
          LEFT JOIN category c ON p.category_id = c.category_id
          LEFT JOIN unit u ON d.unit_id = u.unit_id
          LEFT JOIN delivery_order_detail dod ON dod.do_detail_id = d.do_detail_id
          WHERE h.st_id = $1
          GROUP BY h.st_id, TO_CHAR(h.transfer_date, 'YYYY-MM-DD'), h.do_id, h.from_loc_id, fl.location_name, h.to_loc_id, tl.location_name, h.description, h.created_at
        `,
      values: [st_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  async editStockTransferById(
    st_id,
    { transfer_date, from_loc_id, to_loc_id, description, details, changed_by },
  ) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const queryCheckedHeader = {
        text: "SELECT do_id FROM stock_transfer_header WHERE st_id = $1 FOR UPDATE",
        values: [st_id],
      };
      const checkedHeader = await client.query(queryCheckedHeader);
      if (!checkedHeader.rows.length) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      const { do_id } = checkedHeader.rows[0];

      // do_id tidak diizinkan diganti di payload PUT (sesuai schema), validasi qty
      // mengecualikan qty yang sudah dipakai ST ini sendiri sebelum diubah
      await this._validateDetails(client, do_id, details, st_id);

      const queryHeader = {
        text: "UPDATE stock_transfer_header SET transfer_date = $1, from_loc_id = $2, to_loc_id = $3, description = $4, updated_at = NOW(), changed_by = $5 WHERE st_id = $6",
        values: [
          transfer_date,
          from_loc_id,
          to_loc_id,
          description || null,
          changed_by || null,
          st_id,
        ],
      };
      await client.query(queryHeader);

      const queryDelete = {
        text: "DELETE FROM stock_transfer_detail WHERE st_id = $1",
        values: [st_id],
      };
      await client.query(queryDelete);

      const queryDetail = {
        text: "INSERT INTO stock_transfer_detail(st_id, product_id, qty, unit_id, do_detail_id, created_by, created_at) VALUES($1, $2, $3, $4, $5, $6, NOW())",
      };
      for (const item of details) {
        await client.query(queryDetail, [
          st_id,
          item.product_id,
          item.qty,
          item.unit_id,
          item.do_detail_id,
          changed_by || null,
        ]);
      }
      await client.query("COMMIT");
      return st_id;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  // sisa qty DO otomatis terhitung ulang karena getDOAvailableItemsForST baca langsung stock_transfer_detail
  async deleteStockTransferById(st_id, deleted_by) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const queryDelete = {
        text: "DELETE FROM stock_transfer_header WHERE st_id = $1",
        values: [st_id],
      };
      const result = await client.query(queryDelete);
      if (result.rowCount === 0) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // catat ke deletion_log untuk laporan Audit Trail
      await client.query(
        "INSERT INTO deletion_log(entity_type, entity_id, deleted_by) VALUES($1, $2, $3)",
        ["Stock Transfer", st_id, deleted_by || "unknown"],
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // item DO yang masih tersisa (belum sepenuhnya ditarik ST manapun), buat dipilih sebagai referensi ST
  async getDOAvailableItemsForST(do_id) {
    const query = {
      text: `
      SELECT
        d.do_detail_id, d.product_id, p.full_description, c.category_name,
        d.qty, d.unit_id, u.unit_name,
        (d.total - COALESCE(used.qty, 0)) AS total
      FROM delivery_order_detail d
      JOIN product p ON d.product_id = p.product_id
      JOIN category c ON p.category_id = c.category_id
      JOIN unit u ON d.unit_id = u.unit_id
      LEFT JOIN (
        SELECT std.do_detail_id, SUM(std.qty) AS qty
        FROM stock_transfer_detail std
        WHERE std.do_detail_id IS NOT NULL
        GROUP BY std.do_detail_id
      ) used ON used.do_detail_id = d.do_detail_id
      WHERE d.do_id = $1
      AND (d.total - COALESCE(used.qty, 0)) > 0
      ORDER BY d.do_detail_id
    `,
      values: [do_id],
    };
    const result = await this._pool.query(query);
    return result.rows.map((row) => ({
      ...row,
      qty: parseFloat(row.qty),
      total: parseFloat(row.total),
    }));
  }

  // dipakai untuk filter dropdown referensi DO di ST (DO yang sudah ditarik habis tidak muncul)
  async getAvailableDOIds() {
    const query = {
      text: `
      SELECT DISTINCT d.do_id
      FROM delivery_order_detail d
      LEFT JOIN (
        SELECT std.do_detail_id, SUM(std.qty) AS qty
        FROM stock_transfer_detail std
        WHERE std.do_detail_id IS NOT NULL
        GROUP BY std.do_detail_id
      ) used ON used.do_detail_id = d.do_detail_id
      WHERE (d.total - COALESCE(used.qty, 0)) > 0
      ORDER BY d.do_id
    `,
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
}

module.exports = StockTransfersService;
