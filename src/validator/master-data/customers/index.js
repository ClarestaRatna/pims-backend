const {
  PostCustomerPayloadSchema,
  PutCustomerPayloadSchema,
} = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");

const CustomersValidator = {
  validatePostCustomerPayload: (payload) => {
    const validationResult = PostCustomerPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutCustomerPayload: (payload) => {
    const validationResult = PutCustomerPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = CustomersValidator;
