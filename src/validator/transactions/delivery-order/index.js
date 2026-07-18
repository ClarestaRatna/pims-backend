const InvariantError = require("../../../exceptions/InvariantError");
const {
  PostDeliveryOrderPayloadSchema,
  PutDeliveryOrderPayloadSchema,
} = require("./schema");

const DeliveryOrdersValidator = {
  validatePostDeliveryOrdersPayload: (payload) => {
    const validationResult = PostDeliveryOrderPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutDeliveryOrdersPayload: (payload) => {
    const validationResult = PutDeliveryOrderPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = DeliveryOrdersValidator;
