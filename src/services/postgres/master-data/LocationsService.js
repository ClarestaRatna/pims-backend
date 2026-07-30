const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class LocationsService {
  constructor() {
    this._pool = new Pool();
  }
  // cegah duplikasi nama lokasi di daftar saat menambah data
  async verifyNewName(location_name) {
    const query = {
      text: "SELECT location_name FROM location WHERE LOWER(location_name) = LOWER($1)",
      values: [location_name],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal menambahkan lokasi. Nama lokasi sudah tersedia",
      );
    }
  }
  // cegah duplikasi nama lokasi di daftar setelah mengubah nama
  async verifyUpdatedNewName(location_id, location_name) {
    const query = {
      text: "SELECT location_name FROM location WHERE LOWER(location_name) = LOWER($1) AND location_id != $2",
      values: [location_name, location_id],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal mengubah lokasi. Nama lokasi sudah digunakan",
      );
    }
  }

  async addLocations({
    location_name,
    address,
    contact_person,
    phone,
    created_by,
  }) {
    await this.verifyNewName(location_name);
    const queryGetLastId = {
      text: `SELECT location_id FROM location ORDER BY location_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0]
      ? resultLastID.rows[0].location_id
      : null;
    const location_id = generateID(lastID, "LOC");

    const query = {
      text: "INSERT INTO location (location_id, location_name, address, contact_person, phone, status,created_by) VALUES ($1, $2, $3, $4, $5, $6,$7) RETURNING location_id",
      values: [
        location_id,
        location_name,
        address,
        contact_person,
        phone,
        true,
        created_by || null,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].location_id) {
      throw new InvariantError("Lokasi gagal ditambahkan");
    }
    return result.rows[0].location_id;
  }

  async getLocations(q, active_only) {
    const query = {
      text: `
          SELECT * FROM location 
          WHERE (($1::text IS NULL OR location_id ILIKE '%' || $1 || '%')
          OR ($1::text IS NULL OR location_name ILIKE '%' || $1 || '%'))
          AND ($2::boolean IS NULL OR status = $2)
          ORDER BY location_id ASC
        `,
      values: [q || null, active_only ?? null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async getLocationById(location_id) {
    const query = {
      text: "SELECT * FROM location WHERE location_id = $1",
      values: [location_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  /*lokasi tidak bisa dinonaktifkan jika salah satu masih memenuhi:
  - masih ada stok fisik di lokasi (GR + ST + SA)
  - ada GR di lokasi yang PO nya belum selesai
  - ada DO di lokasi yang SO nya belum selesai
  - ada ST yang masih terkait DO dengan SO belum selesai
  */
  async checkLocationInActiveTransactions(location_id) {
    const query = {
      text: `
        WITH stock_calc AS (
          SELECT COALESCE(SUM(
            CASE WHEN src = 'gr_in' THEN qty
                 WHEN src = 'st_in' THEN qty
                 WHEN src = 'st_out' THEN -qty
                 WHEN src = 'sa_in' THEN qty
                 WHEN src = 'sa_out' THEN -qty
                 ELSE 0 END
          ), 0) AS total_stock
          FROM (
            SELECT 'gr_in' AS src, grd.qty
            FROM goods_receipt_detail grd
            JOIN goods_receipt_header grh ON grd.gr_id = grh.gr_id
            WHERE grh.location_id = $1

            UNION ALL

            SELECT 'st_in' AS src, std.qty
            FROM stock_transfer_detail std
            JOIN stock_transfer_header sth ON std.st_id = sth.st_id
            WHERE sth.to_loc_id = $1

            UNION ALL

            SELECT 'st_out' AS src, std.qty
            FROM stock_transfer_detail std
            JOIN stock_transfer_header sth ON std.st_id = sth.st_id
            WHERE sth.from_loc_id = $1

            UNION ALL

            SELECT 'sa_in' AS src, sad.qty_change AS qty
            FROM adjustment_detail sad
            JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
            WHERE sah.location_id = $1 AND sad.qty_change > 0

            UNION ALL

            SELECT 'sa_out' AS src, ABS(sad.qty_change) AS qty
            FROM adjustment_detail sad
            JOIN adjustment_header sah ON sad.adj_id = sah.adj_id
            WHERE sah.location_id = $1 AND sad.qty_change < 0
          ) movements
        )
        SELECT 'Stock' as source FROM stock_calc WHERE total_stock > 0
        UNION ALL
        SELECT DISTINCT 'GR' as source FROM goods_receipt_header grh
        JOIN goods_receipt_detail grd ON grh.gr_id = grd.gr_id
        JOIN purchase_order_header poh ON grd.po_id = poh.po_id
        WHERE grh.location_id = $1 AND poh.status IN ('open', 'partially received')
        UNION ALL
        SELECT DISTINCT 'DO' as source FROM delivery_order_header doh 
        JOIN delivery_order_detail dod ON doh.do_id = dod.do_id
        JOIN sales_order_header soh ON dod.so_id = soh.so_id
        WHERE doh.location_id = $1 AND soh.status IN ('pending', 'partially ship')
        UNION ALL
        SELECT DISTINCT 'ST' as source FROM stock_transfer_header sth
        JOIN stock_transfer_detail std ON sth.st_id = std.st_id
        JOIN delivery_order_header doh ON sth.do_id = doh.do_id
        JOIN delivery_order_detail dod ON doh.do_id = dod.do_id
        JOIN sales_order_header soh ON dod.so_id = soh.so_id
        WHERE (sth.from_loc_id = $1 OR sth.to_loc_id = $1) AND soh.status IN ('pending', 'partially ship');
      `,
      values: [location_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  async updateLocationStatus(location_id) {
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const currentStatus = {
        text: "SELECT status FROM location WHERE location_id = $1",
        values: [location_id],
      };
      const currentResult = await client.query(currentStatus);
      if (!currentResult.rowCount) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      const isStatusCurrentlyActive = currentResult.rows[0].status;
      if (isStatusCurrentlyActive) {
        const isActive =
          await this.checkLocationInActiveTransactions(location_id);
        if (isActive.length > 0) {
          const message = isActive.map((u) => u.source).join(", ");
          throw new InvariantError(
            `Lokasi masih memiliki transaksi ${message} berjalan sehingga tidak bisa dinonaktifkan`,
          );
        }
      }
      // update status inactive ke active tanpa pengecekan, tapi dari active ke inactive perlu dicek transaksi aktif
      const query = {
        text: `UPDATE location SET status = NOT status WHERE location_id = $1 RETURNING status`,
        values: [location_id],
      };
      const result = await client.query(query);
      if (!result.rowCount) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      await client.query("COMMIT");
      return result.rows[0].status;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async editLocationById(location_id, payload) {
    const { location_name, address, contact_person, phone, changed_by } =
      payload;
    await this.verifyUpdatedNewName(location_id, location_name);
    const query = {
      text: "UPDATE location SET location_name = $1, address = $2, contact_person = $3, phone = $4, updated_at = NOW(), changed_by = $5 WHERE location_id = $6 RETURNING location_id",
      values: [
        location_name,
        address,
        contact_person,
        phone,
        changed_by || null,
        location_id,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = LocationsService;
