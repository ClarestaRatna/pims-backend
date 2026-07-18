const InvariantError = require("../../../exceptions/InvariantError");
const {
  PostGoodsReceiptPayloadSchema,
  PutGoodsReceiptPayloadSchema,
} = require("./schema");

const GoodsReceiptsValidator = {
  validatePostGoodsReceiptPayload: (payload) => {
    const validationResult = PostGoodsReceiptPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutRequisitionPayload: (payload) => {
    const validationResult = PutGoodsReceiptPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = GoodsReceiptsValidator;
