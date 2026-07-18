const {
  PostSupplierPayloadSchema,
  PutSupplierPayloadSchema,
} = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");

const SuppliersValidator = {
  validatePostSupplierPayload: (payload) => {
    const validationResult = PostSupplierPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutSupplierPayload: (payload) => {
    const validationResult = PutSupplierPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = SuppliersValidator;
