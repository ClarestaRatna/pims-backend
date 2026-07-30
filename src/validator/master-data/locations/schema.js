const Joi = require("joi");

const PostLocationPayloadSchema = Joi.object({
  location_name: Joi.string().min(1).max(20).trim().required(),
  address: Joi.string().max(200).trim().allow(null, ""),
  contact_person: Joi.string().min(1).max(50).trim().allow(null, ""),
  phone: Joi.string().min(7).max(13).allow(null, ""),
  status: Joi.boolean().default(true).required(),
  created_by: Joi.string().trim().allow(null, ""),
});
const PutLocationPayloadSchema = Joi.object({
  location_name: Joi.string().min(1).max(20).trim().required(),
  address: Joi.string().max(200).trim().allow(null, ""),
  contact_person: Joi.string().min(1).max(50).trim().allow(null, ""),
  phone: Joi.string().min(7).max(13).allow(null, ""),
  changed_by: Joi.string().trim().allow(null, ""),
});

module.exports = { PostLocationPayloadSchema, PutLocationPayloadSchema };
