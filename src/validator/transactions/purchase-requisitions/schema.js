const Joi = require("joi");

const PostRequisitionPayloadSchema = Joi.object({
  request_date: Joi.date().required(),
  created_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        required_date: Joi.date().iso().allow(null),
        qty_requested: Joi.number().positive().precision(2).required(),
        fulfilled_qty: Joi.number().default(0).allow(null),
        unit_id: Joi.string().required(),
        received_date: Joi.date().iso().allow(null),
        description: Joi.string().max(200).trim().allow("", null),
      }),
    )
    .required(),
});
const PutRequisitionPayloadSchema = Joi.object({
  request_date: Joi.date().required(),
  changed_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        required_date: Joi.date().iso().allow(null),
        qty_requested: Joi.number().positive().precision(2).required(),
        fulfilled_qty: Joi.number().default(0).allow(null),
        unit_id: Joi.string().required(),
        received_date: Joi.date().iso().allow(null),
        description: Joi.string().max(200).trim().allow("", null),
      }),
    )
    .required(),
});

module.exports = {
  PostRequisitionPayloadSchema,
  PutRequisitionPayloadSchema,
};
