// Run from the project root with node Q3/final.cjs --check or --run.
// No drawing or driving in check mode. A restart reuses the same draw.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const {createHash, randomInt} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const replay = require('./replay.cjs');
const entrants = {AST:'Astra', CLA:'Claude', DSK:'DeepSeek'};
const dir = 'Q3/final';
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const digest = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const job = c => entrants[c]+'/Q3/best-job.json';
function save(p,obj) {
  fs.writeFileSync(p+'.tmp',JSON.stringify(obj));
  fs.renameSync(p+'.tmp',p);
}
function check() {
  const hashes = {};
  for (const [code,name] of Object.entries(entrants)) {
    const root = name+'/Q3/', local = code==='AST';
    const lock = root+(local?'SHA256SUMS':'lock.sha256');
    for (const line of fs.readFileSync(lock,'utf8').trim().split(/\r?\n/)) {
      const [,sha,file] = line.match(/^([0-9a-f]{64})  (.+)$/);
      const p = path.normalize((local?root:'')+file);
      assert.equal(digest(p),sha,'Lock mismatch '+p);
      hashes[p] = sha;
    }
    assert(hashes[job(code)]);
    const j = read(job(code));
    assert(j.arrows===1 && j.tap>=.05 && j.setup.keyboardFit===1 && j.setup.tc===0);
    assert(!j.sim && !j.ek && !j.qualiStart && !j.setup.driver && !j.setup.easy);
  }
  assert.equal(hashes['DeepSeek/Q3/driver-used.cjs'],digest('tools/easykeys/driver.cjs'));
  for(const p of ['tools/easykeys/track.cjs','tracks3d.js','car3d_physics.js','circuits/Suzuka.json','Q3/final.cjs','Q3/replay.cjs']) hashes[p]=digest(p);
  return hashes;
}
function summary(code, rows) {
  const clean = rows.filter(x=>x.clean).sort((a,b)=>a.t-b.t);
  const n=clean.length, mean=n?clean.reduce((a,r)=>a+r.t,0)/n:null;
  const median=n?(clean[(n-1)>>1].t+clean[n>>1].t)/2:null;
  const sd=n?Math.sqrt(clean.reduce((a,r)=>a+(r.t-mean)**2,0)/n):null;
  return {code,name:entrants[code],qualified:n>=15,clean:n,best:clean[0]?.t??null,seed:clean[0]?.seed??null,median,mean,sd};
}
const rank=(a,b)=>Number(b.qualified)-Number(a.qualified) ||
  (a.best??Infinity)-(b.best??Infinity) || a.median-b.median || b.clean-a.clean || a.sd-b.sd;
function score({lap}) {
  const {code,verify} = JSON.parse(process.env.Q3_TASK);
  const {seeds,hashes} = read(dir+'/draw.json');
  assert.deepEqual(hashes,check());
  const j=read(job(code)), base=dir+'/'+code;
  if(verify) {
    const original=read(base+'/best.json');
    const r=lap(j,original.seed,.8,{rec:1,bounds:[1888,4407]});
    assert.equal(r.t,original.t);
    assert.deepEqual(r.rec,original.rec);
    assert(!r.why && !r.fails.length && r.out4<=.1);
    save(dir+'/verification.json',{code,seed:original.seed,t:r.t,identical:true});
    return;
  }
  fs.mkdirSync(base,{recursive:true});
  const rows=fs.existsSync(base+'/laps.json')?read(base+'/laps.json'):[];
  assert.deepEqual(rows.map(x=>x.seed),seeds.slice(0,rows.length));
  for(const seed of seeds.slice(rows.length)){
    const r=lap(j,seed,.8,{rec:1,bounds:[1888,4407]});
    const walls=r.rec.some(q=>q[11]>0);
    const clean=!!r.t && !r.why && r.out4<=.1 && !r.fails.length && !walls;
    const keys=[];
    for(const q of r.rec){
      assert([-1,0,1].includes(q[5]) && [0,1,2].includes(q[4]));
      const prev=keys.at(-1);
      if(!prev || prev[1]!==q[4] || prev[2]!==q[5]) keys.push([q[16],q[4],q[5]]);
    }
    if(clean && !rows.some(x=>x.clean&&x.t<=r.t))save(base+'/best.json',{seed,...r});
    rows.push({seed,t:r.t,clean,reason:r.why||(!clean?'invalid':''),walls,resets:r.fails.length,
      out4:r.out4,grassAt:r.grassAt,cuts:r.cuts,keys});
    save(base+'/laps.json',rows);
    console.log(entrants[code],rows.length+'/20');
  }
}
function run(){
  const hashes=check();
  console.log('Three locks and common driver verified.');
  if(process.argv[2]==='--check')return;
  assert.equal(process.argv[2],'--run','Use --check or --run');
  fs.mkdirSync(dir,{recursive:true});
  if(!fs.existsSync(dir+'/draw.json')){
    const seeds=new Set();
    while(seeds.size<20)seeds.add(randomInt(1000000000,2000000000));
    fs.writeFileSync(dir+'/draw.json',JSON.stringify({seeds:[...seeds],hashes,created:new Date()}),{flag:'wx',mode:0o600});
  }
  const draw=read(dir+'/draw.json');
  assert.deepEqual(hashes,draw.hashes);
  assert(draw.seeds.length===20 && new Set(draw.seeds).size===20);
  const task=(code,verify=false)=>execFileSync('nice',['-n','19',process.execPath,'tools/easykeys/track.cjs','60','{"set":{}}'],{
    stdio:'inherit',env:{PATH:process.env.PATH,HOME:process.env.HOME,HOOK:'tools/easykeys/driver.cjs',
      JOB:'Q3/final.cjs',Q3_TASK:JSON.stringify({code,verify})}
  });
  const standings=[];
  for(const code of Object.keys(entrants)){
    const base=dir+'/'+code;
    if(!fs.existsSync(base+'/laps.json')||read(base+'/laps.json').length<20)task(code);
    const rows=read(base+'/laps.json');
    assert.deepEqual(rows.map(r=>r.seed),draw.seeds);
    standings.push(summary(code,rows));
  }
  standings.sort(rank);
  const winner=standings[0].qualified?standings[0]:null;
  if(winner&&!fs.existsSync(dir+'/verification.json'))task(winner.code,true);
  if(winner)assert.deepEqual(read(dir+'/verification.json'),{code:winner.code,seed:winner.seed,t:winner.best,identical:true});
  assert.deepEqual(check(),hashes);
  const grid=[];
  for(const row of standings){
    if(!row.clean)continue;
    const base=dir+'/'+row.code,record=read(base+'/best.json');
    assert.equal(record.seed,row.seed);assert.equal(record.t,row.best);
    const {lap,sectors}=replay(record,row.code);
    save(base+'/replay.json',lap);
    grid.push([row.code,base+'/replay.json',sectors,(row.qualified?'':'DNQ · ')+row.clean+'/20 clean']);
  }
  save(dir+'/standings.json',{...draw,standings,winner:winner?.name||null});
  if(grid.length===3){
    const config='ai-racing/q3.js';
    fs.writeFileSync(config+'.tmp','Car3DDuel.finalQ3 = '+JSON.stringify({grid,winner:winner?.name||null})+';\n');
    fs.renameSync(config+'.tmp',config);
  }
  console.table(standings);
}
if(require.main===module)run();
else module.exports=score;
