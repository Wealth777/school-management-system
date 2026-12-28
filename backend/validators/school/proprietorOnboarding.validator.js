const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9\s().-]{6,23}$/;
const issue = (message, field) => ({ message, path: [field] });
const schema = (validate) => ({ validate });
const submitSchema = schema((body = {}) => {
  const token = typeof body.token === "string" ? body.token.trim() : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phoneNumber = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
  const errors = [];
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) errors.push(issue("A valid invitation token is required", "token"));
  if (!fullName || fullName.length > 160) errors.push(issue("Full name is required and must not exceed 160 characters", "fullName"));
  if (!EMAIL.test(email)) errors.push(issue("A valid email address is required", "email"));
  if (phoneNumber && !PHONE.test(phoneNumber)) errors.push(issue("Enter a valid phone number", "phoneNumber"));
  const value = { token, fullName, email, phoneNumber };
  return errors.length ? { value, error: { details: errors } } : { value };
});
const verifySchema = schema((body = {}) => {
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const otp = typeof body.otp === "string" ? body.otp.trim() : "";
  const errors = [];
  if (!EMAIL.test(email)) errors.push(issue("A valid email address is required", "email"));
  if (!/^\d{6}$/.test(otp)) errors.push(issue("A six-digit OTP is required", "otp"));
  const value = { email, otp };
  return errors.length ? { value, error: { details: errors } } : { value };
});
const resendSchema = schema((body = {}) => {
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const value = { email };
  return EMAIL.test(email) ? { value } : { value, error: { details: [issue("A valid email address is required", "email")] } };
});
const reasonSchema = schema((body = {}) => {
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const value = { reason };
  return reason && reason.length <= 1000 ? { value } : { value, error: { details: [issue("A reason is required and must not exceed 1000 characters", "reason")] } };
});
module.exports = { submitSchema, verifySchema, resendSchema, reasonSchema };
