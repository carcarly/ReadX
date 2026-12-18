# ReadX

**Paste a public X link and ask your assistant about the post.** ReadX retrieves the author, original text and source, plus available quotes, articles and media details. No X login or X API key required.

[**↓ Download ReadX skill (.zip)**](downloads/readx-skill.zip?raw=true) · [繁體中文](README.zh-HK.md) · [View skill source](skills/readx/SKILL.md) · [Privacy](SECURITY.md)

## Install in ChatGPT

1. Download **readx-skill.zip** above. Keep it zipped. If you extracted the full project, the same file is in the downloads folder.
2. In a workspace that supports skills, open **Plugins → Skills → Add → Upload from your computer**. Review the code and approve the skill if you trust it. If upload is missing and chat-based installation is available, attach the ZIP to a new conversation instead.
3. Copy this prompt. It asks for a real test and reports what actually ran.

```text
Install ReadX from the attached ZIP if supported, or use the copy already installed.
Review the files before running anything. Test https://x.com/jack/status/20 through
ReadX. Report the route used, the returned author, exact post text and source link.
If you cannot install or fetch it, tell me which step failed. Do not use web search
or a remembered answer for this test.
```

Open a fresh conversation and try a different public post. Ask “Which part of this advice would you actually use, and why?” If your client doesn’t select the skill, mention ReadX by name.

## See a real example

![Simulated chat comparing the same X link with and without ReadX](assets/readx.gif)

[Original post by @m4lkxx](https://x.com/m4lkxx/status/2133097689139060839) · [FxTwitter documentation](https://docs.fxembed.com/api/introduction/)

This simulated conversation uses a real public post retrieved through X Reader. The answers illustrate a possible experience. Access varies by client and network. The offline CLI example below uses a different post.

## Will it work for me?

| Setup | What you need | Evidence |
| --- | --- | --- |
| ChatGPT with skill support | Skill ZIP plus a permitted Node.js environment or connected reader | One Plus user reported a successful read with v0.1.0. The retrieval route was unverified. |
| ChatGPT with a custom MCP connection | A reachable reader for your workspace | The earlier X Reader connector retrieved the example on Business. ReadX 0.2.0 hosting still needs a live deployment test. |
| Local terminal | Node.js 22.12+ and permitted access to FxTwitter | Offline replay and diagnostic logic tested on Node 24. |
| Desktop MCP client | A client that launches stdio servers and Node.js 22.12+ | Local process tested. Individual client integrations vary. |
| No skill execution or connected tool | Choose a supported client or approved hosting | Uploading a ZIP alone cannot grant network access. |

[Skill availability and permissions](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) vary by account. Automatic invocation depends on the client.

## Connection check

The skill checks the result of each read. It requests the example only for a test. The CLI can run the same check directly.

```sh
npm run check
```

A successful check returns `ok: true`, source and ID. Missing Node.js? Use a connected reader or install a supported runtime. For DNS or access errors, confirm network policy. For a 404 try a known public link. For a 429 wait before retrying. A timeout or service error may be temporary. Never paste private endpoints or keys into a chat or issue.

**Optional hosting** · [Set up a Cloudflare Worker](docs/hosting.md) if your client supports remote MCP and you want your own connection. If the skill can already retrieve posts, skip hosting.

## Developer quick start

Download and extract the full source. From the folder containing package.json, use Node.js 22.12+. No runtime packages are needed.

```sh
npm run demo       # Replay the captured result offline
npm run demo:live  # Request the same post from FxTwitter
node skills/readx/scripts/read.mjs 'https://x.com/jack/status/20'
node skills/readx/scripts/read.mjs 'https://x.com/jack/status/20' --thread
```

### Local MCP

Replace the example path with an absolute path to this checkout. Use the client's MCP configuration editor.

```json
{
  "mcpServers": {
    "readx": {
      "command": "node",
      "args": ["/absolute/path/to/ReadX/src/stdio.mjs"]
    }
  }
}
```

Restart the client, check that it lists **read_x_post**, then ask it to read a link.
This tool is read-only. Clients decide whether to invoke it automatically.

## What comes back?

- A canonical source link, author, text, timestamp, one level of quoted content, article text and media metadata when supplied.
- Set `thread: true` to request an [unrolled thread](https://docs.fxembed.com/api/twitter/operations/2threadid/). Missing or partial threads are possible. Replies are outside the scope of this release.
- Set `page: 2` or CLI `--page=2` to continue a long result. Every response is valid JSON. For multiple pages, concatenate the decoded `jsonFragment` values in order, then parse once. Check that ID and snapshot match. Each page refetches the post, so stop if the snapshot changes.
- Responses larger than 4,000,000 upstream bytes are rejected. Each fragment holds up to 12,000 Unicode code points. Article formatting may be simplified.

A photo link or video thumbnail is metadata. ReadX does not watch, transcribe or download media.
Private posts, deleted material, unavailable articles and provider outages may prevent retrieval.
Use only content you are permitted to access. ReadX is independent of X, FxEmbed, Cloudflare and OpenAI.

## Verify and contribute

```sh
npm test
python3 scripts/package.py
```

Tests use fixtures and an actual local stdio process. Packaging uses Python 3.9+ and produces two ZIPs and SHA-256 checksums in dist.
See [Contributing](CONTRIBUTING.md), [security and privacy](SECURITY.md) and the [maintainer checklist](docs/release.md).

[MIT license](LICENSE) covers the code. Retrieved posts and media belong to their respective rights holders.
