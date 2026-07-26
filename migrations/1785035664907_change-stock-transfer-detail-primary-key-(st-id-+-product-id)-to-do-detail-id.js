/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // backfill do_detail_id untuk baris lama (dulu 1 DO cuma boleh 1 baris per produk, jadi kombinasi do_id + product_id pasti unik dan aman di-backfill)
  pgm.sql(`
    UPDATE stock_transfer_detail std
    SET do_detail_id = dod.do_detail_id
    FROM stock_transfer_header sth, delivery_order_detail dod
    WHERE std.st_id = sth.st_id
    AND dod.do_id = sth.do_id
    AND dod.product_id = std.product_id
    AND std.do_detail_id IS NULL
  `);
  // do_id_detail akan menjadi primary key, maka wajib not null
  pgm.alterColumn("stock_transfer_detail", "do_detail_id", {
    notNull: true,
  });

  // ganti primary key: dulu (st_id, product_id) membatasi 1 produk cuma 1 baris per ST, padahal sekarang 1 DO (dan karenanya 1 ST) bisa punya beberapa baris produk yang sama
  pgm.dropConstraint("stock_transfer_detail", "pk_stock_transfer_detail");
  pgm.addConstraint(
    "stock_transfer_detail",
    "pk_stock_transfer_detail",
    "PRIMARY KEY(st_id, do_detail_id)",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropConstraint("stock_transfer_detail", "pk_stock_transfer_detail");
  pgm.addConstraint(
    "stock_transfer_detail",
    "pk_stock_transfer_detail",
    "PRIMARY KEY(st_id, product_id)",
  );
  pgm.alterColumn("stock_transfer_detail", "do_detail_id", {
    notNull: false,
  });
};
