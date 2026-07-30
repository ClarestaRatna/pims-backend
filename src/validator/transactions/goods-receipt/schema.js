const Joi = require("joi");

const PostGoodsReceiptPayloadSchema = Joi.object({
  gr_date: Joi.date().required(),
  supplier_id: Joi.string().required(),
  location_id: Joi.string().required(),
  total_weight: Joi.number().precision(2).required(),
  description: Joi.string().max(200).trim().allow("", null),
  created_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        po_id: Joi.string().allow(null, ""),
        po_detail_id: Joi.string().allow(null, "").optional(),
        product_id: Joi.string().required(),
        qty: Joi.number().precision(2).required(),
        ball_qty: Joi.number().precision(2).allow(null),
        qty_per_ball: Joi.number().precision(2).allow(null),
        unit_id: Joi.string().required(),
        received_weight: Joi.number().precision(2).required(),
      }),
    )
    .min(1)
    .required(),
});
const PutGoodsReceiptPayloadSchema = Joi.object({
  gr_date: Joi.date().required(),
  supplier_id: Joi.string().required(),
  location_id: Joi.string().required(),
  total_weight: Joi.number().precision(2).required(),
  description: Joi.string().max(200).trim().allow("", null),
  changed_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        po_id: Joi.string().allow(null, ""),
        po_detail_id: Joi.string().allow(null, "").optional(),
        product_id: Joi.string().required(),
        qty: Joi.number().precision(2).required(),
        ball_qty: Joi.number().precision(2).allow(null),
        qty_per_ball: Joi.number().precision(2).allow(null),
        unit_id: Joi.string().required(),
        received_weight: Joi.number().precision(2).required(),
      }),
    )
    .min(1)
    .required(),
});

module.exports = {
  PostGoodsReceiptPayloadSchema,
  PutGoodsReceiptPayloadSchema,
};
