const Joi = require("joi");

const PostFreightPayloadSchema = Joi.object({
  iv_id: Joi.string().allow(null, ""),
  supplier_id: Joi.string().required(),
  date: Joi.date().required(),
  total: Joi.number().precision(2).allow(null, ""),
  description: Joi.string().max(200).trim().allow("", null),
  created_by: Joi.string().trim().allow(null, ""),
});

module.exports = {
  PostFreightPayloadSchema,
};
