const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class SuppliersService {
  constructor(infoRecordsService) {
    this._pool = new Pool();
    this._infoRecordsService = infoRecordsService;
  }
  // cegah duplikasi nama pemasok di daftar saat menambah data
  async verifyNewName(supplier_name) {
    const query = {
      text: "SELECT supplier_name FROM supplier WHERE LOWER(supplier_name) = LOWER($1)",
      values: [supplier_name],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal menambahkan pemasok. Nama pemasok sudah tersedia",
      );
    }
  }
  // cegah duplikasi nama pemasok di daftar setelah mengubah nama
  async verifyUpdatedNewName(supplier_id, supplier_name) {
    const query = {
      text: "SELECT supplier_name FROM supplier WHERE LOWER(supplier_name) = LOWER($1) AND supplier_id != $2",
      values: [supplier_name, supplier_id],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError(
        "Gagal mengubah pemasok. Nama pemasok sudah digunakan oleh pemasok lain",
      );
    }
  }

  async addSupplier({
    supplier_name,
    contact_person,
    phone,
    company_number,
    email,
    address,
    beneficiary_bank,
    account_number,
    beneficiary_name,
    bank_address,
    country,
    purchase_moq,
    lead_time_days,
  }) {
    await this.verifyNewName(supplier_name);
    const queryGetLastId = {
      text: `SELECT supplier_id FROM supplier ORDER BY supplier_id DESC LIMIT 1`,
    };
    const resultLastID = await this._pool.query(queryGetLastId);
    const lastID = resultLastID.rows[0]
      ? resultLastID.rows[0].supplier_id
      : null;
    const supplier_id = generateID(lastID, "SUPP");

    const query = {
      text: "INSERT INTO supplier (supplier_id, supplier_name, contact_person, phone, company_number, email, address, beneficiary_bank, account_number, beneficiary_name, bank_address, country, purchase_moq, lead_time_days, status) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING supplier_id",
      values: [
        supplier_id,
        supplier_name,
        contact_person,
        phone,
        company_number,
        email,
        address,
        beneficiary_bank,
        account_number,
        beneficiary_name,
        bank_address,
        country,
        purchase_moq,
        0,
        true,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rows[0].supplier_id) {
      throw new InvariantError("Pemasok gagal ditambahkan");
    }
    return result.rows[0].supplier_id;
  }

  async getSuppliers(q, active_only) {
    const query = {
      text: `
          SELECT * FROM supplier 
          WHERE (($1::text IS NULL OR supplier_id ILIKE '%' || $1 || '%')
          OR ($1::text IS NULL OR supplier_name ILIKE '%' || $1 || '%'))
          AND ($2::boolean IS NULL OR status = $2)
          ORDER BY supplier_id ASC
        `,
      values: [q || null, active_only ?? null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  // estimasi pembelian hingga penerimaan barang
  async getSupplierLeadTime(supplier_id) {
    const query = {
      text: `
        SELECT AVG(gr.gr_date - po.po_date) as avg_lead_time_days FROM
        goods_receipt_header gr JOIN
        purchase_order_header po ON
        gr.po_id = po.po_id
        WHERE po.supplier_id = $1 AND gr.gr_date IS NOT NULL
      `,
      values: [supplier_id],
    };
    const result = await this._pool.query(query);
    return Math.round(result.rows[0].avg_lead_time_days || 0); // bulatkan nilai ke bawah
  }
  async updateLeadTime(supplier_id) {
    const newTimeDays = await this.getSupplierLeadTime(supplier_id);
    const query = {
      text: `UPDATE supplier SET lead_time_days = $1 WHERE supplier_id = $2`,
      values: [newTimeDays, supplier_id],
    };
    await this._pool.query(query);
  }

  async getSupplierById(supplier_id) {
    const query = {
      text: "SELECT * FROM supplier WHERE supplier_id = $1",
      values: [supplier_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  /* supplier tidak bisa dinonaktifkan jika salah satu masih memenuhi:
  - ada PO yang masih open/partially received
  - ada GR di PO yang masih open/partially received
  - ada GR belum direferensikan IV
   */
  async checkSupplierInActiveTransactions(supplier_id) {
    const query = {
      text: `
        SELECT DISTINCT 'PO' as source FROM purchase_order_header
        WHERE supplier_id = $1 AND status IN ('open', 'partially received')
        UNION ALL
        SELECT DISTINCT 'GR' as source FROM goods_receipt_header grh
        JOIN goods_receipt_detail grd ON grh.gr_id = grd.gr_id
        JOIN purchase_order_header poh ON grd.po_id = poh.po_id
        WHERE grh.supplier_id = $1 AND poh.status IN ('open', 'partially received')
        UNION ALL
        SELECT DISTINCT 'IV' as source FROM goods_receipt_header grh
        JOIN goods_receipt_detail grd ON grh.gr_id = grd.gr_id
        WHERE grh.supplier_id = $1
        AND NOT EXISTS (
          SELECT 1 FROM invoice_verification_detail iv
          WHERE iv.gr_id = grd.gr_id AND iv.product_id = grd.product_id
        );
      `,
      values: [supplier_id],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }
  // update status: blokir saat ada transaksi aktif
  // jika update berhasil, MIF terkait ikut dinonaktifkan/diaktifkan
  async updateSupplierStatus(supplier_id) {
    const currentStatus = {
      text: "SELECT status FROM supplier WHERE supplier_id = $1",
      values: [supplier_id],
    };
    const currentResult = await this._pool.query(currentStatus);
    if (!currentResult.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    const isStatusCurrentlyActive = currentResult.rows[0].status;
    // pengecekan untuk status active ke inactive
    if (isStatusCurrentlyActive) {
      const isActive =
        await this.checkSupplierInActiveTransactions(supplier_id);
      if (isActive.length > 0) {
        const message = isActive.map((u) => u.source).join(", ");
        throw new InvariantError(
          `Supplier masih digunakan di transaksi ${message} yang belum selesai sehingga tidak bisa dinonaktifkan`,
        );
      }
    }
    // update status inactive ke active tanpa pengecekan, atau ke inactive saat tidak ada transaksi aktif
    const client = await this._pool.connect();
    try {
      await client.query("BEGIN");
      const query = {
        text: `UPDATE supplier SET status = NOT status WHERE supplier_id = $1 RETURNING status`,
        values: [supplier_id],
      };
      const result = await client.query(query);
      if (!result.rowCount) {
        throw new NotFoundError("Data tidak ditemukan");
      }
      // cascading: status MIF ikut menyesuaikan (nonaktif/aktif) sesuai status supplier
      const newStatus = result.rows[0].status;
      await this._infoRecordsService.updateStatusByParent(
        client,
        "supplier",
        supplier_id,
        newStatus,
      );
      await client.query("COMMIT");
      return newStatus;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async editSupplierById(supplier_id, payload) {
    const {
      supplier_name,
      contact_person,
      phone,
      company_number,
      email,
      address,
      beneficiary_bank,
      account_number,
      beneficiary_name,
      bank_address,
      country,
      purchase_moq,
    } = payload;
    await this.verifyUpdatedNewName(supplier_id, supplier_name);
    const query = {
      text: "UPDATE supplier SET supplier_name = $1, contact_person = $2, phone = $3, company_number = $4, email = $5, address = $6, beneficiary_bank = $7, account_number = $8, beneficiary_name = $9, bank_address = $10, country = $11, purchase_moq = $12 WHERE supplier_id = $13 RETURNING supplier_id",
      values: [
        supplier_name,
        contact_person,
        phone,
        company_number,
        email,
        address,
        beneficiary_bank,
        account_number,
        beneficiary_name,
        bank_address,
        country,
        purchase_moq,
        supplier_id,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = SuppliersService;
