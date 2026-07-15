/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // hapus kolom block_stock, available_stock, on_po dari tabel stock_summary
  pgm.dropColumn("stock_summary", "block_stock");
  pgm.dropColumn("stock_summary", "available_stock");
  pgm.dropColumn("stock_summary", "on_po");

  // hapus tabel inventory_ledger
  pgm.dropTable("inventory_ledger");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.addColumn("stock_summary", {
    block_stock: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
    available_stock: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
    on_po: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
  });
  pgm.createTable("inventory_ledger", {
    ledger_id: {
      type: "SERIAL",
      primaryKey: true,
    },
    category_id: {
      type: "VARCHAR(10)",
    },
    product_id: {
      type: "VARCHAR(10)",
    },
    location_id: {
      type: "VARCHAR(10)",
    },
    trans_date: {
      type: "DATE",
    },
    ref_id: {
      type: "VARCHAR(30)",
    },
    qty_change: {
      type: "NUMERIC(10,2)",
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("now()"),
    },
  });
};
