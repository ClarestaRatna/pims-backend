const Joi = require("joi");

const PostDeliveryOrderPayloadSchema = Joi.object({
  do_date: Joi.date().required(),
  location_id: Joi.string().required(),
  description: Joi.string().max(200).trim().allow("", null),
  created_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        so_id: Joi.string().allow("", null),
        product_id: Joi.string().required(),
        qty: Joi.number().precision(2).required(),
        unit_id: Joi.string().required(),
        gr_detail_id: Joi.string().allow("", null),
      }),
    )
    .min(1)
    .required(),
});
const PutDeliveryOrderPayloadSchema = Joi.object({
  do_date: Joi.date().required(),
  location_id: Joi.string().required(),
  description: Joi.string().max(200).trim().allow("", null),
  changed_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        so_id: Joi.string().allow("", null),
        product_id: Joi.string().required(),
        qty: Joi.number().precision(2).required(),
        unit_id: Joi.string().required(),
        gr_detail_id: Joi.string().allow("", null),
      }),
    )
    .min(1)
    .required(),
});

module.exports = {
  PostDeliveryOrderPayloadSchema,
  PutDeliveryOrderPayloadSchema,
};
