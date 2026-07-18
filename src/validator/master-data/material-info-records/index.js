const {
  PostInfoRecordPayloadSchema,
  PutInfoRecordPayloadSchema,
} = require("./schema");
const InvariantError = require("../../../exceptions/InvariantError");

const InfoRecordsValidator = {
  validatePostInfoRecordPayload: (payload) => {
    const validationResult = PostInfoRecordPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
  validatePutInfoRecordPayload: (payload) => {
    const validationResult = PutInfoRecordPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = InfoRecordsValidator;
