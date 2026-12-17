# Contributing

Use Node.js 22.12+ and run `npm test`, `npm run demo` and `python3 scripts/package.py`.
Use synthetic test data or minimal attributed public examples. After editing the skill run `python3 scripts/package.py --refresh` and commit downloads/readx-skill.zip. A new runtime file must also go into the packaging allowlist.
Keep the HTTP and local tools consistent. Do not introduce user-controlled fetch
destinations, account cookies, redirect following, write operations or automatic
downloads. Include a regression test and update both language guides as needed.
Keep all credentials and private service URLs out of issues, screenshots and commits.
