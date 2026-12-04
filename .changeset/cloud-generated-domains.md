---
"@aether-mailer/server": minor
"@aether-mailer/app": minor
---

Add aether-mailer Cloud generated hostnames: applications deployed on managed Cloud
receive a stable `<application>.aether-mailer.app` URL. Allocation is atomic (unique
hostname index with collision suffixes), survives redeployments, is routed
through the existing Traefik file provider and provisioned over HTTPS. The
central `*.aether-mailer.app` wildcard is bootstrapped through the AetherMailer API with
a scoped token, and released hostnames are kept as tombstones so a name can
never be reused by another tenant.
