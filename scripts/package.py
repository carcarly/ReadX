"""Build deterministic offline artifacts from a fixed list of public files."""
import hashlib
import sys
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

root = Path(__file__).resolve().parent.parent
dist = root / 'dist'
dist.mkdir(exist_ok=True)
version = json.loads((root / 'package.json').read_text())['version']
assert re.fullmatch(r'\d+\.\d+\.\d+', version)
skill = ['skills/readx/' + path for path in (
    'SKILL.md', 'agents/openai.yaml', 'assets/icon.svg', 'scripts/read.mjs')]
files = skill + """
README.md README.zh-HK.md LICENSE SECURITY.md CHANGELOG.md CONTRIBUTING.md
.gitattributes .gitignore .dev.vars.example downloads/readx-skill.zip docs/workflows/check.yml docs/workflows/draft.yml .github/ISSUE_TEMPLATE/bug.md
assets/readx.gif assets/social-preview.png docs/hosting.md docs/release.md
package.json wrangler.toml scripts/demo.mjs scripts/deploy.mjs scripts/package.py
src/worker.mjs src/mcp.mjs src/stdio.mjs tests/readx.test.mjs
""".split()
def build(name, paths, prefix):
    out = dist / name
    tmp = out.with_suffix(".partial")
    with ZipFile(tmp, 'w') as archive:
        for entry in sorted(paths):
            source = root / entry
            if source.is_symlink() or root not in source.resolve().parents:
                raise ValueError(entry)
            blob = source.read_bytes()
            if source.suffix not in {'.png','.gif','.zip'}:
                if re.search(rb'[a-fA-F0-9]{64}|[\w-]+\.[\w-]+\.workers\.dev|@gmail[.]com|BEGIN [A-Z ]*PRIVATE KEY',blob):
                    raise ValueError('Review possible private value in ' + entry)
            info = ZipInfo(prefix + entry.removeprefix('skills/') if paths is skill else prefix + entry)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, blob, compress_type=ZIP_STORED if paths is skill else ZIP_DEFLATED)
    with ZipFile(tmp) as archive:
        assert archive.testzip() is None
    tmp.replace(out)
    return hashlib.sha256(out.read_bytes()).hexdigest() + '  ' + name
skill_name = 'readx-skill.zip'
digest = build(skill_name, skill, '')
download = root / 'downloads' / skill_name
if '--refresh' in sys.argv:
    download.parent.mkdir(exist_ok=True)
    download.write_bytes((dist / skill_name).read_bytes())
if not download.exists() or download.read_bytes() != (dist / skill_name).read_bytes():
    sys.exit('Skill download is stale. Run python3 scripts/package.py --refresh and commit it.')
sums = [build('ReadX-v'+version+'.zip', files, 'ReadX/'), digest]
(dist/'SHA256SUMS.txt').write_bytes(('\n'.join(sums)+'\n').encode())
print(*sums, sep='\n')
