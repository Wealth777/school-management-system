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
