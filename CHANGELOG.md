# Changelog

## 0.2.0 — guided installation release candidate

- Added a stable skill download and a build check against the source.
- Added bilingual prompts, compatibility notes and deployment troubleshooting.
- Added a connection test, targeted error messages and a replay of a real public post.
- The hosted MCP tool keeps its previous name and schema. Existing deployments are unchanged.

## 0.1.0 — initial public release candidate

- Added a portable ReadX skill, a Node CLI and MCP over stdio and HTTP.
- Added optional thread excerpts, quote attribution and media metadata.
- Replaced silent long-output clipping with numbered fragments and a snapshot check.
- Added offline tests, a demo, bilingual setup guides and reproducible release archives.

Existing X Reader deployments are independent. They accept only the url parameter.
Deploy ReadX separately to use pagination and thread mode. Keep your existing
connection until you have verified the replacement.
