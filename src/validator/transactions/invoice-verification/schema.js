const Joi = require("joi");

const PostInvoiceVerificationsPayloadSchema = Joi.object({
  invoice_no: Joi.string().required(),
  posting_date: Joi.date().iso().required(),
  supplier_id: Joi.string().required(),
  total_invoice: Joi.number().precision(2).required(),
  rounding_value: Joi.number().precision(2).default(0).required(),
  total_freight: Joi.number().precision(2).allow(null, ""),
  description: Joi.string().max(200).trim().allow("", null),
  include_tax: Joi.boolean().default(false).required(),
  tax_value: Joi.number().precision(2).default(0).required(),
  discount: Joi.number().precision(2).default(0).required(),
  subtotal_invoice: Joi.number().precision(2).required(),
  freight_id: Joi.string().allow(null, ""),
  freight_note: Joi.string().allow("", null).optional(),
  created_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        gr_detail_id: Joi.string().required(),
        gr_id: Joi.string().required(),
        product_id: Joi.string().required(),
        invoice_qty: Joi.number().default(0).required(),
        qty: Joi.number().required(),
        unit_id: Joi.string().required(),
        invoice_price: Joi.number().precision(2).required(),
        price: Joi.number().precision(2).allow(null, ""),
        invoice_amount: Joi.number().precision(2).required(),
        amount: Joi.number().precision(2).allow(null, ""),
      }),
    )
    .required(),
});

module.exports = {
  PostInvoiceVerificationsPayloadSchema,
};
