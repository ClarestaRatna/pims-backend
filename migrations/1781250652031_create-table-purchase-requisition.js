/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.sql(`CREATE TYPE pr_status AS ENUM ('pending','completed')`);
  pgm.createTable("purchase_requisition_header", {
    pr_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    request_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    status: {
      type: "pr_status",
      notNull: true,
      default: "pending",
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
    updated_at: {
      type: "TIMESTAMPTZ",
    },
  });
  pgm.createTable("purchase_requisition_detail", {
    pr_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    required_date: {
      type: "DATE",
    },
    qty_requested: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
    fulfilled_qty: {
      type: "NUMERIC(10,2)",
      default: 0,
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    status: {
      type: "pr_status",
      notNull: true,
      default: "pending",
    },
    received_date: {
      type: "DATE",
    },
    description: {
      type: "TEXT",
    },
  });
  pgm.addConstraint(
    "purchase_requisition_detail",
    "pk_purchase_requisition_detail",
    "PRIMARY KEY(pr_id,product_id)",
  );
  pgm.addConstraint(
    "purchase_requisition_detail",
    "fk_purchase_requisition_detail.pr_id_purchase_requisition_header.pr_id",
    "FOREIGN KEY(pr_id) REFERENCES purchase_requisition_header(pr_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "purchase_requisition_detail",
    "fk_purchase_requisition_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "purchase_requisition_detail",
    "fk_purchase_requisition_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );
  pgm.addIndex("purchase_requisition_detail", ["pr_id", "status"]);
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("purchase_requisition_detail");
  pgm.dropTable("purchase_requisition_header");
  pgm.dropType("pr_status");
};
