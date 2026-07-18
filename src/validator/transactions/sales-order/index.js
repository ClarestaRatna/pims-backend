const InvariantError = require("../../../exceptions/InvariantError");
const {
  PostSalesOrderPayloadSchema,
  PutSalesOrderPayloadSchema,
} = require("./schema");

const SalesOrdersValidator = {
  validatePostSalesOrderPayload: (payload) => {
    const validationResult = PostSalesOrderPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutSalesOrderPayload: (payload) => {
    const validationResult = PutSalesOrderPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = SalesOrdersValidator;
