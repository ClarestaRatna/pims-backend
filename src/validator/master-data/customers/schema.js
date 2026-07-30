const Joi = require("joi");

const PostCustomerPayloadSchema = Joi.object({
  cust_name: Joi.string().min(1).max(100).trim().required(),
  phone: Joi.string().min(7).max(13).allow(null, ""),
  email: Joi.string().email({ tlds: true }).allow(null, ""),
  address: Joi.string().max(200).trim().allow(null, ""),
  status: Joi.boolean().default(true).required(),
  created_by: Joi.string().trim().allow(null, ""),
});
const PutCustomerPayloadSchema = Joi.object({
  cust_name: Joi.string().min(1).max(100).trim().required(),
  phone: Joi.string().min(7).max(13).allow(null, ""),
  email: Joi.string().email({ tlds: true }).allow(null, ""),
  address: Joi.string().max(200).trim().allow(null, ""),
  changed_by: Joi.string().trim().allow(null, ""),
});

module.exports = { PostCustomerPayloadSchema, PutCustomerPayloadSchema };
