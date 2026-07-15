/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // tambahkan relasi Invoice Verification dan Freight
  pgm.addColumn("freight_header", {
    iv_id: {
      type: "VARCHAR(30)",
      unique: true,
    },
  });
  pgm.addConstraint(
    "freight_header",
    "fk_freight_header.iv_id_invoice_verification_header.iv_id",
    "FOREIGN KEY(iv_id) REFERENCES invoice_verification_header(iv_id) ON DELETE CASCADE",
  );
  // IV tidak lagi berfunsgi sebagai pembanding
  pgm.dropColumn("invoice_verification_header", "total");
  pgm.dropColumn("invoice_verification_header", "difference_value");
  pgm.dropColumn("invoice_verification_header", "difference_status");
  pgm.sql("DROP TYPE difference_status");
  pgm.dropColumn("invoice_verification_detail", "freight_amount");
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.addColumn("invoice_verification_detail", {
    freight_amount: {
      type: "NUMERIC(20,2)",
    },
  });
  pgm.sql(`CREATE TYPE difference_status AS ENUM ('match', 'reject')`);
  pgm.addColumn("invoice_verification_header", {
    total: {
      type: "NUMERIC(20, 2)",
    },
    difference_value: {
      type: "NUMERIC(20, 2)",
    },
    difference_status: {
      type: "difference_status",
    },
  });
  pgm.dropConstraint(
    "freight_header",
    "fk_freight_header.iv_id_invoice_verification_header.iv_id",
  );
  pgm.dropColumn("freight_header", "iv_id");
};
