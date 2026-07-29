/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // Master Data: tambah created_by, updated_at, changed_by
  const masterDataTables = [
    "category",
    "brand",
    "unit",
    "location",
    "customer",
    "supplier",
    "product",
    "unit_conversion",
    "material_info_record",
  ];
  masterDataTables.forEach((table) => {
    pgm.addColumn(table, {
      created_by: {
        type: "TEXT",
      },
      updated_at: {
        type: "TIMESTAMPTZ",
      },
      changed_by: {
        type: "TEXT",
      },
    });
  });

  // Transaksi (header): tambah created_by, updated_at, changed_by (created_at sudah ada semua)
  const transactionHeaderTables = [
    "purchase_order_header",
    "goods_receipt_header",
    "freight_header",
    "sales_order_header",
    "delivery_order_header",
    "stock_transfer_header",
  ];
  transactionHeaderTables.forEach((table) => {
    pgm.addColumn(table, {
      created_by: {
        type: "TEXT",
      },
      updated_at: {
        type: "TIMESTAMPTZ",
      },
      changed_by: {
        type: "TEXT",
      },
    });
  });

  // PR header: created_at + updated_at sudah ada, cuma perlu tambah created_by + changed_by
  pgm.addColumn("purchase_requisition_header", {
    created_by: {
      type: "TEXT",
    },
    changed_by: {
      type: "TEXT",
    },
  });

  // Adjustment header: created_at + created_by sudah ada, cuma perlu tambah updated_at + changed_by
  pgm.addColumn("adjustment_header", {
    updated_at: {
      type: "TIMESTAMPTZ",
    },
    changed_by: {
      type: "TEXT",
    },
  });

  // IV header: khusus, cuma tambah created_by (tanpa updated_at/changed_by, sesuai keputusan)
  pgm.addColumn("invoice_verification_header", {
    created_by: {
      type: "TEXT",
    },
  });

  // Transaksi (detail): semua cuma tambah created_by + created_at
  const detailTables = [
    "purchase_requisition_detail",
    "purchase_order_detail",
    "goods_receipt_detail",
    "freight_detail",
    "invoice_verification_detail",
    "sales_order_detail",
    "delivery_order_detail",
    "stock_transfer_detail",
    "adjustment_detail",
  ];
  detailTables.forEach((table) => {
    pgm.addColumn(table, {
      created_by: {
        type: "TEXT",
      },
      created_at: {
        type: "TIMESTAMPTZ",
      },
    });
  });

  // Ganti tipe data volume di unit_conversion dari INT ke NUMERIC(10,2) ===
  pgm.alterColumn("unit_conversion", "volume", {
    type: "NUMERIC(10, 2)",
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.alterColumn("unit_conversion", "volume", {
    type: "INT",
  });

  const detailTables = [
    "purchase_requisition_detail",
    "purchase_order_detail",
    "goods_receipt_detail",
    "freight_detail",
    "invoice_verification_detail",
    "sales_order_detail",
    "delivery_order_detail",
    "stock_transfer_detail",
    "adjustment_detail",
  ];
  detailTables.forEach((table) => {
    pgm.dropColumn(table, ["created_at", "created_by"]);
  });

  pgm.dropColumn("invoice_verification_header", "created_by");

  pgm.dropColumn("adjustment_header", ["updated_at", "changed_by"]);

  pgm.dropColumn("purchase_requisition_header", ["created_by", "changed_by"]);

  const transactionHeaderTables = [
    "purchase_order_header",
    "goods_receipt_header",
    "freight_header",
    "sales_order_header",
    "delivery_order_header",
    "stock_transfer_header",
  ];
  transactionHeaderTables.forEach((table) => {
    pgm.dropColumn(table, ["created_by", "updated_at", "changed_by"]);
  });

  const masterDataTables = [
    "category",
    "brand",
    "unit",
    "location",
    "customer",
    "supplier",
    "product",
    "unit_conversion",
    "material_info_record",
  ];
  masterDataTables.forEach((table) => {
    pgm.dropColumn(table, ["created_by", "updated_at", "changed_by"]);
  });
};
