/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.createTable("product", {
    product_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    first_description: {
      type: "TEXT",
      notNull: true,
    },
    height: {
      type: "NUMERIC(10,2)",
    },
    width: {
      type: "NUMERIC(10,2)",
    },
    weight: {
      type: "NUMERIC(10,2)",
    },
    brand_id: {
      type: "VARCHAR(10)",
    },
    category_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    weight_per_base_unit: {
      type: "NUMERIC(20,4)",
    },
    full_description: {
      type: "TEXT",
      notNull: true,
    },
    min_stock: {
      type: "INT",
      notNull: true,
      default: 0,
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
  pgm.createTable("unit_conversion", {
    conversion_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    volume: {
      type: "INT",
      notNull: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.addConstraint("unit_conversion", "uq_unit_conversion", {
    unique: ["product_id", "unit_id"],
  });
  pgm.addConstraint(
    "product",
    "fk_product.brand_id_brand.brand_id",
    "FOREIGN KEY(brand_id) REFERENCES brand(brand_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "product",
    "fk_product.category_id_category.category_id",
    "FOREIGN KEY(category_id) REFERENCES category(category_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "product",
    "fk_product.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "unit_conversion",
    "fk_unit_conversion.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "unit_conversion",
    "fk_unit_conversion.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE CASCADE",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("unit_conversion");
  pgm.dropTable("product");
};
