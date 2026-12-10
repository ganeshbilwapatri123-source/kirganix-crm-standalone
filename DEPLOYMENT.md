# Kirganix CRM — independent employee login

This is a prepared deployment candidate, not a confirmed live service. The existing ChatGPT Site is unchanged.

## Hosting

Use a dedicated Supabase project for this CRM. Do not reuse Campusoraa's database or authentication project. Disable public user signups in Supabase Auth. Accounts are created by the Founder through the server-side admin API only. Review the Supabase password/session policies before inviting employees.

Deploy this directory as a Node web service on Render. `render.yaml` contains the service configuration. The build runs locked dependencies, syntax checks and tests; startup applies the versioned PostgreSQL migration and starts the server. The first migration is not idempotent by itself: the migration runner records it under an advisory lock.

Required private environment settings are listed in `.env.example`. `DATABASE_URL` must be a PostgreSQL connection available to Render, such as the Supabase pooler URI. Use verified TLS and never disable certificate checking. `APP_ORIGIN` must exactly match the HTTPS service origin, with no trailing slash. Keep the service-role key and database credentials server-side. Render generates `CRM_SETUP_TOKEN`; do not place it in a URL or public build variable. No secrets are included in this repository.

When the service is healthy, the owner opens `/setup` and enters the private setup token and a chosen Founder password themselves. The login ID is the configured `CRM_FOUNDER_EMAIL`. Once a Founder exists, setup is permanently refused at application level; remove the setup-token environment value after successful setup.

## Team workflow

Founder: Manage team → Create account → name, email/login ID, Manager or Sales role, and temporary password. Deliver credentials to the intended employee through a private channel. Do not send them here. The first sign-in requires the employee to change their temporary password. Founder can reset an employee password; a reset invalidates old-session access through a provider-verified password version. Current passwords are required for self-service changes. Supabase stores the password hashes; the CRM stores membership, never plaintext passwords.

Supabase handles authentication and token refresh; cookies are HttpOnly, SameSite=Lax and Secure in production. The server verifies provider identity before forwarding requests to the CRM authorization layer. No ChatGPT account or Site viewer grant is used on the new host. PostgreSQL tables have RLS enabled and no direct browser-role grants. All CRM access is through the authorized server.

Before switching employee traffic, verify live Founder setup, a Manager and Sales login, first-password change, lead isolation, deactivation, CSV imports, exports and quotation/project workflow against the dedicated staging database. Local unit tests cannot establish that a remote Supabase/Render deployment is correctly configured.

## Existing records

The current Sites database and the new PostgreSQL database are separate. Do not silently replace existing data. Export and review existing CRM records before any migration. Browser-only demo records are not imported. Keep the existing private Site available until the owner confirms the new host works and the migration is reconciled.

Live Meta integration and background email/SMS notifications still require separate setup. In-app follow-ups, CSV intake and existing CRM functionality are retained. Provider costs and plan limitations must be checked before selecting a plan; no paid service has been purchased or enabled by this code preparation.
