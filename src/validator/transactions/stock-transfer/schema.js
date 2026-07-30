const Joi = require("joi");

const PostStockTransferPayloadSchema = Joi.object({
  do_id: Joi.string().required(),
  transfer_date: Joi.date().required(),
  from_loc_id: Joi.string().required(),
  to_loc_id: Joi.string().required(),
  description: Joi.string().max(200).trim().allow("", null),
  created_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        qty: Joi.number().precision(2).required(),
        unit_id: Joi.string().required(),
        do_detail_id: Joi.string().required(),
      }),
    )
    .min(1)
    .required(),
});
const PutStockTransferPayloadSchema = Joi.object({
  transfer_date: Joi.date().required(),
  from_loc_id: Joi.string().required(),
  to_loc_id: Joi.string().required(),
  description: Joi.string().max(200).trim().allow("", null),
  changed_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        qty: Joi.number().precision(2).required(),
        unit_id: Joi.string().required(),
        do_detail_id: Joi.string().required(),
      }),
    )
    .min(1)
    .required(),
});

module.exports = {
  PostStockTransferPayloadSchema,
  PutStockTransferPayloadSchema,
};
