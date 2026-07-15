/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.dropColumn("goods_receipt_detail", "so_id");
  pgm.dropColumn("goods_receipt_detail", "allocate_to_so_qty");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.addColumn("goods_receipt_detail", {
    so_id: {
      type: "VARCHAR(30)",
    },
    allocate_to_so_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
  });
};
