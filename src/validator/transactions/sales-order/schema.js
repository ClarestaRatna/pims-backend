const Joi = require("joi");

const PostSalesOrderPayloadSchema = Joi.object({
  cust_id: Joi.string().required(),
  so_date: Joi.date().required(),
  description: Joi.string().max(200).trim().allow("", null),
  created_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        order_qty: Joi.number().positive().precision(2).required(),
        unit_id: Joi.string().required(),
      }),
    )
    .min(1)
    .required(),
});
const PutSalesOrderPayloadSchema = Joi.object({
  cust_id: Joi.string().required(),
  so_date: Joi.date().required(),
  description: Joi.string().max(200).trim().allow("", null),
  changed_by: Joi.string().trim().allow(null, ""),
  details: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().required(),
        order_qty: Joi.number().positive().precision(2).required(),
        unit_id: Joi.string().required(),
      }),
    )
    .min(1)
    .required(),
});

module.exports = {
  PostSalesOrderPayloadSchema,
  PutSalesOrderPayloadSchema,
};
