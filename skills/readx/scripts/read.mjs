// Shared by the portable skill, local CLI and both MCP transports.
export const version = '0.2.0';
const limit = 4_000_000;
const pageSize = 12_000;

export class ReaderError extends Error {}
function fail(message) { throw new ReaderError(message); }

export function postId(url) {
  const match = typeof url === 'string' && url.length <= 2048 &&
    /^https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/(?:[a-z0-9_]{1,15}|i\/web)\/status\/([1-9]\d{1,19})(?:\/(?:photo|video)\/\d+)?\/?(?:[?#][^\s]*)?$/i.exec(url.trim());
  if (!match) fail('Use a full HTTPS x.com or twitter.com status link.');
  return match[1];
}

export async function boundedJSON(message, max) {
  if (+message.headers.get('content-length') > max) fail('Size limit exceeded.');
  if (!message.body) fail('Empty response.');
  const reader = message.body.getReader();
  const decoder = new TextDecoder();
  let text = '', size = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      fail('Size limit exceeded.');
    }
    text += decoder.decode(value, {stream:true});
  }
  return JSON.parse(text + decoder.decode());
}

function compact(post, includeQuote = true) {
  const {id, text, created_at, author, article, media, quote} = post;
  if (!/^\d{2,20}$/.test(id ?? '') || typeof id !== 'string') return {unavailable:true};
  const name = author?.screen_name;
  const handle = /^[a-z0-9_]{1,15}$/i.test(name ?? '') ? name : 'i';
  const blocks = article?.content?.blocks ?? article?.blocks;
  const body = Array.isArray(blocks) ? blocks.map(b => b?.text ?? '').join('\n') : undefined;
  const attachments = media?.all ?? media?.photos ?? media?.videos;
  return {
    id, url:'https://x.com/'+handle+'/status/'+id,
    author:{handle:name, name:author?.name}, created_at, text,
    article:body ? {title:article.title, text:body} : article,
    media:Array.isArray(attachments) ? attachments.map(m => ({
      type:m?.type, url:m?.url, thumbnail:m?.thumbnail_url, alt:m?.altText ?? m?.alt_text
    })) : media,
    quote:includeQuote && quote ? compact(quote,false) : undefined
  };
}

export async function read(input, request = globalThis.fetch) {
  if (!input || typeof input !== 'object' ||
      Object.keys(input).some(k => !['url','thread','page'].includes(k))) fail('Invalid arguments.');
  const {url, thread=false, page=1} = input;
  const id = postId(url);
  if (typeof thread !== 'boolean' || !Number.isSafeInteger(page) || page < 1) fail('Invalid thread or page.');
  const endpoint = 'https://api.fxtwitter.com/2/'+(thread ? 'thread/' : 'status/')+id;
  const response = await request(endpoint,{
    redirect:'manual', signal:AbortSignal.timeout(12000),
    headers:{Accept:'application/json','User-Agent':'ReadX/'+version+' (public post reader)'}
  });
  if (!response.ok) {
    const tips = {
      401:'Access denied. Check the reader version and provider status.',
      403:'Access denied. Check service or workspace policy.',
      404:'Post unavailable. Verify the public link before changing your setup.',
      429:'Rate limited. Wait before retrying.'
    };
    const tip = tips[response.status] ?? (response.status>=500 ?
      'Service error. Try again later.' : 'Unexpected response. No redirect was followed.');
    fail('FxTwitter HTTP '+response.status+'. '+tip);
  }
  const data = await boundedJSON(response,limit);
  const post = data?.status ?? data?.tweet;
  if ((data?.code ?? 200)!==200 || post?.id!==id) fail('Post unavailable or ID mismatch.');
  if (!post.text && !post.article && !post.media && !post.quote) fail('No readable content.');
  const result = {post:compact(post)};
  if (thread) {
    const items = data.thread ?? post.thread ?? data.conversation?.thread;
    const list = Array.isArray(items) ? items : items?.statuses ?? items?.posts;
    result.thread = Array.isArray(list) ? list.map(p => compact(p?.status ?? p ?? {})) : [];
    result.threadNote = result.thread.length ? 'Provider excerpt. Completeness unknown.' :
      'No additional thread items returned.';
  }
  const json = JSON.stringify(result);
  const chars = Array.from(json);
  const pages = Math.ceil(chars.length/pageSize);
  if (page>pages) fail('Page out of range.');
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json));
  const snapshot = Array.from(new Uint8Array(hash).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('');
  return {
    id, source:result.post.url, snapshot, page, pages, nextPage:page<pages ? page+1 : null,
    ...(pages===1 ? result : {jsonFragment:chars.slice((page-1)*pageSize,page*pageSize).join('')})
  };
}

export function explain(error) {
  if (error instanceof ReaderError) return error.message;
  if (error?.name==='TimeoutError' || error?.name==='AbortError')
    return 'Timeout. Try later or check network availability.';
  if (error instanceof SyntaxError) return 'Unexpected provider response. Try later.';
  const code=error?.cause?.code ?? error?.code;
  if (['ENOTFOUND','EAI_AGAIN'].includes(code)) return 'DNS lookup failed. Check network policy or ask your administrator.';
  if (['CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','SELF_SIGNED_CERT_IN_CHAIN'].includes(code))
    return 'TLS verification failed. Check the device trust settings with your administrator.';
  return 'Could not read FxTwitter. Check network access or try later.';
}

export async function check(request = globalThis.fetch) {
  const sample = await read({url:'https://x.com/jack/status/20'},request);
  if (sample.id!=='20' || sample.post?.author?.handle?.toLowerCase()!=='jack' ||
      sample.post?.text?.trim()!=='just setting up my twttr')
    fail('Connected but sample content differs. Check the source before relying on the result.');
  return {ok:true, route:'direct FxTwitter', version, source:sample.source, id:sample.id};
}

export async function cli(args) {
  const [major,minor]=process.versions.node.split('.').map(Number);
  if (major<22 || (major===22 && minor<12)) fail('Use Node.js 22.12 or later.');
  if (args.length===1 && args[0]==='--check') {
    console.log(JSON.stringify(await check(),null,2));
    return;
  }
  const [url,...flags] = args;
  if (flags.some(f=> f!=='--thread' && !/^--page=\d+$/.test(f))) fail('Use URL [--thread] [--page=N].');
  const page = Number(flags.find(f=>f.startsWith('--page='))?.slice(7) ?? 1);
  console.log(JSON.stringify(await read({url,page,thread:flags.includes('--thread')}),null,2));
}

if (typeof process !== 'undefined' && process.argv?.[1]?.replaceAll('\\','/').endsWith('/read.mjs')) {
  cli(process.argv.slice(2)).catch(e=>{console.error(explain(e)); process.exitCode=1;});
}
