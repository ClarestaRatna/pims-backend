const InvariantError = require("../../../exceptions/InvariantError");
const { PostFreightPayloadSchema } = require("./schema");

const FreightsValidator = {
  validatePostFreightsPayload: (payload) => {
    const validationResult = PostFreightPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = FreightsValidator;
