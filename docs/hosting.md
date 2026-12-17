# Host ReadX on Cloudflare

Use a dedicated personal Worker. If local stdio works for you, you can skip hosting.
Read the [security notes](../SECURITY.md) before deciding who should have access.

## Guided terminal setup

1. Install Node.js 22.12+ with npm. Open the source directory and run `npm test`.
2. Run `npm run deploy`. Review the script first. It uses Cloudflare Wrangler 4 via npx. Approve its installation and sign in to your intended account if prompted. Check plan limits before confirming. Each run creates a separate Worker with a random name.
3. Press Enter for bearer authentication, or type `URL` for a private client limited to No Auth. Confirm with y. Save the secret privately. The terminal prints the host and the connection details separately. Avoid screen sharing.
4. For bearer mode append /mcp to the HTTPS Worker host and set the Authorization header as printed. For URL mode append the entire printed suffix once. Avoid a double slash. Anyone who obtains the full URL can use your quota.
5. If deployment stops after creating the Worker, check Workers & Pages before rerunning. Without a valid READX_KEY the server rejects every request.

## Dashboard route for a public GitHub fork

Use Cloudflare's [Deploy button format](https://developers.cloudflare.com/workers/platform/deploy-buttons/) with your own fork URL, or connect the fork through Workers & Pages. Use the repository root and Wrangler configuration. Review account, build and billing settings before approving.
Set READX_KEY as an encrypted secret using the output of `openssl rand -hex 32`. Never commit it.
Keep ALLOW_SECRET_PATH false for bearer mode. For a private URL deployment set it to the string true in wrangler.toml before deploying and use /YOUR_SECRET/mcp. A later Wrangler deployment may reset dashboard variables, so keep the nonsecret setting consistent. Review connected repository updates before deploying.

## Connect ChatGPT

On a supported workspace open [Plugins](https://chatgpt.com/plugins), select **+**, then **Add custom MCP server**. The available controls depend on workspace permissions. Enter ReadX and the complete HTTPS URL. For a private secret path choose **No Auth**. If the workspace requires OAuth, stop. This release does not implement OAuth.
Read the risk disclosure and check that the only discovered tool is read_x_post. Test privately with a known public link before sharing any access. See [OpenAI setup guidance](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

## Verify and troubleshoot

- A browser GET on the root should return 404. A valid MCP route accepts JSON POST and returns 405 for GET. Use a client to verify initialize, tools/list, and tools/call.
- 404 on initialization usually means the host, key, path or mode is wrong. Check all four without copying them into issues.
- 403 indicates an unapproved Origin. Only https://chatgpt.com or requests with no Origin are supported. Use local stdio for other desktop clients.
- 415 requires application/json. A tool-level 429 means the upstream service is busy. Wait before trying again.
- To update a deployment, retain its name, secret and access mode. Do not rerun the new-deployment wizard for an upgrade. To stop it, disconnect the client and remove the dedicated Worker after verifying its name.

## Check the hosted route separately

Run the following in your connected assistant. A terminal check on your computer only tests that computer's network.

```text
Call read_x_post with only the URL https://x.com/jack/status/20 through my new MCP
connection. Return the observed ID, handle, text and tool name. If the call fails,
show the status and do not substitute a search, offline demo or local script.
```

Expect ID 20, handle @jack and the text shown in the [recorded example](../README.md#see-a-real-example). Confirm the client actually invoked your new connection. For a larger public post, check that requesting page 2 after nextPage=2 returns the same snapshot. If the server accepts only url, check whether you selected a legacy connection.

## Remove or rotate

In Workers & Pages select only the Worker you created for ReadX. In its settings replace READX_KEY as a secret, deploy, and update your client. A new secret invalidates old URLs. To remove the setup entirely, disconnect the MCP entry first, then delete only the dedicated Worker and any associated build automation you created. No changes to an existing website, DNS zone or production routes are needed.
