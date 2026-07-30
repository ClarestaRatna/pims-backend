/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // tabel untuk mencatat aksi Delete pada Master Data & Transaksi untuk laporan audit trail. Delete butuh dicatat sebelum barisnya hilang dari database.
  pgm.createTable("deletion_log", {
    deletion_id: {
      type: "SERIAL",
      primaryKey: true,
    },
    entity_type: {
      type: "TEXT",
      notNull: true,
    },
    entity_id: {
      type: "TEXT",
      notNull: true,
    },
    deleted_by: {
      type: "TEXT",
      notNull: true,
    },
    deleted_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("deletion_log");
};
