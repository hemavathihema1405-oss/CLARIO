import { ApiError } from "../utils/ApiError.js";

// validate({ body: schema, query: schema, params: schema })
export const validate = (schemas) => (req, _res, next) => {
  for (const part of ["params", "query", "body"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, details[0]?.message || "Invalid input.", details));
    }
    req[part] = result.data;
  }
  next();
};
