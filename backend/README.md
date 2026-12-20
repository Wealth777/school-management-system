# Backend foundation

Copy .env.example to .env, set credentials, run npm ci, npm test, then npm run dev. The server validates configuration and connects to MongoDB before listening.

Health endpoints: GET /api/v1/health/live for liveness, GET /api/v1/health/ready for MongoDB readiness, and GET /api/v1/health for compact status. Swagger UI is available at /api-docs.

Authentication middleware verifies bearer access tokens. Authorization middleware checks role and permission claims. Final school-specific authentication rules belong to the later authentication/RBAC modules.

Production requires a unique JWT_SECRET of at least 32 characters, DATABASE_URL, the correct CORS origins, API_SERVER_URL, trusted proxy configuration, and secure cookies. Never commit .env files.
