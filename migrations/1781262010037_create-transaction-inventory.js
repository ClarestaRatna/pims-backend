/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // Goods Receipt
  pgm.createTable("goods_receipt_header", {
    gr_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    gr_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    supplier_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    location_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    total_weight: {
      type: "NUMERIC(10,2)",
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
  pgm.createTable("goods_receipt_detail", {
    gr_detail_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    gr_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    po_id: {
      type: "VARCHAR(30)",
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
      default: 0,
    },
    ball_qty: {
      type: "NUMERIC(10,2)",
    },
    qty_per_ball: {
      type: "NUMERIC(10,2)",
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    received_weight: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
    allocate_to_so_qty: {
      type: "NUMERIC(10,2)",
      notNull: true,
      default: 0,
    },
  });
  pgm.addConstraint(
    "goods_receipt_header",
    "fk_goods_receipt_header.supplier_id_supplier.supplier_id",
    "FOREIGN KEY(supplier_id) REFERENCES supplier(supplier_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "goods_receipt_header",
    "fk_goods_receipt_header.location_id_location.location_id",
    "FOREIGN KEY(location_id) REFERENCES location(location_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "goods_receipt_detail",
    "fk_goods_receipt_detail.gr_id_goods_receipt_header.gr_id",
    "FOREIGN KEY(gr_id) REFERENCES goods_receipt_header(gr_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "goods_receipt_detail",
    "fk_goods_receipt_detail.po_id_purchase_order_header.po_id",
    "FOREIGN KEY(po_id) REFERENCES purchase_order_header(po_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "goods_receipt_detail",
    "fk_goods_receipt_detail.so_id_sales_order_header.so_id",
    "FOREIGN KEY(so_id) REFERENCES sales_order_header(so_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "goods_receipt_detail",
    "fk_goods_receipt_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "goods_receipt_detail",
    "fk_goods_receipt_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );

  // Stock Transfer
  pgm.createTable("stock_transfer_header", {
    st_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    do_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    transfer_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    from_loc_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    to_loc_id: {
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
  pgm.createTable("stock_transfer_detail", {
    st_id: {
      type: "VARCHAR(30)",
      notNull: true,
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
  });
  pgm.addConstraint(
    "stock_transfer_detail",
    "pk_stock_transfer_detail",
    "PRIMARY KEY(st_id,product_id)",
  );
  pgm.addConstraint(
    "stock_transfer_header",
    "fk_stock_transfer_header.do_id_delivery_order_header.do_id",
    "FOREIGN KEY(do_id) REFERENCES delivery_order_header(do_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "stock_transfer_header",
    "fk_stock_transfer_header.from_loc_id_location.location_id",
    "FOREIGN KEY(from_loc_id) REFERENCES location(location_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "stock_transfer_header",
    "fk_stock_transfer_header.to_loc_id_location.location_id",
    "FOREIGN KEY(to_loc_id) REFERENCES location(location_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "stock_transfer_detail",
    "fk_stock_transfer_detail.st_id_stock_transfer_header.st_id",
    "FOREIGN KEY(st_id) REFERENCES stock_transfer_header(st_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "stock_transfer_detail",
    "fk_stock_transfer_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "stock_transfer_detail",
    "fk_stock_transfer_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );

  // Stock Adjustment
  pgm.createTable("adjustment_header", {
    adj_id: {
      type: "VARCHAR(30)",
      primaryKey: true,
    },
    adj_date: {
      type: "DATE",
      notNull: true,
      default: pgm.func("CURRENT_DATE"),
    },
    location_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    reason: {
      type: "TEXT",
      notNull: true,
    },
    created_by: {
      type: "TEXT",
      notNull: true,
    },
    created_at: {
      type: "TIMESTAMPTZ",
      notNull: true,
      default: pgm.func("NOW()"),
    },
  });
  pgm.createTable("adjustment_detail", {
    adj_id: {
      type: "VARCHAR(30)",
      notNull: true,
    },
    product_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    current_stock: {
      type: "NUMERIC(20,2)",
      notNull: true,
    },
    qty_change: {
      type: "NUMERIC(10,2)",
      notNull: true,
    },
    unit_id: {
      type: "VARCHAR(10)",
      notNull: true,
    },
    description: {
      type: "TEXT",
    },
  });
  pgm.addConstraint(
    "adjustment_detail",
    "pk_adjustment_detail",
    "PRIMARY KEY(adj_id,product_id)",
  );
  pgm.addConstraint(
    "adjustment_header",
    "fk_adjustment_header.location_id_location.location_id",
    "FOREIGN KEY(location_id) REFERENCES location(location_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "adjustment_detail",
    "fk_adjustment_detail.adj_id_adjustment_header.adj_id",
    "FOREIGN KEY(adj_id) REFERENCES adjustment_header(adj_id) ON DELETE CASCADE",
  );
  pgm.addConstraint(
    "adjustment_detail",
    "fk_adjustment_detail.product_id_product.product_id",
    "FOREIGN KEY(product_id) REFERENCES product(product_id) ON DELETE RESTRICT",
  );
  pgm.addConstraint(
    "adjustment_detail",
    "fk_adjustment_detail.unit_id_unit.unit_id",
    "FOREIGN KEY(unit_id) REFERENCES unit(unit_id) ON DELETE RESTRICT",
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  pgm.dropTable("adjustment_detail");
  pgm.dropTable("adjustment_header");
  pgm.dropTable("stock_transfer_detail");
  pgm.dropTable("stock_transfer_header");
  pgm.dropTable("goods_receipt_detail");
  pgm.dropTable("goods_receipt_header");
};
