/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.dropConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.so_id_sales_order_header.so_id",
  );
  pgm.dropColumn("delivery_order_detail", "so_id");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.addColumn("delivery_order_detail", {
    so_id: {
      type: "VARCHAR(30)",
    },
  });
  pgm.addConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.so_id_sales_order_header.so_id",
    "FOREIGN KEY(so_id) REFERENCES sales_order_header(so_id) ON DELETE RESTRICT",
  );
};
