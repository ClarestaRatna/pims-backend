/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.addColumn("stock_transfer_detail", {
    do_detail_id: {
      type: "VARCHAR(30)",
    },
  });
  pgm.addConstraint(
    "stock_transfer_detail",
    "fk_stock_transfer_detail.do_detail_id_delivery_order_detail.do_detail_id",
    "FOREIGN KEY(do_detail_id) REFERENCES delivery_order_detail(do_detail_id) ON DELETE RESTRICT",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropConstraint(
    "stock_transfer_detail",
    "fk_stock_transfer_detail.do_detail_id_delivery_order_detail.do_detail_id",
  );
  pgm.dropColumn("stock_transfer_detail", "do_detail_id");
};
