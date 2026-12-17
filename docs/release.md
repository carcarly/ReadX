# ReadX 0.2.0 release checklist

## Repository setup

Create a blank **private** GitHub repository named ReadX for staging. Upload the contents of the extracted ReadX directory, including dotfiles. Keep the top-level README at the repository root. The bundled script list excludes local credentials. Always inspect your staged changes before pushing.

Suggested description

> Read public X posts, articles and thread excerpts in an AI assistant. A portable skill, CLI and self-hosted MCP server with no X login.

Suggested topics

`mcp-server` · `agent-skills` · `chatgpt` · `codex` · `cloudflare-workers` · `twitter` · `fxtwitter` · `javascript`

The README downloads the checked-in skill ZIP via a relative raw link. Verify the click downloads an archive on the repository page. Once published, the stable release link ends in /releases/latest/download/readx-skill.zip. Run `python3 scripts/package.py --refresh` whenever skill contents change, review and commit the updated download.

Use assets/social-preview.png for GitHub's social preview. The README embeds a replay of a real post.

## Draft automation

The optional GitHub Actions templates are inactive. To enable them, move both YAML files from `docs/workflows/` to `.github/workflows/`, update both paths in `scripts/package.py` and commit using an account with workflow permissions.

After checks pass, select Actions → Prepare draft release → Run workflow on the default branch. The workflow builds the two ZIPs and checksums, inserts your repository URL into the Cloudflare button and creates an unpublished draft. Review it before publishing. Only trusted maintainers should run this workflow on reviewed commits because it uses release write permission. If Actions are disabled, follow the manual path below.

## Verify before publishing

- Confirm the MIT license and contributor credit suit the project. Check the repository name, commit email privacy and the rights to any added media.
- Enable private vulnerability reporting in GitHub and review the issue template. Do not include live URLs in screenshots.
- Run npm test and npm run demo. Check the Node 22 and 24 CI results.
- Verify one known public post and a thread with the local CLI. Confirm article pagination on a long post. Compare content with the original.
- Deploy to a fresh test Worker. Check rejection with no key and a wrong key. Verify discovery and one public post from a supported client. Test secret URL mode separately if advertising it. Remove test resources.
- After deciding on the final public GitHub repository URL, add the following button to the README with OWNER replaced by your GitHub username. Check its destination and secret prompt before promoting it.

```md
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/OWNER/ReadX)
```

- Run python3 scripts/package.py from the final checkout. Inspect dist and verify checksums. If you skipped the workflow, draft a GitHub release tagged v0.2.0 against that commit. Attach both ZIPs and SHA256SUMS.txt. Verify the skill imports on a second account.
- Review the draft and repository visibility before public launch. Record which clients actually passed smoke tests. Avoid claims about private posts, full video understanding or universal compatibility.

## Draft announcement

**ReadX v0.2.0 — give your AI assistant a public X link**

I built ReadX because I was tired of copying a post into chat just to ask whether the advice was any good. It returns the author, source link, text and available article or media details. There is an offline demo, a local MCP server and a Cloudflare option for hosted clients. Try the demo with npm run demo. Feedback on setup friction and incomplete thread results is especially welcome.

## Check after launch

After a week, compare unique visitors, clones, referral sources and installation issues. Track the share of setup reports that reach a first successful read. Use this evidence to choose the next improvement.
