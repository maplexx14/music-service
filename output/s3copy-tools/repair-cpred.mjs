import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const job = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(job, '../..');
const settings = name => Object.fromEntries(fs.readFileSync(path.join(root, name), 'utf8').split(/\r?\n/).filter(line => /^[A-Z0-9_]+=/.test(line)).map(line => {
  const i = line.indexOf('=');
  return [line.slice(0,i), line.slice(i+1).trim().replace(/^["']|["']$/g,'')];
}));
const sourceSettings = settings('.env.s3-target.local');
const targetSettings = settings('.env.s3-cpred.local');
const env = {...process.env};
for (const [alias, values] of [['origin',sourceSettings],['destination',targetSettings]]) {
  const endpoint = new URL(values.S3_ENDPOINT);
  endpoint.username = values.S3_ACCESS_KEY;
  endpoint.password = values.S3_SECRET_KEY;
  env[`MC_HOST_${alias}`] = endpoint.toString();
}
const source = `origin/${sourceSettings.S3_BUCKET}`;
const target = `destination/${targetSettings.S3_BUCKET}/${targetSettings.S3_KEY_PREFIX}`;
const encryption = Buffer.from(sourceSettings.S3_SSE_C_KEY,'base64').toString('hex');
if (encryption.length !== 64) throw new Error('Invalid SSE-C key');
const binary = path.join(job,'mc.exe');
const started = new Date().toISOString();
const statusFile = path.join(job,'cpred-status.json');
const logFile = path.join(job,'cpred-repair.jsonl');
let completed = 0, bytes = 0;
function status(state, extra={}) {
  fs.writeFileSync(statusFile,JSON.stringify({state,updated:new Date().toISOString(),source,destination:target,completedObjects:completed,transferredBytes:bytes,...extra},null,2));
}
function rows(name) {
  const data = fs.readFileSync(path.join(job,name));
  const content = data[0]===255 && data[1]===254 ? data.toString('utf16le').replace(/^\uFEFF/,'') : data.toString('utf8').replace(/^\uFEFF/,'');
  return content.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
}
function mc(args) {
  return new Promise((resolve,reject) => {
    const child = spawn(binary,['--config-dir',path.join(job,'config'),'--json',...args],{env,windowsHide:true,stdio:['ignore','pipe','pipe']});
    let output='', errors='';
    child.stdout.on('data',data => {output += data;});
    child.stderr.on('data',data => {errors += data;});
    const timer = setTimeout(() => child.kill(),180000);
    child.on('error',reject);
    child.on('close',code => {
      clearTimeout(timer);
      let events;
      try { events=output.split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line)); } catch { return reject(new Error('Invalid mc response')); }
      if (code!==0 || events.some(event=>event.status==='error')) return reject(new Error(`mc failed (exit ${code}); ${errors.slice(0,200)}`));
      resolve(events);
    });
  });
}
try {
  const sourceRows = rows('cpred-source-inventory.jsonl').filter(row=>row.type==='file').map(({key,size,lastModified})=>({key,size,lastModified}));
  const targetRows = rows('cpred-target-inventory.jsonl').filter(row=>row.type==='file');
  const targetIndex = new Map(targetRows.map(row=>[row.key,row.size]));
  const snapshotStarted = Date.parse('2026-12-02T10:41:00+03:00');
  const pending = sourceRows.filter(row=>targetIndex.get(row.key)!==row.size || Date.parse(row.lastModified)>=snapshotStarted);
  const wrongPrefix = targetRows.filter(row=>row.key.startsWith('/')).length;
  fs.writeFileSync(path.join(job,'cpred-repair-plan.json'),JSON.stringify({started,pendingObjects:pending.length,wrongPrefixObjects:wrongPrefix,sourceObjects:sourceRows.length},null,2));
  status('repairing-paths',{totalObjects:pending.length,wrongPrefixObjects:wrongPrefix});
  let next=0, failed=false;
  await Promise.all(Array.from({length:8},(_,worker)=> (async()=>{
    while (!failed && next<pending.length) {
      const item=pending[next++];
      if (item.key.startsWith('/') || item.key.split('/').includes('..')) throw new Error('Unsafe source key');
      const local=path.resolve('D:/s3copy',item.key);
      if (!local.toLowerCase().startsWith('d:\\s3copy\\')) throw new Error('Local path outside snapshot');
      const temporary=path.join(job,`cpred-repair-${worker}.tmp`);
      let file=local;
      const localSize=fs.existsSync(local)?fs.statSync(local).size:-1;
      const fetch = localSize!==item.size || Date.parse(item.lastModified)>=snapshotStarted;
      try {
        for (let attempt=0;;attempt++) {
          try {
            if(fetch) {
              await mc(['cp','--enc-c',`${source}=${encryption}`,`${source}/${item.key}`,temporary]);
              if(fs.statSync(temporary).size!==item.size) throw new Error('Source size changed while copying');
              file=temporary;
            }
            await mc(['cp','--disable-multipart','--enc-c',`${target}=${encryption}`,file,`${target}/${item.key}`]);
            break;
          } catch(error) {
            if(attempt>=2) throw error;
          }
        }
        completed++;
        bytes+=item.size;
        fs.appendFileSync(logFile,JSON.stringify({key:item.key,size:item.size,fetched:fetch,completed})+'\n');
        if(completed%20===0) status('repairing-paths',{totalObjects:pending.length,wrongPrefixObjects:wrongPrefix});
      } catch(error) {failed=true;throw new Error(`Copy failed for ${item.key}: ${error.message}`);}
    }
  })()));
  status('verifying',{totalObjects:pending.length});
  await new Promise((resolve,reject)=>{
    const child=spawn('powershell',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(job,'cpred.ps1'),'-Mode','Sync','-RefreshSince',started],{windowsHide:true,stdio:'inherit'});
    child.on('error',reject);
    child.on('close',code=>code===0?resolve():reject(new Error(`Final sync exited ${code}`)));
  });
} catch(error) {
  status('failed',{error:error.message});
  console.error(error.message);
  process.exitCode=1;
}
