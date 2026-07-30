const { Pool } = require("pg");
const generateID = require("../../../utils/autoGenerateID");
const InvariantError = require("../../../exceptions/InvariantError");
const NotFoundError = require("../../../exceptions/NotFoundError");

class InfoRecordsService {
  constructor() {
    this._pool = new Pool();
  }
  async addInfoRecord({
    supplier_id,
    product_id,
    supplier_product_code,
    supplier_product_name,
    status,
    created_by,
  }) {
    try {
      // cek ketersediaan info record dengan duplikasi pasangan product & supplier
      const checkedAvailable = {
        text: "SELECT info_record_id FROM material_info_record WHERE supplier_id = $1 AND product_id = $2",
        values: [supplier_id, product_id],
      };
      const checkedResult = await this._pool.query(checkedAvailable);
      if (checkedResult.rowCount > 0) {
        throw new InvariantError(
          "Nama referensi untuk pemasok dan produk ini sudah ada",
        );
      }

      const queryGetLastId = {
        text: `SELECT info_record_id FROM material_info_record ORDER BY info_record_id DESC LIMIT 1`,
      };
      const resultLastID = await this._pool.query(queryGetLastId);
      const lastID = resultLastID.rows[0]
        ? resultLastID.rows[0].info_record_id
        : null;
      const info_record_id = generateID(lastID, "MIF");

      const query = {
        text: "INSERT INTO material_info_record (info_record_id, supplier_id, product_id, supplier_product_code, supplier_product_name,status,created_by) VALUES ($1, $2, $3, $4, $5, $6,$7) RETURNING info_record_id",
        values: [
          info_record_id,
          supplier_id,
          product_id,
          supplier_product_code,
          supplier_product_name,
          true,
          created_by || null,
        ],
      };
      const result = await this._pool.query(query);
      if (!result.rows[0].info_record_id) {
        throw new InvariantError("Info Record gagal ditambahkan");
      }
      return result.rows[0].info_record_id;
    } catch (error) {
      console.error(error.message);
      throw error;
    }
  }

  async getInfoRecords(info_record_id, supplier_id, product_id, active_only) {
    try {
      const query = {
        text: `
        SELECT 
          mif.info_record_id,
          mif.supplier_id,
          s.supplier_name,
          mif.product_id,
          p.full_description,
          mif.supplier_product_code,
          mif.supplier_product_name,
          mif.status,
          mif.created_at,
          CASE WHEN (
            SELECT COUNT(*) FROM purchase_order_header poh
            JOIN purchase_order_detail pod ON pod.po_id = poh.po_id
            WHERE poh.supplier_id = mif.supplier_id AND pod.product_id = mif.product_id
          ) > 0 THEN true ELSE false END AS is_used
        FROM material_info_record mif
        LEFT JOIN supplier s ON mif.supplier_id = s.supplier_id
        LEFT JOIN product p ON mif.product_id = p.product_id
        WHERE (($1::text IS NULL OR mif.info_record_id ILIKE '%' || $1 || '%')
        AND ($2::text IS NULL OR mif.supplier_id ILIKE '%' || $2 || '%')
        AND ($3::text IS NULL OR mif.product_id ILIKE '%' || $3 || '%'))
        AND ($4::boolean IS NULL OR mif.status = $4)
        ORDER BY mif.info_record_id
      `,
        values: [
          info_record_id || null,
          supplier_id || null,
          product_id || null,
          active_only ?? null,
        ],
      };
      const result = await this._pool.query(query);
      return result.rows;
    } catch (error) {
      console.error(error.message);
      throw error;
    }
  }

  async getInfoRecordById(info_record_id) {
    const query = {
      text: "SELECT * FROM material_info_record WHERE info_record_id = $1",
      values: [info_record_id],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }

  // status MIF berubah mengikuti status induk (supplier/product)
  // semua MIF milik induk ikut dinonaktifkan saat dinonaktifkan
  // MIF ikut aktif hanya jika mitra pasangannya juga aktif
  async updateStatusByParent(client, parent, parentId, status) {
    if (!["supplier", "product"].includes(parent)) {
      throw new InvariantError("Parent tidak valid");
    }
    const parentColumn = parent === "supplier" ? "supplier_id" : "product_id"; // menentukan kolom di MIF yang menjadi induk
    const partnerTable = parent === "supplier" ? "product" : "supplier"; // menentukan tabel yang jadi mitra
    const partnerColumn = parent === "supplier" ? "product_id" : "supplier_id"; // menentukan kolom ID di tabel mitra untuk dicocokan dengan ID di tabel MIF
    if (status === false) {
      // nonaktifkan MIF saat induk dinonaktifkan
      await client.query(
        `UPDATE material_info_record SET status = false WHERE ${parentColumn} = $1`,
        [parentId],
      );
    } else {
      // aktifkan MIF saat mitra juga aktif
      await client.query(
        `
        UPDATE material_info_record mif
        SET status = true
        FROM ${partnerTable} partner
        WHERE mif.${parentColumn} = $1
        AND mif.${partnerColumn} = partner.${partnerColumn}
        AND partner.status = true
      `,
        [parentId],
      );
    }
  }

  async editInfoRecordById(
    info_record_id,
    { supplier_product_code, supplier_product_name, changed_by },
  ) {
    const checkQuery = {
      text: `
        SELECT (
          SELECT COUNT(*) FROM purchase_order_header poh
          JOIN purchase_order_detail pod ON pod.po_id = poh.po_id
          WHERE poh.supplier_id = mif.supplier_id AND pod.product_id = mif.product_id
        ) AS usage_count
        FROM material_info_record mif
        WHERE mif.info_record_id = $1
      `,
      values: [info_record_id],
    };
    const checkResult = await this._pool.query(checkQuery);
    if (!checkResult.rows.length) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    if (parseInt(checkResult.rows[0].usage_count) > 0) {
      throw new InvariantError(
        "Material Info Record sudah dipakai di Purchase Order",
      );
    }
    const query = {
      text: "UPDATE material_info_record SET supplier_product_code = $1, supplier_product_name = $2, updated_at = NOW(), changed_by = $3 WHERE info_record_id = $4 RETURNING info_record_id",
      values: [
        supplier_product_code,
        supplier_product_name,
        changed_by || null,
        info_record_id,
      ],
    };
    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError("Data tidak ditemukan");
    }
    return result.rows[0];
  }
}

module.exports = InfoRecordsService;
