/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.createTable("unit", {
    unit_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    unit_name: {
      type: "TEXT",
      notNull: true,
      unique: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("location", {
    location_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    location_name: {
      type: "TEXT",
      notNull: true,
      unique: true,
    },
    address: {
      type: "TEXT",
    },
    contact_person: {
      type: "TEXT",
    },
    phone: {
      type: "VARCHAR(15)",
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
  pgm.createTable("brand", {
    brand_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    brand_name: {
      type: "TEXT",
      notNull: true,
      unique: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("category", {
    category_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    category_name: {
      type: "TEXT",
      notNull: true,
      unique: true,
    },
    created_at: {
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
  pgm.dropTable("category");
  pgm.dropTable("brand");
  pgm.dropTable("location");
  pgm.dropTable("unit");
};
