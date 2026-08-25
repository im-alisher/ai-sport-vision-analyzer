# Security Policy

## Reporting a vulnerability

Please do not disclose suspected vulnerabilities in a public issue. Use
GitHub's private vulnerability reporting feature for this repository when it is
available. Include reproduction steps, affected versions, and the potential
impact.

## Deployment scope

SportVision is designed for trusted, self-hosted use. The API and vision worker
bind to `127.0.0.1` by default and do not include user authentication. Do not
expose them directly to the public internet. For remote deployments, place the
services behind an authenticated reverse proxy, restrict request rates and
upload sizes, and configure `CORS_ORIGIN` explicitly.
