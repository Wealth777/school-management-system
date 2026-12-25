# School subdomain routing and deployment

## Portal address

Each school receives a unique slug derived from its abbreviation. The portal address is generated from:

`APP_PROTOCOL://{schoolSlug}.{APP_BASE_DOMAIN}`

The application does not hardcode the production domain. Configure `APP_BASE_DOMAIN` and `APP_PROTOCOL` in the backend environment.

## Environment

- `APP_BASE_DOMAIN`: hostname only, without protocol, path, or port. Example: `edossier.app`.
- `APP_PROTOCOL`: `https` in production. Use `http` for local development.
- `TRUST_PROXY`: set only to the exact trusted proxy hop count or setting required by the deployment platform.
- `CORS_ORIGINS`: comma-separated fixed origins. Valid school portal origins under the configured base domain are also accepted.

For local testing, set `APP_BASE_DOMAIN=localhost`, `APP_PROTOCOL=http`, and use a hostname such as `scict.localhost:5000`. If the local operating system does not resolve wildcard localhost subdomains, add a local hosts entry for the test slug or use a local reverse proxy that routes the wildcard host to the backend.

## Tenant resolution and security

School authentication endpoints resolve the tenant from the HTTP Host header before processing credentials. The middleware reads `req.headers.host` and does not use `X-Forwarded-Host` as tenant identity. A trusted reverse proxy must preserve the original Host header when forwarding requests.

The resolved school document is attached to `req.school`. Authentication verifies the JWT school reference against this resolved school on every authenticated school request. Client-supplied school identifiers are not accepted as tenant proof.

The platform owner API remains on the platform host and does not require a school subdomain.

## Production DNS and hosting

1. Create a wildcard DNS record such as `*.edossier.app` pointing to the frontend ingress or reverse proxy.
2. Create the apex/base-domain DNS record separately if the public registration page uses it.
3. Provision a wildcard TLS certificate for `*.edossier.app`, plus the apex domain where needed.
4. Configure the ingress or reverse proxy to route all school subdomains to the same frontend deployment and shared backend API.
5. Configure the frontend host routing to read the school subdomain and load the matching school portal.
6. Configure the backend proxy to preserve the Host header. Set Express `TRUST_PROXY` only for trusted infrastructure.
7. Set `APP_BASE_DOMAIN`, `APP_PROTOCOL=https`, `CORS_ORIGINS`, `CLIENT_URL`, and `API_SERVER_URL` in production.
8. If authentication cookies are introduced, set a secure cookie policy and explicitly configure the cookie domain. Do not broaden cookie scope without a cross-subdomain security review.

Changing backend configuration does not create DNS records, certificates, or hosting routes. Those steps must be completed in the DNS, TLS, and hosting providers.

## Slug migration

Run `npm run migrate:school-slugs` after deploying the schema change and before routing existing schools through their subdomains. The migration stops on missing abbreviations, reserved names, or duplicate slugs. Resolve those conflicts explicitly. It never silently assigns a different school identity.

## API behavior

- Public registration still uses the platform registration host.
- School administrator and proprietor login require the matching school subdomain.
- The login request body contains email and password. Do not send a schoolId or schoolSlug as a tenant selector.
- School-specific JWTs include the internal school ID and the resolved tenant slug.
- The school slug availability and update endpoints are platform-owner-only.
