const Joi = require("joi");

const UserPayloadSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
  role_id: Joi.number().required(),
});
const UpdatePasswordPayloadSchema = Joi.object({
  new_password: Joi.string().required(),
  confirm_password: Joi.string().required(),
});

module.exports = { UserPayloadSchema, UpdatePasswordPayloadSchema };
