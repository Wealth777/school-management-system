# Backend

## Initial Platform Owner account

Set these variables in the backend .env file before seeding:

- ADMIN_NAME
- ADMIN_EMAIL
- ADMIN_PASSWORD

Use a unique password with at least 12 characters. The example values in .env.example are placeholders and must be replaced.

Run the seed command from the backend directory:

```sh
npm run seed:admin
```

The command connects through the shared MongoDB configuration, creates the unique Platform Owner account once, hashes its password, and closes the database connection. If a Platform Owner already exists, the command leaves the account unchanged. It never resets the password.

## Platform Owner API

All routes use the configured API prefix, which defaults to /api/v1.

- POST /api/v1/admin/auth/login
- POST /api/v1/admin/auth/refresh
- POST /api/v1/admin/auth/logout
- GET /api/v1/admin/auth/me
- GET /api/v1/admin/profile
- PATCH /api/v1/admin/profile

Login accepts email and password. The access token is returned in the JSON response. The refresh token is stored in an HTTP-only cookie. Protected routes require an Authorization: Bearer <access-token> header.

The refresh endpoint reads the HTTP-only cookie, validates the refresh token against the current account and stored token hash, and rotates the refresh token on every successful request. Refresh tokens are single-use. Logout increments the account token version, invalidating outstanding access tokens, removes the stored refresh-token hash, and clears the refresh cookie.

Profile updates accept partial changes to personal, contact, and professional fields. Authentication email, password, role, account status, and account identifiers are not editable through the profile endpoint.

Profile completion requires first name, last name, phone number, residential address, city, state, country, job title, and biography. All other profile fields are optional.

## Verification

Run npm test and npm run check from this directory. A running MongoDB instance is required to execute the seed command and API integration flows.

## Runtime

Node.js 24 or later is required by the current dependency set.

## Super Admin school management

All school management routes require a Platform Owner access token, except the public school administrator setup and login routes.

- POST /api/v1/admin/schools
- GET /api/v1/admin/schools
- GET /api/v1/admin/schools/statistics
- GET /api/v1/admin/schools/:schoolId
- PATCH /api/v1/admin/schools/:schoolId/approve
- PATCH /api/v1/admin/schools/:schoolId/reject
- PATCH /api/v1/admin/schools/:schoolId/reconsider
- PATCH /api/v1/admin/schools/:schoolId/activate
- PATCH /api/v1/admin/schools/:schoolId/suspend
- PATCH /api/v1/admin/schools/:schoolId/deactivate
- GET /api/v1/admin/schools/:schoolId/activities
- GET /api/v1/admin/activities

School creation requires name, email, phoneNumber, and initial administrator details. Administrator details can come from the administrator object or proprietor details. The API returns a one-time account setup token to the authenticated Platform Owner. Share this token securely with the initial school administrator. It expires after 24 hours and can only be redeemed once.

Initial school administrator endpoints:

- POST /api/v1/school/auth/setup
- POST /api/v1/school/auth/login

School login requires schoolId, email, and password. Protected school routes must use authenticateSchool middleware. This middleware checks the administrator account and reloads the school's current registration and operational status from MongoDB on each request.

School access is permitted only when registrationStatus is not rejected and status is active. A pending registration with an active operational status is allowed. Approval does not automatically activate a suspended or deactivated school. Activating a rejected school does not restore access until its registration status is reconsidered.

School creation, status changes, and review actions use MongoDB transactions. Use a MongoDB replica set or sharded deployment for these operations. School, school administrator, and activity indexes are created during database connection.

Swagger documentation is available at /api-docs.

## School registration migration

School contact email is optional and is not used as a unique school identifier. The proprietor email is the identity used by the self-registration and verification flow.

Before deploying the updated schema to an existing database, run:

```sh
npm run migrate:school-email-index
```

This drops the legacy unique index on `schools.email`. It does not delete or modify existing school records.

## Public school self-registration

The registration flow uses these endpoints:

- POST /api/v1/school/register
- POST /api/v1/school/auth/verify-email
- POST /api/v1/school/auth/resend-verification

The registration endpoint accepts multipart form data. Required fields are `name`, `phoneNumber`, `proprietorFullName`, and `proprietorEmail`. Optional fields include `email` (school contact email), `schoolType`, `website`, `alternativePhoneNumber`, `location` (JSON object), `configuration` (JSON object), `proprietorPhoneNumber`, and `logo`.

The proprietor email is normalized and identifies a shared proprietor account. A proprietor account can be linked to multiple schools. School email and government registration number are optional and are not used to prevent duplicate registrations. The API generates the school ID.

Logo uploads accept JPEG, PNG, and WEBP files up to 5MB. The backend checks the file signature before sending the image to Cloudinary. Cloudinary stores logos in `school-management/schools/logos`.

Email verification codes contain six digits, expire after ten minutes, allow five attempts, and are single-use. Resend requests have a 60-second cooldown. The verification code and its hash are never included in API responses. If SMTP delivery fails, the school registration stays saved and the proprietor can request another code.

Configure these environment variables in the deployment environment:

- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET
- SMTP_HOST
- SMTP_PORT
- SMTP_SECURE
- SMTP_USER
- SMTP_PASSWORD
- EMAIL_FROM

A self-registered school cannot access protected school routes until its proprietor verifies the email. Verification does not replace the existing Super Admin approval and operational-status controls.

## School logo administration

Platform Owner endpoints:

- PATCH /api/v1/admin/schools/:schoolId/logo
- DELETE /api/v1/admin/schools/:schoolId/logo

Both endpoints require a Platform Owner access token.

## Proprietor account access

After verifying the proprietor email, create the account's first password:

- POST /api/v1/school/auth/set-proprietor-password

The endpoint only permits first-time password creation. It does not reset an existing password.

A proprietor signs in to a selected school with:

- POST /api/v1/school/auth/proprietor-login

The request includes `schoolId`, `email`, and `password`. The email identifies the proprietor account. The school ID selects one school linked to that proprietor. The returned access token is scoped to the selected school and works with the existing `authenticateSchool` middleware.

Proprietors can revoke all their active sessions with:

- POST /api/v1/school/auth/proprietor-logout

This endpoint requires a proprietor access token. It increments the proprietor token version, invalidating tokens issued for all linked schools.
