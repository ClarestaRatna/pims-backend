/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // Inventory Ledger (Kartu Stok)
  pgm.createTable("inventory_ledger", {
    ledger_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    category_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    location_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    trans_date: {
      type: "DATE",
      notNull: true,
    },
    ref_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    qty_change: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.addConstraint(
    "inventory_ledger",
    "fk_inventory_ledger.category_id_category.category_id",
    "FOREIGN KEY(category_id) REFERENCES category(category_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "inventory_ledger",
    "fk_inventory_ledger.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "inventory_ledger",
    "fk_inventory_ledger.location_id_location.location_id",
    "FOREIGN KEY(location_id) REFERENCES location(location_id) ON DELETE RESTRICT",
  );

  // Stock Summary / Balance
  pgm.createTable("stock_summary", {
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    location_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    on_hand_stock: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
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
    on_so: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.addConstraint(
    "stock_summary",
    "pk_stock_summary",
    "PRIMARY KEY(product_id,location_id)",
  );
  pgm.addConstraint(
    "stock_summary",
    "fk_stock_summary.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "stock_summary",
    "fk_stock_summary.location_id_location.location_id",
    "FOREIGN KEY(location_id) REFERENCES location(location_id) ON DELETE RESTRICT",
  );

  // Block Stock
  pgm.createTable("block_stock", {
    block_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    so_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    category_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    block_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
    status: {
      type: "BOOLEAN",
      notNull: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.addConstraint(
    "block_stock",
    "fk_block_stock.so_id_sales_order_header.so_id",
    "FOREIGN KEY(so_id) REFERENCES sales_order_header(so_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "block_stock",
    "fk_block_stock.category_id_category.category_id",
    "FOREIGN KEY(category_id) REFERENCES category(category_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "block_stock",
    "fk_block_stock.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("block_stock");
  pgm.dropTable("stock_summary");
  pgm.dropTable("inventory_ledger");
};
