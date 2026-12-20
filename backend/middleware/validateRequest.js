const AppError = require("../utils/AppError.js");


module.exports = (schemas) => async (req, res, next) => {
  try {
    for (const key of ["body", "params", "query"]) {
      const schema = schemas && schemas[key];

      if (!schema) continue;
      let value;

      if (typeof schema.validateAsync === "function")
        value = await schema.validateAsync(req[key], {
          abortEarly: false,
          stripUnknown: true,
        });
      else if (typeof schema.validate === "function") {
        const out = await schema.validate(req[key], {
          abortEarly: false,
          stripUnknown: true,
        });
        if (out && out.error) throw out.error;
        value =
          out && Object.prototype.hasOwnProperty.call(out, "value")
            ? out.value
            : out;
      } else throw new TypeError("Invalid " + key + " validation schema");

      if (value !== undefined)
        Object.defineProperty(req, key, {
          configurable: true,
          enumerable: true,
          writable: true,
          value,
        });
    }
    
    return next();
  } catch (err) {
    return next(
      new AppError(
        "Request validation failed",
        422,
        err.details || err.errors || [{ message: err.message }],
      ),
    );
  }
};
