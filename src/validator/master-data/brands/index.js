const { PostBrandPayloadSchema, PutBrandPayloadSchema } = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");

const BrandsValidator = {
  validatePostBrandPayload: (payload) => {
    const validationResult = PostBrandPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutBrandPayload: (payload) => {
    const validationResult = PutBrandPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = BrandsValidator;
