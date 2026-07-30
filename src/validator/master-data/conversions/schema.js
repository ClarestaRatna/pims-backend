const Joi = require("joi");

const PostConversionPayloadSchema = Joi.object({
  unit_id: Joi.string().min(1).max(10).trim().required(),
  volume: Joi.number().positive().integer().required(),
  created_by: Joi.string().trim().allow(null, ""),
});
const PutConversionPayloadSchema = Joi.object({
  unit_id: Joi.string().min(1).max(10).trim().required(),
  volume: Joi.number().positive().integer().required(),
  changed_by: Joi.string().trim().allow(null, ""),
});

module.exports = { PostConversionPayloadSchema, PutConversionPayloadSchema };
