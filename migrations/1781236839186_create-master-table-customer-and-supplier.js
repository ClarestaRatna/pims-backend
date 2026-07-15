/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  pgm.createTable("customer", {
    cust_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    cust_name: {
      type: "TEXT",
      notNull: true,
    },
    phone: {
      type: "VARCHAR(15)",
    },
    email: {
      type: "TEXT",
    },
    address: {
      type: "TEXT",
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
    status: {
      type: "BOOLEAN",
      notNull: true,
      default: true,
    },
  });
  pgm.createTable("supplier", {
    supplier_id: {
      type: "VARCHAR(10)",
      primaryKey: true,
    },
    supplier_name: {
      type: "TEXT",
      notNull: true,
    },
    contact_person: {
      type: "TEXT",
    },
    phone: {
      type: "VARCHAR(15)",
    },
    company_number: {
      type: "VARCHAR(15)",
    },
    email: {
      type: "TEXT",
    },
    address: {
      type: "TEXT",
    },
    beneficiary_bank: {
      type: "TEXT",
    },
    account_number: {
      type: "VARCHAR(30)",
    },
    beneficiary_name: {
      type: "TEXT",
    },
    bank_address: {
      type: "TEXT",
    },
    country: {
      type: "TEXT",
    },
    purchase_moq: {
      type: "NUMERIC(10,2)",
    },
    lead_time_days: {
      type: "INT",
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
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("supplier");
  pgm.dropTable("customer");
};
