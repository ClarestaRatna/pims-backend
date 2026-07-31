const { Pool } = require("pg");

// Audit Trail cukup membaca header karena setiap ada aksi edit, otomatis menangkap perubahan updated_at di header, sehingga meski detail berubah, header tetap mengetahui perubahan lewat perubahan pada updated_at (service)

class AuditTrailService {
  constructor() {
    this._pool = new Pool();
  }

  async getAuditTrail({ from, to, entity_type, actor }) {
    const query = {
      text: `
        SELECT * FROM (
          -- << Master Data >>
          -- Category
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Category' AS entity_type, category_id::text AS entity_id, created_by AS actor, 'Save' AS action FROM category WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Category' AS entity_type, category_id::text AS entity_id, changed_by AS actor, 'Edit' AS action FROM category WHERE updated_at IS NOT NULL

          UNION ALL

          -- Brand
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Brand' AS entity_type, brand_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM brand WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Brand' AS entity_type, brand_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM brand WHERE updated_at IS NOT NULL

          UNION ALL

          -- Unit
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Unit' AS entity_type, unit_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM unit WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Unit' AS entity_type, unit_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM unit WHERE updated_at IS NOT NULL

          UNION ALL

          -- Location
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Location' AS entity_type, location_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM location WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Location' AS entity_type, location_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM location WHERE updated_at IS NOT NULL

          UNION  ALL

          -- Customer
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Customer' AS entity_type, cust_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM customer WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Customer' AS entity_type, cust_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM customer WHERE updated_at IS NOT NULL

          UNION ALL

          -- Supplier
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Supplier' AS entity_type, supplier_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM supplier WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Supplier' AS entity_type, supplier_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM supplier WHERE updated_at IS NOT NULL

          UNION ALL

          -- Product
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Product' AS entity_type, product_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM product WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Product' AS entity_type, product_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM product WHERE updated_at IS NOT NULL

          UNION ALL

          -- Unit Conversion
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Unit Conversion' AS entity_type, conversion_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM unit_conversion WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Unit Conversion' AS entity_type, conversion_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM unit_conversion WHERE updated_at IS NOT NULL

          UNION ALL

          -- Material Info Record
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Material Info Record' AS entity_type, info_record_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM material_info_record WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Material Info Record' AS entity_type, info_record_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM material_info_record WHERE updated_at IS NOT NULL

          UNION ALL

          -- << Transactions >>
          -- Purchase Requisition
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Purchase Requisition' AS entity_type, pr_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM purchase_requisition_header WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Purchase Requisition' AS entity_type, pr_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM purchase_requisition_header WHERE updated_at IS NOT NULL

          UNION ALL

          -- Purchase Order
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Purchase Order' AS entity_type, po_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM purchase_order_header WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Purchase Order' AS entity_type, po_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM purchase_order_header WHERE updated_at IS NOT NULL

          UNION ALL

          -- Goods Receipt
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Goods Receipt' AS entity_type, gr_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM goods_receipt_header WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Goods Receipt' AS entity_type, gr_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM goods_receipt_header WHERE updated_at IS NOT NULL

          UNION ALL

          -- Freight (tidak ada fungsi edit)
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Freight' AS entity_type, freight_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM freight_header WHERE created_at IS NOT NULL

          UNION ALL

          -- Invoice Verification (tidak ada fungsi edit)
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Invoice Verification' AS entity_type, iv_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM invoice_verification_header WHERE created_at IS NOT NULL

          UNION ALL

          -- Sales Order
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Sales Order' AS entity_type, so_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM sales_order_header WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Sales Order' AS entity_type, so_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM sales_order_header WHERE updated_at IS NOT NULL

          UNION ALL

          -- Delivery Order
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Delivery Order' AS entity_type, do_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM delivery_order_header WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Delivery Order' AS entity_type, do_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM delivery_order_header WHERE updated_at IS NOT NULL

          UNION ALL

          -- Stock Transfer
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Stock Transfer' AS entity_type, st_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM stock_transfer_header WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Stock Transfer' AS entity_type, st_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM stock_transfer_header WHERE updated_at IS NOT NULL

          UNION ALL

          -- Stock Adjustment
          SELECT TO_CHAR(created_at, 'YYYY-MM-DD') AS activity_date, 'Stock Adjustment' AS entity_type, adj_id::text AS entity_id, created_by AS actor, 'Save' AS action
          FROM adjustment_header WHERE created_at IS NOT NULL
          UNION ALL
          SELECT TO_CHAR(updated_at, 'YYYY-MM-DD') AS activity_date, 'Stock Adjustment' AS entity_type, adj_id::text AS entity_id, changed_by AS actor, 'Edit' AS action
          FROM adjustment_header WHERE updated_at IS NOT NULL

          UNION ALL
          -- << DELETE ACTION >>
          SELECT TO_CHAR(deleted_at, 'YYYY-MM-DD') AS activity_date, entity_type, entity_id, deleted_by AS actor, 'Delete' AS action
          FROM deletion_log
        ) audit_trail
        WHERE ($1::text IS NULL OR activity_date >= $1)
        AND ($2::text IS NULL OR activity_date <= $2)
        AND ($3::text IS NULL OR entity_type = $3)
        AND ($4::text IS NULL OR actor ILIKE '%' || $4 || '%')
        ORDER BY activity_date DESC
      `,
      values: [from || null, to || null, entity_type || null, actor || null],
    };
    const result = await this._pool.query(query);
    return result.rows;
  }

  // daftar filter master data dan transaksi di frontend
  async getEntityTypes() {
    return [
      "Category",
      "Brand",
      "Unit",
      "Location",
      "Customer",
      "Supplier",
      "Product",
      "Unit Conversion",
      "Material Info Record",
      "Purchase Requisition",
      "Purchase Order",
      "Goods Receipt",
      "Freight",
      "Invoice Verification",
      "Sales Order",
      "Delivery Order",
      "Stock Transfer",
      "Stock Adjustment",
    ];
  }
}

module.exports = AuditTrailService;
