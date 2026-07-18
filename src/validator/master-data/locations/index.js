const {
  PostLocationPayloadSchema,
  PutLocationPayloadSchema,
} = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");

const LocationsValidator = {
  validatePostLocationPayload: (payload) => {
    const validationResult = PostLocationPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutLocationPayload: (payload) => {
    const validationResult = PutLocationPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = LocationsValidator;
