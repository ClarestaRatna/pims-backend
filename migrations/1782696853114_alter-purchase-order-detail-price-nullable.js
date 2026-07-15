/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.alterColumn("purchase_order_detail", "price", {
    type: "NUMERIC(20,2)",
    notNull: false,
    default: 0,
  });
  pgm.alterColumn("purchase_order_detail", "subtotal", {
    type: "NUMERIC(20,2)",
    notNull: false,
    default: null,
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.alterColumn("purchase_order_detail", "price", {
    type: "NUMERIC(20,2)",
    notNull: true,
    default: 0,
  });
  pgm.alterColumn("purchase_order_detail", "subtotal", {
    type: "NUMERIC(20,2)",
    notNull: true,
  });
};
