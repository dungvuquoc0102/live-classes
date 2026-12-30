import * as z from "zod";

export function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const { formErrors, fieldErrors } = z.flattenError(result.error);
      return res.status(400).json({
        message: "Dữ liệu không hợp lệ.",
        formErrors,
        fieldErrors,
      });
    }

    req.validated = { ...req.validated, [source]: result.data };
    next();
  };
}
