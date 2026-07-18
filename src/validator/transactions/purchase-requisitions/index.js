const InvariantError = require("../../../exceptions/InvariantError");
const {
  PostRequisitionPayloadSchema,
  PutRequisitionPayloadSchema,
} = require("./schema");

const RequisitionsValidator = {
  validatePostRequisitionPayload: (payload) => {
    const validationResult = PostRequisitionPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutRequisitionPayload: (payload) => {
    const validationResult = PutRequisitionPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = RequisitionsValidator;
