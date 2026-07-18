const Joi = require("joi");

const PostCategoryPayloadSchema = Joi.object({
  category_name: Joi.string().trim().required(),
});
const PutCategoryPayloadSchema = Joi.object({
  category_name: Joi.string().trim().required(),
});

module.exports = { PostCategoryPayloadSchema, PutCategoryPayloadSchema };
