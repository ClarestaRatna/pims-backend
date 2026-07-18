const {
  PostCategoryPayloadSchema,
  PutCategoryPayloadSchema,
} = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");

const CategoriesValidator = {
  validatePostCategoryPayload: (payload) => {
    const validationResult = PostCategoryPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutCategoryPayload: (payload) => {
    const validationResult = PutCategoryPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = CategoriesValidator;
