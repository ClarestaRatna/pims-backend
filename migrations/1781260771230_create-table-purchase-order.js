/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.sql(
    `CREATE TYPE po_status AS ENUM ('open','partially received','completed','canceled')`,
  );
  pgm.createTable("purchase_order_header", {
    po_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    po_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    supplier_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    payment_type: {
      type: "TEXT",
      notNull: true,
    },
    expected_arrival_date: {
      type: "DATE",
    },
    status: {
      type: "po_status",
      notNull: true,
      default: "open",
    },
    total_weight: {
      type: "NUMERIC(10,2)",
      notNull: true,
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
    total: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    discount: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
    grand_total: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("purchase_order_detail", {
    po_detail_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    po_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    pr_id: {
      type: "VARCHAR(30)",
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    order_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    base_unit_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
    received_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
    item_weight: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
    price: {
      type: "NUMERIC(20,2)",
      notNull: true,
      default: 0,
    },
    subtotal: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    description: {
      type: "TEXT",
    },
  });
  pgm.addConstraint(
    "purchase_order_header",
    "fk_purchase_order_header.supplier_id_supplier.supplier_id",
    "FOREIGN KEY(supplier_id) REFERENCES supplier(supplier_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "purchase_order_detail",
    "fk_purchase_order_detail.po_id_purchase_order_header.po_id",
    "FOREIGN KEY(po_id) REFERENCES purchase_order_header(po_id) ON DELETE CASCADE",
  );

  pgm.addConstraint(
    "purchase_order_detail",
    "fk_purchase_order_detail.pr_id_purchase_requisition_header.pr_id",
    "FOREIGN KEY(pr_id) REFERENCES purchase_requisition_header(pr_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "purchase_order_detail",
    "fk_purchase_order_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "purchase_order_detail",
    "fk_purchase_order_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("purchase_order_detail");
  pgm.dropTable("purchase_order_header");
  pgm.dropType("po_status");
};
