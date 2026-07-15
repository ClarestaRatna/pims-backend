const Joi = require("joi");
const PostUnitPayloadSchema = Joi.object({
  unit_name: Joi.string().min(1).max(50).required(),
});
const PutUnitPayloadSchema = Joi.object({
  unit_name: Joi.string().min(1).max(50).trim().required(),
});
module.exports = { PostUnitPayloadSchema, PutUnitPayloadSchema };
