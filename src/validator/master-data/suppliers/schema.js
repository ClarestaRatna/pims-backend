const Joi = require("joi");

const PostSupplierPayloadSchema = Joi.object({
  supplier_name: Joi.string().min(1).max(100).trim().required(),
  contact_person: Joi.string().min(1).max(100).trim().allow(null, ""),
  phone: Joi.string().min(7).max(13).allow(null, ""),
  company_number: Joi.string().min(7).max(13).allow(null, ""),
  email: Joi.string().email({ tlds: true }).allow(null, ""),
  address: Joi.string().max(200).trim().allow(null, ""),
  beneficiary_bank: Joi.string().max(30).trim().allow(null, ""),
  account_number: Joi.string().max(30).trim().allow(null, ""),
  beneficiary_name: Joi.string().max(50).trim().allow(null, ""),
  bank_address: Joi.string().max(100).trim().allow(null, ""),
  country: Joi.string().max(60).trim().allow(null, ""),
  purchase_moq: Joi.number().positive().precision(2).allow(null, ""),
  lead_time_days: Joi.number().min(0).integer().allow(null, ""),
  status: Joi.boolean().default(true).required(),
  created_by: Joi.string().trim().allow(null, ""),
}).options({ convert: true });
const PutSupplierPayloadSchema = Joi.object({
  supplier_name: Joi.string().min(1).max(50).trim().required(),
  contact_person: Joi.string().min(1).max(50).trim().allow(null, ""),
  phone: Joi.string().min(7).max(13).allow(null, ""),
  company_number: Joi.string().min(7).max(13).allow(null, ""),
  email: Joi.string().email({ tlds: true }).allow(null, ""),
  address: Joi.string().max(200).trim().allow(null, ""),
  beneficiary_bank: Joi.string().max(30).trim().allow(null, ""),
  account_number: Joi.string().max(30).trim().allow(null, ""),
  beneficiary_name: Joi.string().max(50).trim().allow(null, ""),
  bank_address: Joi.string().max(100).trim().allow(null, ""),
  country: Joi.string().max(60).trim().allow(null, ""),
  purchase_moq: Joi.number().positive().precision(2).allow(null, ""),
  lead_time_days: Joi.number().min(0).integer().allow(null, ""),
  changed_by: Joi.string().trim().allow(null, ""),
}).options({ convert: true });

module.exports = { PostSupplierPayloadSchema, PutSupplierPayloadSchema };
