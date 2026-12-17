import {createInterface} from 'node:readline';
import {dispatch,rpcError} from './mcp.mjs';

const input=createInterface({input:process.stdin,crlfDelay:Infinity});
for await (const line of input) {
  let reply;
  try {
    reply=line.length>16384 ? rpcError(-32600,'Request too large') : await dispatch(JSON.parse(line));
  } catch {
    reply=rpcError(-32700,'Parse error');
  }
  if (reply) process.stdout.write(JSON.stringify(reply)+'\n');
}
