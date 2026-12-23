const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const issue = (message, field) => ({ message, path: field ? [field] : [] });
function makeSchema(fn) {
  return { validate(input) {
    const result = fn(input);
    return result.errors.length ? { value: result.value, error: { details: result.errors } } : { value: result.value };
  } };
}
function validateSetup(body = {}) {
  const errors = [];
  if (typeof body.setupToken !== "string" || body.setupToken.length < 32 || body.setupToken.length > 200) errors.push(issue("A valid setup token is required", "setupToken"));
  if (typeof body.password !== "string" || body.password.length < 12 || body.password.length > 128) errors.push(issue("Password must contain between 12 and 128 characters", "password"));
  return { value: { setupToken: body.setupToken, password: body.password }, errors };
}
function validateLogin(body = {}) {
  const errors = [];
  if (typeof body.schoolId !== "string" || !body.schoolId.trim()) errors.push(issue("School ID is required", "schoolId"));
  if (typeof body.email !== "string" || !EMAIL.test(body.email.trim())) errors.push(issue("A valid email is required", "email"));
  if (typeof body.password !== "string" || !body.password.length || body.password.length > 128) errors.push(issue("Password is required", "password"));
  return { value: { schoolId: typeof body.schoolId === "string" ? body.schoolId.trim() : body.schoolId, email: typeof body.email === "string" ? body.email.trim().toLowerCase() : body.email, password: body.password }, errors };
}

function validateProprietorPassword(body = {}) {
  const errors = [];
  if (typeof body.email !== "string" || !EMAIL.test(body.email.trim())) {
    errors.push(issue("A valid proprietor email is required", "email"));
  }
  if (typeof body.password !== "string" || body.password.length < 12 || body.password.length > 128) {
    errors.push(issue("Password must contain between 12 and 128 characters", "password"));
  }
  return {
    value: {
      email: typeof body.email === "string" ? body.email.trim().toLowerCase() : body.email,
      password: body.password,
    },
    errors,
  };
}

function validateProprietorLogin(body = {}) {
  const errors = [];
  if (typeof body.schoolId !== "string" || !body.schoolId.trim()) {
    errors.push(issue("School ID is required", "schoolId"));
  }
  if (typeof body.email !== "string" || !EMAIL.test(body.email.trim())) {
    errors.push(issue("A valid proprietor email is required", "email"));
  }
  if (typeof body.password !== "string" || !body.password.length || body.password.length > 128) {
    errors.push(issue("Password is required", "password"));
  }
  return {
    value: {
      schoolId: typeof body.schoolId === "string" ? body.schoolId.trim() : body.schoolId,
      email: typeof body.email === "string" ? body.email.trim().toLowerCase() : body.email,
      password: body.password,
    },
    errors,
  };
}

module.exports = {
  setupSchema: makeSchema(validateSetup),
  loginSchema: makeSchema(validateLogin),
  proprietorPasswordSchema: makeSchema(validateProprietorPassword),
  proprietorLoginSchema: makeSchema(validateProprietorLogin),
};
