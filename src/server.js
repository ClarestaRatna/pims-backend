require("dotenv").config();
const Hapi = require("@hapi/hapi");
const Jwt = require("@hapi/jwt");

const users = require("./api/users");
const UsersService = require("./services/postgres/UsersService");
const UsersValidator = require("./validator/users");

const authentications = require("./api/authentications");
const AuthenticationsService = require("./services/postgres/AuthenticationsService");
const AuthenticationsValidator = require("./validator/authentications");
const TokenManager = require("./tokenize/TokenManager");

const brands = require("./api/master-data/brands");
const BrandsService = require("./services/postgres/master-data/BrandsService");
const BrandsValidator = require("./validator/master-data/brands");

const categories = require("./api/master-data/categories");
const CategoriesService = require("./services/postgres/master-data/CategoriesService");
const CategoriesValidator = require("./validator/master-data/categories");

const units = require("./api/master-data/units");
const UnitsService = require("./services/postgres/master-data/UnitsService");
const UnitsValidator = require("./validator/master-data/units");

const suppliers = require("./api/master-data/suppliers");
const SuppliersService = require("./services/postgres/master-data/SuppliersService");
const SuppliersValidator = require("./validator/master-data/suppliers");

const locations = require("./api/master-data/locations");
const LocationsService = require("./services/postgres/master-data/LocationsService");
const LocationsValidator = require("./validator/master-data/locations");

const customers = require("./api/master-data/customers");
const CustomersService = require("./services/postgres/master-data/CustomersService");
const CustomersValidator = require("./validator/master-data/customers");

const info_records = require("./api/master-data/material-info-records");
const InfoRecordsService = require("./services/postgres/master-data/InfoRecordsService");
const InfoRecordsValidator = require("./validator/master-data/material-info-records");

const conversions = require("./api/master-data/conversions");
const ConversionsService = require("./services/postgres/master-data/ConversionsService");
const ConversionsValidator = require("./validator/master-data/conversions");

const products = require("./api/master-data/products");
const ProductsService = require("./services/postgres/master-data/ProductsService");
const ProductsValidator = require("./validator/master-data/products");

const purchase_requisition = require("./api/transactions/purchase-requisition");
const PurchaseRequisitionsService = require("./services/postgres/transactions/PurchaseRequisitionsService");
const RequisitionsValidator = require("./validator/transactions/purchase-requisitions");

const purchase_order = require("./api/transactions/purchase-order");
const PurchaseOrdersService = require("./services/postgres/transactions/PurchaseOrdersService");
const PurchaseOrdersValidator = require("./validator/transactions/purchase-order");

const goods_receipts = require("./api/transactions/goods-receipt");
const GoodsReceiptsService = require("./services/postgres/transactions/GoodsReceiptsService");
const GoodsReceiptsValidator = require("./validator/transactions/goods-receipt");

const sales_order = require("./api/transactions/sales-order");
const SalesOrdersService = require("./services/postgres/transactions/SalesOrderService");
const SalesOrdersValidator = require("./validator/transactions/sales-order");

const delivery_order = require("./api/transactions/delivery-order");
const DeliveryOrdersService = require("./services/postgres/transactions/DeliveryOrdersService");
const DeliveryOrdersValidator = require("./validator/transactions/delivery-order");

const stock_transfer = require("./api/transactions/stock-transfer");
const StockTransfersService = require("./services/postgres/transactions/StockTransfersService");
const StockTransferValidator = require("./validator/transactions/stock-transfer");

const invoice_verification = require("./api/transactions/invoice-verification");
const InvoiceVerificationsService = require("./services/postgres/transactions/InvoiceVerificationsService");
const InvoiceVerificationsValidator = require("./validator/transactions/invoice-verification");

const freight = require("./api/transactions/freight");
const FreightsService = require("./services/postgres/transactions/FreightsService");
const FreightsValidator = require("./validator/transactions/freight");

const stock_adjustments = require("./api/transactions/adjustments");
const StockAdjustmentsService = require("./services/postgres/transactions/StockAdjustmentsService");
const AdjustmentsValidator = require("./validator/transactions/adjustment");

const purchasing_report = require("./api/reports/purchasing-report");
const PurchasingReportService = require("./services/postgres/reports/purchasingReportService");

const inventory_ledger = require("./api/reports/inventory-ledger");
const InventoryLedgerService = require("./services/postgres/reports/inventoryLedgerService");

const audit_trail = require("./api/reports/audit-trail");
const AuditTrailService = require("./services/postgres/reports/AuditTrailService");

const stock_balance = require("./api/reports/stock-balance");
const StockBalanceService = require("./services/postgres/reports/StockBalanceService");

const stock_adjustment_report = require("./api/reports/stock-adjustment");
const StockAdjustmentReportService = require("./services/postgres/reports/StockAdjustmentReportService");

const inventory_report = require("./api/reports/inventory-report");
const InventoryReportService = require("./services/postgres/reports/InventoryReportService");

const notifications = require("./api/notifications");
const NotificationsService = require("./services/postgres/NotificationsService");

const ClientError = require("./exceptions/ClientError");

const init = async () => {
  const usersService = new UsersService();
  const authenticationsService = new AuthenticationsService();
  const brandsService = new BrandsService();
  const categoriesService = new CategoriesService();
  const infoRecordsService = new InfoRecordsService();
  const suppliersService = new SuppliersService(infoRecordsService);
  const locationsService = new LocationsService();
  const unitsService = new UnitsService();
  const customersService = new CustomersService();
  const productsService = new ProductsService(infoRecordsService);
  const conversionsService = new ConversionsService();
  const purchaseRequisitionsService = new PurchaseRequisitionsService();
  const purchaseOrdersService = new PurchaseOrdersService(
    purchaseRequisitionsService,
  );
  const goodsReceiptsService = new GoodsReceiptsService(purchaseOrdersService);
  const salesOrdersService = new SalesOrdersService();
  const stockBalanceService = new StockBalanceService();
  const deliveryOrdersService = new DeliveryOrdersService(stockBalanceService);
  const stockTransfersService = new StockTransfersService();
  const invoiceVerificationsService = new InvoiceVerificationsService();
  const freightsService = new FreightsService();
  const purchasingReportService = new PurchasingReportService();
  const inventoryLedgerService = new InventoryLedgerService();
  const auditTrailService = new AuditTrailService();
  const stockAdjustmentsService = new StockAdjustmentsService();
  const stockAdjustmentReportService = new StockAdjustmentReportService();
  const inventoryReportService = new InventoryReportService();

  const notificationsService = new NotificationsService();

  const server = Hapi.server({
    port: process.env.PORT,
    host: process.env.HOST,
    routes: {
      cors: {
        origin: ["*"],
        headers: ["Accept", "Content-Type", "Authorization"],
      },
    },
  });

  // registrasi plugin eksternal
  await server.register([
    {
      plugin: Jwt,
    },
  ]);
  // mendefinisikan strategy autentikasi Jwt
  server.auth.strategy("pimstest_jwt", "jwt", {
    keys: process.env.ACCESS_TOKEN_KEY,
    verify: {
      aud: false,
      iss: false,
      sub: false,
      maxAgeSec: parseInt(process.env.ACCESS_TOKEN_AGE),
    },
    validate: async (artifacts) => ({
      isValid: true,
      credentials: {
        id: artifacts.decoded.payload.user_id,
      },
    }),
  });
  await server.register([
    {
      plugin: users,
      options: {
        service: usersService,
        validator: UsersValidator,
      },
    },
    {
      plugin: authentications,
      options: {
        authenticationsService,
        usersService,
        tokenManager: TokenManager,
        validator: AuthenticationsValidator,
      },
    },
    {
      plugin: brands,
      options: {
        service: brandsService,
        validator: BrandsValidator,
      },
    },
    {
      plugin: categories,
      options: {
        service: categoriesService,
        validator: CategoriesValidator,
      },
    },
    {
      plugin: units,
      options: {
        service: unitsService,
        validator: UnitsValidator,
      },
    },
    {
      plugin: suppliers,
      options: {
        service: suppliersService,
        validator: SuppliersValidator,
      },
    },
    {
      plugin: customers,
      options: {
        service: customersService,
        validator: CustomersValidator,
      },
    },
    {
      plugin: locations,
      options: {
        service: locationsService,
        validator: LocationsValidator,
      },
    },
    {
      plugin: info_records,
      options: {
        service: infoRecordsService,
        validator: InfoRecordsValidator,
      },
    },
    {
      plugin: products,
      options: {
        service: productsService,
        validator: ProductsValidator,
      },
    },
    {
      plugin: conversions,
      options: {
        productsService,
        conversionsService,
        validator: ConversionsValidator,
      },
    },
    {
      plugin: purchase_requisition,
      options: {
        usersService,
        purchaseRequisitionsService,
        validator: RequisitionsValidator,
      },
    },
    {
      plugin: purchase_order,
      options: {
        usersService,
        purchaseOrdersService,
        validator: PurchaseOrdersValidator,
      },
    },
    {
      plugin: goods_receipts,
      options: {
        usersService,
        goodsReceiptsService,
        validator: GoodsReceiptsValidator,
      },
    },
    {
      plugin: sales_order,
      options: {
        usersService,
        salesOrdersService,
        validator: SalesOrdersValidator,
      },
    },
    {
      plugin: delivery_order,
      options: {
        usersService,
        deliveryOrdersService,
        validator: DeliveryOrdersValidator,
      },
    },
    {
      plugin: stock_transfer,
      options: {
        usersService,
        stockTransfersService,
        validator: StockTransferValidator,
      },
    },
    {
      plugin: invoice_verification,
      options: {
        usersService,
        invoiceVerificationsService,
        validator: InvoiceVerificationsValidator,
      },
    },
    {
      plugin: freight,
      options: {
        usersService,
        freightsService,
        validator: FreightsValidator,
      },
    },
    {
      plugin: purchasing_report,
      options: {
        service: purchasingReportService,
      },
    },
    {
      plugin: inventory_ledger,
      options: {
        service: inventoryLedgerService,
      },
    },
    {
      plugin: audit_trail,
      options: {
        service: auditTrailService,
      },
    },
    {
      plugin: stock_balance,
      options: {
        service: stockBalanceService,
      },
    },
    {
      plugin: stock_adjustments,
      options: {
        service: stockAdjustmentsService,
        validator: AdjustmentsValidator,
      },
    },
    {
      plugin: stock_adjustment_report,
      options: {
        service: stockAdjustmentReportService,
      },
    },
    {
      plugin: inventory_report,
      options: {
        service: inventoryReportService,
      },
    },
    {
      plugin: notifications,
      options: {
        service: notificationsService,
      },
    },
  ]);
  server.ext("onPreResponse", (request, h) => {
    const { response } = request;
    if (response instanceof ClientError) {
      const newResponse = h.response({
        status: "fail",
        message: response.message,
      });
      newResponse.code(response.statusCode);
      return newResponse;
    }
    // Hapi yang menangani response secara default
    return h.continue;
  });
  // cek permission per-route (di routes.js lewat plugins.permission), dijalankan setelah autentikasi berhasil
  server.ext("onPostAuth", async (request, h) => {
    const { permission } = request.route.settings.plugins;
    if (permission) {
      await usersService.verifyPermission(
        request.auth.credentials.id,
        permission,
      );
    }
    return h.continue;
  });
  await server.start();
  console.log(`Server berjalan pada ${server.info.uri}`);
};
init();
