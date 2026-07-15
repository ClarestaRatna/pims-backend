/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.dropColumn("invoice_verification_header", "iv_status");
  pgm.sql("DROP TYPE IF EXISTS iv_status");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.sql(`CREATE TYPE iv_status AS ENUM ('draft','verified')`);
  pgm.addColumn("invoice_verification_header", {
    iv_status: {
      type: "iv_status",
      notNull: true,
      default: "draft",
    },
  });
};
