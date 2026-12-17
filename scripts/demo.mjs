import {dispatch} from '../src/mcp.mjs';

// Minimal public fields from the connector response on 2026-12-18 (Hong Kong).
const capture={
  "code": 200,
  "status": {
    "id": "20",
    "author": {
      "screen_name": "jack"
    },
    "text": "just setting up my twttr",
    "created_at": "Tue Mar 21 20:50:14 +0000 2006"
  }
};
const live=process.argv.includes('--live');
const url='https://x.com/jack/status/20';
const reply=await dispatch({jsonrpc:'2.0',id:1,method:'tools/call',
  params:{name:'read_x_post',arguments:{url}}},
  live ? undefined : async () => Response.json(capture));
const message=reply.result.content[0].text;
if (reply.result.isError) {
  console.error(message);
  process.exitCode=1;
} else {
  const {post}=JSON.parse(message);
  console.log([
    live ? 'ReadX / live request' : 'ReadX / recorded example (offline)',
    'Input    '+url,
    'Author   @'+post.author.handle,
    'Post     '+post.text,
    'Posted   '+post.created_at,
    'Source   '+post.url
  ].join('\n'));
}
