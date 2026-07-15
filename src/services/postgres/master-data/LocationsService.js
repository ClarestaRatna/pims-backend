const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");
class LocationsService {
  constructor() {
    this._pool = new Pool();
  }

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

  async addLocations({ location_name, address, contact_person, phone }) {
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
      text: "INSERT INTO location (location_id, location_name, address, contact_person, phone, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING location_id",
      values: [
        location_id,
        location_name,
        address,
        contact_person,
        phone,
        true,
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

  // lokasi aktif digunakan saat masih ada stok di lokasi (onHandStock > 0) dan masih ada transaksi gantung sebagai tujuan pengiriman (PO) atau asal pengambilan barang (DO) belum selesai
  async checkLocationInActiveTransactions(location_id) {
    const query = {
      text: `
        SELECT DISTINCT 'Stock' as source FROM stock_summary
        WHERE location_id = $1 AND on_hand_stock > 0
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
        JOIN delivery_order_header doh ON  sth.do_id = doh.do_id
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
      // update status inactive ke active tanpa pengecekan, atau ke inactive saat tidak ada transaksi aktif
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
    const { location_name, address, contact_person, phone } = payload;
    await this.verifyUpdatedNewName(location_id, location_name);
    const query = {
      text: "UPDATE location SET location_name = $1, address = $2, contact_person = $3, phone = $4 WHERE location_id = $5 RETURNING location_id",
      values: [location_name, address, contact_person, phone, location_id],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}
module.exports = LocationsService;
