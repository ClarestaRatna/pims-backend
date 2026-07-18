const InvariantError = require("../../../exceptions/InvariantError");
const {
  PostStockTransferPayloadSchema,
  PutStockTransferPayloadSchema,
} = require("./schema");

const StockTransferValidator = {
  validatePostStockTransferPayload: (payload) => {
    const validationResult = PostStockTransferPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutStockTransferPayload: (payload) => {
    const validationResult = PutStockTransferPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = StockTransferValidator;
