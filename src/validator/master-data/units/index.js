const { PostUnitPayloadSchema, PutUnitPayloadSchema } = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");
const UnitsValidator = {
  validatePostUnitPayload: (payload) => {
    const validationResult = PostUnitPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutUnitPayload: (payload) => {
    const validationResult = PutUnitPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};
module.exports = UnitsValidator;
