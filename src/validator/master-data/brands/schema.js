const Joi = require("joi");

const PostBrandPayloadSchema = Joi.object({
  brand_name: Joi.string().trim().required(),
  created_by: Joi.string().trim().allow(null, ""),
});
const PutBrandPayloadSchema = Joi.object({
  brand_name: Joi.string().trim().required(),
  changed_by: Joi.string().trim().allow(null, ""),
});

module.exports = { PostBrandPayloadSchema, PutBrandPayloadSchema };
