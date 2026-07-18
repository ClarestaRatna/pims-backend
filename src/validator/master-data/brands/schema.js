const Joi = require("joi");

const PostBrandPayloadSchema = Joi.object({
  brand_name: Joi.string().trim().required(),
});
const PutBrandPayloadSchema = Joi.object({
  brand_name: Joi.string().trim().required(),
});

module.exports = { PostBrandPayloadSchema, PutBrandPayloadSchema };
