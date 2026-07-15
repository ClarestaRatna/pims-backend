/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.addColumn("delivery_order_detail", {
    gr_detail_id: {
      type: "VARCHAR(30)",
    },
  });
  pgm.addConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.gr_detail_id_goods_receipt_detail.gr_detail_id",
    "FOREIGN KEY(gr_detail_id) REFERENCES goods_receipt_detail(gr_detail_id) ON DELETE RESTRICT",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.gr_detail_id_goods_receipt_detail.gr_detail_id",
  );
  pgm.dropColumn("delivery_order_detail", "gr_detail_id");
};
