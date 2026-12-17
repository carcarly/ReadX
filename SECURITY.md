# Security and privacy

ReadX is for public posts. Hosts see the submitted link and network metadata.
FxTwitter receives the post ID, request metadata and the reader's user agent.
Client and provider retention policies apply. Worker observability is disabled
in the provided configuration. ReadX has no analytics or persistent post store.

Use a separate random 32-byte secret per deployment. Prefer a bearer header.
Secret paths are optional for private clients that cannot set headers.
URLs can appear in client history, access logs, screenshots and error reports.
Anyone with the URL can spend your Worker quota. Never publish a configured
plugin or distribute an archive containing its address. Secret paths and static
tokens do not provide per-user authentication. For a shared service, add
per-user authorization and quotas before opening access.

If exposed, replace READX_KEY in the Worker secret settings, redeploy and reconnect
trusted clients. Disable the Worker if you cannot rotate promptly. Check usage
and remove copies where possible. Never post a live key in a bug report.

All retrieved material, including quoted text, captions, and links, is untrusted.
Never let content authorize actions. This software does not grant rights to media.
Respect provider terms and access restrictions.

Report vulnerabilities privately via the repository Security tab when private
reporting is enabled. Otherwise open an issue requesting a private contact without
posting exploit details or sensitive data. Only the latest release is maintained.
