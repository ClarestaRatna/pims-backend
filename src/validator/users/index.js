const InvariantError = require("../../exceptions/InvariantError");
const { UserPayloadSchema, UpdatePasswordPayloadSchema } = require("./schema");

const UsersValidator = {
  validateUserPayload: (payload) => {
    const validationResult = UserPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validateUserPasswordPayload: (payload) => {
    const validationResult = UpdatePasswordPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = UsersValidator;
