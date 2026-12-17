import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {postId,read,version} from '../skills/readx/scripts/read.mjs';
import {dispatch} from '../src/mcp.mjs';
import {handle} from '../src/worker.mjs';
import {readFileSync} from 'node:fs';

const id='1999999999999999999';
const url='https://x.com/example/status/'+id+'?s=20#copy';
const post={id,text:'公開貼文',author:{name:'Demo',screen_name:'example'}};
const fixture=async()=>Response.json({status:post});
const rpc=(method,params={})=>({jsonrpc:'2.0',method,params,id:1});
const call=rpc('tools/call',{name:'read_x_post',arguments:{url}});
const env={READX_KEY:'b'.repeat(64)};
const bearer={Authorization:'Bearer '+env.READX_KEY};
function http(body,opts={}) {
  return handle(new Request('https://readx.example'+(opts.path??'/mcp'),{
    method:opts.method??'POST',headers:{'Content-Type':'application/json',...bearer,...opts.headers},
    body:typeof body==='object'?JSON.stringify(body):body
  }),opts.env??env,fixture);
}
test('package matches server version',()=>{
  assert.equal(JSON.parse(readFileSync('package.json')).version,version);
});
test('status IDs preserve precision on supported hosts',()=>{
  for (const host of ['x.com','www.x.com','mobile.twitter.com','twitter.com']) {
    assert.equal(postId('https://'+host+'/i/web/status/'+id+'/video/1'),id);
  }
  assert.equal(postId(url),id);
});
test('rejects private endpoints, malformed hosts, traversal and credentials',()=>{
  for (const value of ['https://x.com.bad/a/status/20','https://x.com@evil.org/a/status/20',
    'https://x.com/a/status/20/../admin','https://x.com/a/status/1e3','file:///etc/hosts',
    'http://x.com/a/status/20','https://x.com:443/a/status/20','https://x.com/home']) {
    assert.throws(()=>postId(value));
  }
});
test('request sends only the ID and identifies itself',async()=>{
  const result=await read({url},async (target,opts)=>{
    assert.equal(target,'https://api.fxtwitter.com/2/status/'+id);
    assert.equal(opts.redirect,'manual');
    assert.match(opts.headers['User-Agent'],/^ReadX/);
    assert.deepEqual(Object.keys(opts.headers).sort(),['Accept','User-Agent']);
    return fixture();
  });
  assert.equal(result.post.text,post.text);
  assert.equal(result.source,url.split('?')[0]);
});
test('article, media, quote and thread metadata',async()=>{
  const response=await read({url,thread:true},async target=>{
    assert.equal(target,'https://api.fxtwitter.com/2/thread/'+id);
    return Response.json({status:{...post,quote:post,article:{content:{blocks:[{text:'one'},{text:'two'}]}},
      media:{all:[{type:'photo',altText:'image'}]}},thread:[post]});
  });
  assert.equal(response.post.article.text,'one\ntwo');
  assert.equal(response.post.media[0].alt,'image');
  assert.equal(response.post.quote.text,post.text);
  assert.equal(response.thread[0].id,id);
});
test('missing thread is disclosed',async()=>{
  assert.match((await read({url,thread:true},fixture)).threadNote,/No additional/);
});
test('large result reassembles exactly, including Unicode',async()=>{
  const long='廣東話🐕'.repeat(16000);
  const load=async()=>Response.json({status:{...post,text:long}});
  let page=1,all='',snapshot;
  do {
    const part=await read({url,page},load);
    snapshot??=part.snapshot;
    assert.equal(part.snapshot,snapshot);
    assert.doesNotThrow(()=>JSON.parse(JSON.stringify(part)));
    all+=part.jsonFragment;
    page=part.nextPage;
  } while(page);
  assert.equal(JSON.parse(all).post.text,long);
  assert.notEqual(snapshot,(await read({url},fixture)).snapshot);
});
test('enforces argument and page limits',async()=>{
  for(const args of [{url,thread:1},{url,page:0},{url,page:2},{url,host:'bad'}])
    await assert.rejects(read(args,fixture));
});
test('mismatched and unavailable posts fail closed',async()=>{
  for(const data of [{status:{id:'20',text:'wrong'}},{code:404,status:post},{status:{id}}])
    await assert.rejects(read({url},async()=>Response.json(data)));
});
test('HTTP errors and redirects do not expose upstream payload',async()=>{
  for (const status of [302,401,404,429,503]) {
    const result=await dispatch(call,async()=>new Response('private',{status}));
    assert.equal(result.result.isError,true);
    assert.match(result.result.content[0].text,new RegExp(String(status)));
    assert.doesNotMatch(result.result.content[0].text,/private/);
  }
});
test('rejects oversized streamed upstream response',async()=>{
  await assert.rejects(read({url},async()=>new Response('x'.repeat(4000001))),/Size/);
});
test('HTTP authentication fails closed',async()=>{
  for(const options of [{env:{}},{headers:{Authorization:'bad'}},{path:'/mcp?key=oops'},
    {path:'/'+env.READX_KEY+'/mcp'}]) assert.equal((await http(call,options)).status,404);
});
test('secret URL is explicitly opt-in',async()=>{
  const r=await http(call,{path:'/'+env.READX_KEY+'/mcp',headers:{Authorization:''},env:{...env,ALLOW_SECRET_PATH:'true'}});
  assert.equal(JSON.parse((await r.json()).result.content[0].text).id,id);
});
test('origin, content type, method, size and parse checks',async()=>{
  assert.equal((await http(call,{headers:{Origin:'https://example.org'}})).status,403);
  assert.equal((await http(call,{headers:{'Content-Type':'text/plain'}})).status,415);
  assert.equal((await http(undefined,{method:'GET'})).status,405);
  assert.equal((await http('x'.repeat(17000))).status,413);
  assert.equal((await http('{')).status,400);
});
test('initialize, notification, list and call via HTTP',async()=>{
  const init=await http(rpc('initialize',{protocolVersion:'2025-06-18'}));
  assert.equal((await init.json()).result.protocolVersion,'2025-06-18');
  assert.equal((await http({jsonrpc:'2.0',method:'notifications/initialized'})).status,202);
  const list=await (await http(rpc('tools/list'))).json();
  assert.equal(list.result.tools.length,1);
  assert.equal(list.result.tools[0].annotations.readOnlyHint,true);
  const response=await http(call,{headers:{Origin:'https://chatgpt.com'}});
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(JSON.parse((await response.json()).result.content[0].text).post.text,post.text);
});
test('unknown tools and invalid messages are rejected',async()=>{
  assert.equal((await dispatch(rpc('tools/call',{name:'write'}))).error.code,-32602);
  assert.equal((await dispatch(rpc('bad'))).error.code,-32601);
  assert.equal((await dispatch(null)).error.code,-32600);
});
test('real stdio process uses newline-delimited JSON without banners',()=>{
  const input=['{',JSON.stringify(rpc('ping')),JSON.stringify(rpc('tools/list'))].join('\n')+'\n';
  const p=spawnSync(process.execPath,['src/stdio.mjs'],{input,encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  const lines=p.stdout.trim().split('\n').map(s=>JSON.parse(s));
  assert.equal(lines.length,3);
  assert.equal(lines[2].result.tools[0].name,'read_x_post');
});

import {check,explain} from '../skills/readx/scripts/read.mjs';
test('online diagnostic verifies identity and text in a single call',async()=>{
  let calls=0;
  const result=await check(async target=>{
    calls++;
    assert.equal(target,'https://api.fxtwitter.com/2/status/20');
    return Response.json({status:{id:'20',author:{screen_name:'jack'},text:'just setting up my twttr'}});
  });
  assert.equal(calls,1);
  assert.equal(result.ok,true);
  assert.equal(result.version,version);
});
test('successful HTTP alone cannot pass the sample test',async()=>{
  for (const [handle,text] of [['other','just setting up my twttr'],['jack','wrong']]) {
    await assert.rejects(check(async()=>Response.json({status:{id:'20',author:{screen_name:handle},text}})),/differs/);
  }
});
test('diagnostics never expose private error details',()=>{
  for (const [error,expected] of [
    [{cause:{code:'ENOTFOUND'}},/DNS/],
    [{cause:{code:'SELF_SIGNED_CERT_IN_CHAIN'}},/TLS/],
    [{name:'TimeoutError'},/Timeout/],
    [new SyntaxError('secret'),/provider/],
    [new Error('secret'),/network/]
  ]) {
    assert.match(explain(error),expected);
    assert.doesNotMatch(explain(error),/secret/);
  }
});
test('upstream problems give distinct recovery advice',async()=>{
  for(const [status,message] of [[403,/policy/],[404,/link/],[429,/Wait/],[503,/later/]]) {
    await assert.rejects(check(async()=>new Response(null,{status})),message);
  }
});
test('offline replay is isolated from live requests',()=>{
  const p=spawnSync(process.execPath,['scripts/demo.mjs'],{encoding:'utf8'});
  assert.equal(p.status,0);
  assert.match(p.stdout,/recorded example \(offline\)/);
  assert.match(p.stdout,/just setting up my twttr/);
});
