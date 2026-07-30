const Joi = require("joi");

const PostAdjustmentPayloadSchema = Joi.object({
  adj_date: Joi.date().required(),
  location_id: Joi.string().required(),
  reason: Joi.string().max(200).trim().required(),
  created_by: Joi.string().required(),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        current_stock: Joi.number().precision(2).required(),
        qty_change: Joi.number().precision(2).required(),
        unit_id: Joi.string().required(),
        description: Joi.string().max(200).trim().allow("", null),
      }),
    )
    .min(1)
    .required(),
});
const PutAdjustmentPayloadSchema = Joi.object({
  adj_date: Joi.date().required(),
  location_id: Joi.string().required(),
  reason: Joi.string().max(200).trim().required(),
  changed_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        current_stock: Joi.number().precision(2).required(),
        qty_change: Joi.number().precision(2).required(),
        unit_id: Joi.string().required(),
        description: Joi.string().max(200).trim().allow("", null),
      }),
    )
    .min(1)
    .required(),
});

module.exports = {
  PostAdjustmentPayloadSchema,
  PutAdjustmentPayloadSchema,
};
