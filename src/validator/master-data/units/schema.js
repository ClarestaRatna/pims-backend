const Joi = require("joi");
const PostUnitPayloadSchema = Joi.object({
  unit_name: Joi.string().min(1).max(50).required(),
  created_by: Joi.string().trim().allow(null, ""),
});
const PutUnitPayloadSchema = Joi.object({
  unit_name: Joi.string().min(1).max(50).trim().required(),
  changed_by: Joi.string().trim().allow(null, ""),
});
module.exports = { PostUnitPayloadSchema, PutUnitPayloadSchema };
