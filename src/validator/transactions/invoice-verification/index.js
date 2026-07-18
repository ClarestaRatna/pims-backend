const InvariantError = require("../../../exceptions/InvariantError");
const { PostInvoiceVerificationsPayloadSchema } = require("./schema");

const InvoiceVerificationsValidator = {
  validatePostInvoiceVerificationPayload: (payload) => {
    const validationResult =
      PostInvoiceVerificationsPayloadSchema.validate(payload);
    if (validationResult.error) {
      throw new InvariantError(validationResult.error.message);
    }
  },
};

module.exports = InvoiceVerificationsValidator;
