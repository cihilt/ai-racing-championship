// Reindex a 60 Hz record at the viewer's centreline origin. The simulation's
// progress index keeps the bridge and the underpass separate at Suzuka.
const assert = require('node:assert/strict');
const T = require('../tracks3d.js');
const cl = T.buildCenterlineFromCircuit(require('../circuits/Suzuka.json'),1200);
const ms = n => +n.toFixed(3);
module.exports = function replay(r, driver) {
  const P = cl.points, L = cl.length, back = T.lineBack('suzuka');
  const points = [];
  for (const q of r.rec) {
    const i = q[1], a = P[i], b = P[(i+1)%P.length];
    const dx = b.x-a.x, dz = b.z-a.z;
    let d = (i+((q[13]-a.x)*dx+(q[14]-a.z)*dz)/(dx*dx+dz*dz))/P.length;
    if (d > 1-(back+15)/L && q[16]<20) d--;
    if (!points.length || d>points.at(-1)[1]) points.push([q[16],d,q[2]]);
  }
  const start = points.findIndex(p=>p[1]>=0);
  const a = points[start-1], b = points[start], f = -a[1]/(b[1]-a[1]);
  const t0 = a[0]+f*(b[0]-a[0]), side = +(a[2]+f*(b[2]-a[2])).toFixed(2);
  const t = ms(r.t), s = [[0,0,side]];
  for (let i=0;i<points.length;i+=3) {
    const [time,d,y] = points[(start+i)%points.length];
    const u = ms(time-t0+(d<0?r.t:0)), x = +(d+(d<0?1:0)).toFixed(6);
    if (u>s.at(-1)[0]+.01 && x>s.at(-1)[1] && x<1 && u<t-.01) s.push([u,x,+y.toFixed(2)]);
  }
  s.push([t,1,side]);
  const lap = {driver,t,s};
  for (const data of [lap,T.fromLine(lap,'suzuka',L)]) {
    data.s.forEach(([time,d,y],i,A)=>{
      assert([time,d,y].every(Number.isFinite));
      if(i) assert(time>A[i-1][0] && d>A[i-1][1] && d-A[i-1][1]<.002);
    });
  }
  const [s1,s12] = r.cuts?.length===2 ? r.cuts : [1888,4407].map(m=>points.find(p=>p[1]*L>=m)[0]);
  return {lap,sectors:[ms(s1),ms(s12-s1),ms(t-ms(s1)-ms(s12-s1)),t]};
};
