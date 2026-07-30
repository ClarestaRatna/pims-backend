const Joi = require("joi");

const PostProductPayloadSchema = Joi.object({
  first_description: Joi.string().min(1).max(50).trim().required(),
  height: Joi.number().precision(2).allow(null, ""),
  width: Joi.number().precision(2).allow(null, ""),
  weight: Joi.number().precision(2).allow(null, ""),
  brand_id: Joi.string().min(1).max(10).trim().allow(null, ""),
  category_id: Joi.string().min(1).max(10).trim().required(),
  unit_id: Joi.string().min(1).max(10).trim().required(),
  weight_per_base_unit: Joi.number().precision(2).allow(null),
  full_description: Joi.string().trim().required(),
  min_stock: Joi.number().integer().min(0).default(0).required(),
  status: Joi.boolean().default(true).required(),
  created_by: Joi.string().trim().allow(null, ""),
});
const PutProductPayloadSchema = Joi.object({
  first_description: Joi.string().min(1).max(50).trim().required(),
  height: Joi.number().precision(2).allow(null, ""),
  width: Joi.number().precision(2).allow(null, ""),
  weight: Joi.number().precision(2).allow(null, ""),
  brand_id: Joi.string().min(1).max(10).trim().allow(null, ""),
  category_id: Joi.string().min(1).max(10).trim().required(),
  unit_id: Joi.string().min(1).max(10).trim().required(),
  weight_per_base_unit: Joi.number().precision(2).allow(null),
  full_description: Joi.string().trim().required(),
  min_stock: Joi.number().integer().min(0).default(0).required(),
  changed_by: Joi.string().trim().allow(null, ""),
});

module.exports = { PostProductPayloadSchema, PutProductPayloadSchema };
