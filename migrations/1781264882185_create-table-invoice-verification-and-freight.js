/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // Invoice Verification
  pgm.sql(`CREATE TYPE difference_status AS ENUM ('match','reject')`);
  pgm.sql(`CREATE TYPE iv_status AS ENUM ('draft','verified')`);
  pgm.createTable("invoice_verification_header", {
    iv_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    invoice_no: {
      type: "TEXT",
      notNull: true,
    },
    posting_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    supplier_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    total_invoice: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    total: {
      type: "NUMERIC(20,2)",
    },
    difference_value: {
      type: "NUMERIC(20,2)",
    },
    difference_status: {
      type: "difference_status",
      notNull: true,
    },
    iv_status: {
      type: "iv_status",
      notNull: true,
    },
    rounding_value: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
    total_freight: {
      type: "NUMERIC(20,2)",
    },
    description: {
      type: "TEXT",
    },
    include_tax: {
      type: "BOOLEAN",
      notNull: true,
      default: false,
    },
    tax_value: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
    discount: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
    subtotal_invoice: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("invoice_verification_detail", {
    iv_detail_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    iv_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    gr_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    invoice_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
    qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    invoice_price: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    price: {
      type: "NUMERIC(20,2)",
    },
    invoice_amount: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    amount: {
      type: "NUMERIC(20,2)",
    },
    freight_amount: {
      type: "NUMERIC(20,2)",
    },
  });
  pgm.addConstraint(
    "invoice_verification_header",
    "fk_invoice_verification_header.supplier_id_supplier.supplier_id",
    "FOREIGN KEY(supplier_id) REFERENCES supplier(supplier_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "invoice_verification_detail",
    "fk_invoice_verification_detail.iv_id_invoice_verification_header.iv_id",
    "FOREIGN KEY(iv_id) REFERENCES invoice_verification_header(iv_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "invoice_verification_detail",
    "fk_invoice_verification_detail.gr_id_goods_receipt_header.gr_id",
    "FOREIGN KEY(gr_id) REFERENCES goods_receipt_header(gr_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "invoice_verification_detail",
    "fk_invoice_verification_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "invoice_verification_detail",
    "fk_invoice_verification_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );

  // Freight
  pgm.createTable("freight_header", {
    freight_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    supplier_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    total: {
      type: "NUMERIC(20,2)",
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("freight_detail", {
    freight_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    description: {
      type: "TEXT",
    },
    subtotal: {
      type: "NUMERIC(20,2)",
    },
  });
  pgm.addConstraint(
    "freight_header",
    "fk_freight_header.supplier_id_supplier.supplier_id",
    "FOREIGN KEY(supplier_id) REFERENCES supplier(supplier_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "freight_detail",
    "fk_freight_detail.freight_id_freight_header.freight_id",
    "FOREIGN KEY(freight_id) REFERENCES freight_header(freight_id) ON DELETE CASCADE",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("freight_detail");
  pgm.dropTable("freight_header");
  pgm.dropTable("invoice_verification_detail");
  pgm.dropTable("invoice_verification_header");
  pgm.dropType("iv_status");
  pgm.dropType("difference_status");
};
