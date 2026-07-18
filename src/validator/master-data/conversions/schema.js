const Joi = require("joi");

const PostConversionPayloadSchema = Joi.object({
  unit_id: Joi.string().min(1).max(10).trim().required(),
  volume: Joi.number().positive().integer().required(),
});
const PutConversionPayloadSchema = Joi.object({
  unit_id: Joi.string().min(1).max(10).trim().required(),
  volume: Joi.number().positive().integer().required(),
});

module.exports = { PostConversionPayloadSchema, PutConversionPayloadSchema };
