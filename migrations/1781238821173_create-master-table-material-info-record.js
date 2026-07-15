/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.createTable("material_info_record", {
    info_record_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    supplier_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    supplier_product_code: {
      type: "TEXT",
      notNull: true,
    },
    supplier_product_name: {
      type: "TEXT",
      notNull: true,
    },
    status: {
      type: "BOOLEAN",
      notNull: true,
      default: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.addConstraint("material_info_record", "uq_material_info_record", {
    unique: ["supplier_id", "product_id"],
  });
  pgm.addConstraint(
    "material_info_record",
    "fk_material_info_record.supplier_id_supplier.supplier_id",
    "FOREIGN KEY(supplier_id) REFERENCES supplier(supplier_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "material_info_record",
    "fk_material_info_record.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("material_info_record");
};
