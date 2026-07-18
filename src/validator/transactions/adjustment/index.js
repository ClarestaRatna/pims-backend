const InvariantError = require("../../../exceptions/InvariantError");

const {
  PostAdjustmentPayloadSchema,
  PutAdjustmentPayloadSchema,
} = require("./schema");
const AdjustmentsValidator = {
  validatePostAdjustmentPayload: (payload) => {
    const validationResult = PostAdjustmentPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutAdjustmentPayload: (payload) => {
    const validationResult = PutAdjustmentPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = AdjustmentsValidator;
