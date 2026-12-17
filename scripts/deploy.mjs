// Personal deployments only. Never write secrets into the repository.
import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';

if (!stdin.isTTY || !stdout.isTTY) throw Error('Run from an interactive terminal.');
const name='readx-'+randomBytes(6).toString('hex');
const key=randomBytes(32).toString('hex');
const rl=createInterface({input:stdin,output:stdout});
const mode=await rl.question('Use a secret URL for ChatGPT No Auth? Anyone with the URL can use the Worker. Type URL, or press Enter for bearer headers: ');
const path=mode.trim()==='URL';
console.log('Creates a new Cloudflare Worker named '+name+'. Your plan limits and charges apply.');
const answer=await rl.question('Deploy now? [y/N] ');
rl.close();
if (answer.trim().toLowerCase()!=='y') process.exit(0);
function run(args,input) {
  const cmd=spawnSync('npx',['wrangler@4',...args],{
    stdio:[input?'pipe':'inherit','inherit','inherit'],input,
    shell:process.platform==='win32'
  });
  if (cmd.status!==0) throw Error('Check Cloudflare for '+name+' before retrying.');
}
run(['deploy','--name',name,'--var','ALLOW_SECRET_PATH:'+String(path)]);
run(['secret','put','READX_KEY','--name',name],key);
console.log('Save privately. Use the printed workers.dev host with this path and optional header:');
console.log(path ? '/'+key+'/mcp' : '/mcp\nAuthorization: Bearer '+key);
