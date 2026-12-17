import {boundedJSON,ReaderError} from '../skills/readx/scripts/read.mjs';
import {dispatch,rpcError} from './mcp.mjs';

function authorized(req,env) {
  const url=new URL(req.url);
  if (url.search || !/^[0-9a-f]{64}$/.test(env.READX_KEY ?? '')) return false;
  const bearer=req.headers.get('Authorization');
  if (url.pathname==='/mcp') return bearer==='Bearer '+env.READX_KEY;
  return env.ALLOW_SECRET_PATH==='true' && url.pathname==='/'+env.READX_KEY+'/mcp';
}

export async function handle(req,env,request) {
  const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer'};
  const empty=status=>new Response(null,{status,headers});
  const json=(data,status=200)=>Response.json(data,{status,headers});
  if (!authorized(req,env)) return empty(404);
  const origin=req.headers.get('Origin');
  if (origin!==null && origin!=='https://chatgpt.com') return empty(403);
  if (req.method!=='POST') {
    headers.Allow='POST';
    return empty(405);
  }
  if (req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json') {
    return empty(415);
  }
  let msg;
  try {
    msg=await boundedJSON(req,16384);
  } catch(e) {
    return e instanceof ReaderError && e.message==='Size limit exceeded.' ?
      empty(413) : json(rpcError(-32700,'Parse error'),400);
  }
  const reply=await dispatch(msg,request);
  return reply ? json(reply) : empty(202);
}
export default {fetch:(req,env)=>handle(req,env)};
