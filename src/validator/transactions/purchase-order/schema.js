const Joi = require("joi");

const PostPurchaseOrdersPayloadSchema = Joi.object({
  po_date: Joi.date().iso().required(),
  supplier_id: Joi.string().required(),
  payment_type: Joi.string().required(),
  expected_arrival_date: Joi.date().iso().allow(null, ""),
  total_weight: Joi.number().precision(2).required(),
  include_tax: Joi.boolean().default(false).required(),
  tax_value: Joi.number().precision(2).default(0).required(),
  total: Joi.number().precision(2).required(),
  discount: Joi.number().precision(2).default(0).required(),
  grand_total: Joi.number().precision(2).required(),
  created_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        pr_id: Joi.string().allow(null, ""),
        product_id: Joi.string().required(),
        order_qty: Joi.number().precision(2).required(),
        unit_id: Joi.string().required(),
        base_unit_qty: Joi.number().precision(2).default(0).required(),
        item_weight: Joi.number().precision(2).allow(null),
        price: Joi.number().precision(2).default(0).allow(null),
        subtotal: Joi.number().precision(2).default(0),
        description: Joi.string().max(200).trim().allow("", null),
      }),
    )
    .min(1)
    .required(),
});
const PutPurchaseOrdersPayloadSchema = Joi.object({
  po_date: Joi.date().iso().required(),
  supplier_id: Joi.string().required(),
  payment_type: Joi.string().required(),
  expected_arrival_date: Joi.date().iso().allow(null, ""),
  total_weight: Joi.number().precision(2).required(),
  include_tax: Joi.boolean().default(false).required(),
  tax_value: Joi.number().precision(2).default(0).required(),
  total: Joi.number().precision(2).required(),
  discount: Joi.number().precision(2).default(0).required(),
  grand_total: Joi.number().precision(2).required(),
  changed_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        pr_id: Joi.string().allow(null, ""),
        product_id: Joi.string().required(),
        order_qty: Joi.number().precision(2).default(0).required(),
        unit_id: Joi.string().required(),
        base_unit_qty: Joi.number().precision(2).required(),
        item_weight: Joi.number().precision(2).allow(null),
        price: Joi.number().precision(2).default(0).allow(null),
        subtotal: Joi.number().precision(2).default(0),
        description: Joi.string().max(200).trim().allow("", null),
      }),
    )
    .min(1)
    .required(),
});

module.exports = {
  PostPurchaseOrdersPayloadSchema,
  PutPurchaseOrdersPayloadSchema,
};
