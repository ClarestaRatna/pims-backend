const InvariantError = require("../../../exceptions/InvariantError");
const {
  PostPurchaseOrdersPayloadSchema,
  PutPurchaseOrdersPayloadSchema,
} = require("./schema");

const PurchaseOrdersValidator = {
  validatePostPurchaseOrderPayload: (payload) => {
    const validationResult = PostPurchaseOrdersPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutPurchaseOrderPayload: (payload) => {
    const validationResult = PutPurchaseOrdersPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = PurchaseOrdersValidator;
