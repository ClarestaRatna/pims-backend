const { PostConversionPayloadSchema } = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");

const ConversionsValidator = {
  validatePostConversionPayload: (payload) => {
    const validationResult = PostConversionPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutConversionPayload: (payload) => {
    const validationResult = PostConversionPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = ConversionsValidator;
