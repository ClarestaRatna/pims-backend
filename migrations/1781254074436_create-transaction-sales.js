/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // Sales Order
  pgm.sql(
    `CREATE TYPE so_status AS ENUM ('pending','partially ship','closed')`,
  );
  pgm.createTable("sales_order_header", {
    so_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    cust_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    so_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    status: {
      type: "so_status",
      notNull: true,
    },
    description: {
      type: "TEXT",
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("sales_order_detail", {
    so_id: {
      type: "VARCHAR(30)",
      notNull: true,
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
    },
    outstanding_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
  });
  pgm.addConstraint(
    "sales_order_detail",
    "pk_sales_order_detail",
    "PRIMARY KEY(so_id,product_id)",
  );
  pgm.addConstraint(
    "sales_order_header",
    "fk_sales_order_header.cust_id_customer.cust_id",
    "FOREIGN KEY(cust_id) REFERENCES customer(cust_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "sales_order_detail",
    "fk_sales_order_detail.so_id_sales_order_header.so_id",
    "FOREIGN KEY(so_id) REFERENCES sales_order_header(so_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "sales_order_detail",
    "fk_sales_order_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "sales_order_detail",
    "fk_sales_order_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );

  // Delivery Order
  pgm.createTable("delivery_order_header", {
    do_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    do_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    location_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    description: {
      type: "TEXT",
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("delivery_order_detail", {
    do_detail_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    do_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    so_id: {
      type: "VARCHAR(30)",
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    total: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
  });
  pgm.addConstraint(
    "delivery_order_header",
    "fk_delivery_order_header.location_id_location.location_id",
    "FOREIGN KEY(location_id) REFERENCES location(location_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.do_id_delivery_order_header.do_id",
    "FOREIGN KEY(do_id) REFERENCES delivery_order_header(do_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.so_id_sales_order_header.so_id",
    "FOREIGN KEY(so_id) REFERENCES sales_order_header(so_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "delivery_order_detail",
    "fk_delivery_order_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );

  //  Invoice
  pgm.createTable("invoice_header", {
    invoice_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    invoice_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    cust_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    payment_type: {
      type: "TEXT",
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
    description: {
      type: "TEXT",
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("invoice_detail", {
    invoice_detail_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    invoice_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    so_id: {
      type: "VARCHAR(30)",
    },
    do_id: {
      type: "VARCHAR(30)",
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
    unit_id: {
      type: "VARCHAR(10)",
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
  });
  pgm.addConstraint(
    "invoice_header",
    "fk_invoice_header.cust_id_customer.cust_id",
    "FOREIGN KEY(cust_id) REFERENCES customer(cust_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "invoice_detail",
    "fk_invoice_detail.invoice_id_invoice_header.invoice_id",
    "FOREIGN KEY(invoice_id) REFERENCES invoice_header(invoice_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "invoice_detail",
    "fk_invoice_detail.so_id_sales_order_header.so_id",
    "FOREIGN KEY(so_id) REFERENCES sales_order_header(so_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "invoice_detail",
    "fk_invoice_detail.do_id_delivery_order_header.do_id",
    "FOREIGN KEY(do_id) REFERENCES delivery_order_header(do_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "invoice_detail",
    "fk_invoice_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "invoice_detail",
    "fk_invoice_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("invoice_detail");
  pgm.dropTable("invoice_header");
  pgm.dropTable("delivery_order_detail");
  pgm.dropTable("delivery_order_header");
  pgm.dropTable("sales_order_detail");
  pgm.dropTable("sales_order_header");
  pgm.dropType("so_status");
};
