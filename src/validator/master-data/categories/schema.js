const Joi = require("joi");

const PostCategoryPayloadSchema = Joi.object({
  category_name: Joi.string().trim().required(),
  created_by: Joi.string().trim().allow(null, ""),
});
const PutCategoryPayloadSchema = Joi.object({
  category_name: Joi.string().trim().required(),
  changed_by: Joi.string().trim().allow(null, ""),
});

module.exports = { PostCategoryPayloadSchema, PutCategoryPayloadSchema };
