const Joi = require("joi");

const PostInfoRecordPayloadSchema = Joi.object({
  supplier_id: Joi.string().min(1).max(10).trim().required(),
  product_id: Joi.string().min(1).max(10).trim().required(),
  supplier_product_code: Joi.string().trim().required(),
  supplier_product_name: Joi.string().trim().required(),
  status: Joi.boolean().default(true).required(),
});
const PutInfoRecordPayloadSchema = Joi.object({
  supplier_product_code: Joi.string().trim().required(),
  supplier_product_name: Joi.string().trim().required(),
});

module.exports = { PostInfoRecordPayloadSchema, PutInfoRecordPayloadSchema };
