// A person on a keyboard, Suzuka time trial, Easy (Keyboard) setup. Hook for tools/easykeys/run.sh.
// Keys only: gas, brake, full turn (arrows) or gentle turn (Z / X), each fully on or off.
// Steering is looked at again every 0.13-0.17 s, never quicker; it aims at a point on the line with a slowly wandering
// error. Pedal keys go down and up early or late by a random amount (sd = noise x 0.03 s). It cannot see tyre slip.
'use strict';
const fs = require('fs');
module.exports = H => {
  const { cl } = H, ds = cl.segLen, N = 1200, L = cl.length;
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // the car anywhere on the lap at speed, as Training in the game does it: always forwards from the start
  function put(r, a) {
    r.step(1 / 60);      // after a reset the first step only sets where the car is on the lap
    const P = cl.points, M = P.length, to = ((Math.round(a.at / cl.segLen) % M) + M) % M; let k, n = 0;
    while ((k = (r.state().progressIndex % M + M) % M) !== to && n++ < 90) { const d = (to - k + M) % M, keep = P[k]; P[k] = P[(k + Math.min(30, d)) % M]; r.recover(0); P[k] = keep; r.step(1 / 60); }
    const p = P[k], y = Math.atan2(p.tx, p.tz) + a.deg * Math.PI / 180; P[k] = Object.assign({}, p, { tx: Math.sin(y), tz: Math.cos(y) }); r.recover(a.off); P[k] = p;
    r.setVelocity(Math.sin(y) * a.kmh / 3.6, 0, Math.cos(y) * a.kmh / 3.6); if (a.ers != null) r.setCharge(a.ers, a.gear);
  }
  // job: { off: [1200 cm], z: [[lift m, brake m, brake off m, gas m], ...], setup }
  function lap(job, seed, noise, opt = {}) {
    process.env.SETUP = JSON.stringify(job.setup); global.EK = job.ek || null;
    const R = rng(seed * 7919 + 13), gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-12)) * Math.cos(2 * Math.PI * R());
    const P = cl.points.map((p, i) => ({ x: p.x + p.nx * job.off[i] / 100, z: p.z + p.nz * job.off[i] / 100 }));
    const r = H.makeRace(opt.laps || 1, { qualifying: false, qualiStart: job.qualiStart || 0 }), S = r.SIM, C = r.CAR;
    if (job.sim) Object.assign(S, job.sim);
    let q = r.state().quaternion; const yaw = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), v0 = opt.v0 || 72.5;
    r.setVelocity(Math.sin(yaw) * v0, 0, Math.cos(yaw) * v0);
    if (opt.put) put(r, opt.put);
    const T0 = job.T || 0.6, ty = job.ty || 0.14, gain = job.gain || 1, pen = job.pen || 0.15, ph = R() * 6.28, amp = 0.10 + 0.10 * noise;
    let str = false, time = 0, upAt = 1e9, key = 0, m = 0, next = 0, presses = 0, out4 = 0, worst = 0, off1 = 0, feather = 0, zi = 0, ped = 0, last = -1, jit = [0, 0, 0, 0], wasV = v0;
    // bend of the line at each point (1/m), to know a straight
    const bend = P.map((p, i) => { const a = P[(i + N - 6) % N], b = P[(i + 6) % N], x1 = p.x - a.x, z1 = p.z - a.z, x2 = b.x - p.x, z2 = b.z - p.z; return Math.abs(Math.atan2(x1 * z2 - z1 * x2, x1 * x2 + z1 * z2)) / Math.hypot(b.x - a.x, b.z - a.z) * 2; });
    const rec = [], times = [], marks = [], z = job.z; let lapSeen = 1, hits = 0, back = 0; const fails = [], grassAt = [], cuts = [], bounds = opt.bounds || [];
    const newJit = () => { jit = [0, 1, 2, 3].map(() => gauss() * 0.03 * noise); };
    newJit(); let why = '';
    while (time < 100 * (opt.laps || 1) + 8) {
      const s = r.state();
      if (s.lap > lapSeen || s.finished) { times.push(s.lastLap); lapSeen = s.lap; zi = 0; if (s.finished) break; }
      const v = Math.max(1, s.speedKmh / 3.6), d = s.distanceAlong, k = Math.round(d / ds) % N;
      if (opt.put && cuts.length === bounds.length) break;
      if (time > back && (Math.abs(s.lateral) > 11 || v < 4 || s.wallHits > hits)) {
        if (!why) why = `off at ${d.toFixed(0)} m`; if (!opt.go || fails.length > 4) break;
        fails.push(d); r.recover(0); hits = s.wallHits; key = m = 0; next = time; back = time + 2.5;
        { const u = r.state().quaternion, y = Math.atan2(2 * (u.x * u.z + u.w * u.y), 1 - 2 * (u.x * u.x + u.y * u.y)); r.setVelocity(Math.sin(y) * 25, 0, Math.cos(y) * 25); } r.step(1 / 60); time += 1 / 60; continue;
      }
      // pedals
      let c = 0;
      if (!s.preStart) {
        const dd = d > L - 296 - 5 && s.lapTime < 20 ? d - L : d;
        while (zi < z.length && dd > z[zi][3] + (jit[3]) * v) { zi++; newJit(); }
        if (zi < z.length) { const Z = z[zi]; if (dd > Z[1] + jit[1] * v && dd < Z[2] + jit[2] * v) c = 2; else if (dd > Z[0] + jit[0] * v) c = 1; }
      }
      if (time >= next) {
        const step = (0.13 + 0.04 * R()); next = time + step;
        const h = Math.atan2(s.velocity.x, s.velocity.z), co = Math.cos(h), si = Math.sin(h), A = P[k], z0 = (s.position.x - A.x) * si + (s.position.z - A.z) * co;
        // on a straight a person looks far ahead and leaves a small error alone; before a bend he looks at the bend
        str = v > 45 && Math.abs(s.steerAngle) < .03; for (let i = 0; str && i * ds < v * 1.5; i += 3) if (bend[(k + i) % N] > (job.sb || .0012)) str = false;
        const T = str ? job.Ts || T0 : T0, dead = str ? job.db || 0 : 0;
        const u0 = k + (z0 + T * v) / ds + N, a0 = Math.floor(u0), b0 = u0 - a0, p = P[a0 % N], q1 = P[(a0 + 1) % N];
        const Y = (p.x + b0 * (q1.x - p.x) - s.position.x) * co - (p.z + b0 * (q1.z - p.z) - s.position.z) * si + (str ? .4 : 1) * amp * Math.sin(time * 4 + ph) + noise * 0.06 * gauss();
        const max = S.muY * (S.g + s.downforceN / S.mass), cap = Math.atan(S.wheelbase * max / v / v) + S.tanPeakY * S.steerCap * S.keySteerCap, rate = C.steerRate * S.steerSpeed / (1 + (v / 45) ** 2), ret = C.steerReturn * S.steerSpeed;
        const G = max * 0.92, K = gain * v * v / (3.4 + 0.00055 * v * v); let best = Infinity, bk = 0, bh = 0; 
        for (const u of job.arrows ? [0, -1, 1] : [0, -.5, .5, -1, 1])      // job.arrows: no Z / X
          for (const hold of u ? (job.tap && (job.arrows || Math.abs(u) === .5) ? [job.tap, step, step * 2] : [step, step * 2]) : [0]) {
          let w = s.yawRate * v, dl = s.steerAngle, l = m, y = 0, b = 0;
          for (let i = 0; i < Math.round(T / .02); i++) {
            const a = i * .02 < hold - 1e-5 ? u : 0, x = a * (.6 + .4 * Math.abs(a)), un = x * l < 0;
            l += (x - l) * Math.min(1, (!un && Math.abs(x) >= Math.abs(l) ? rate : ret) * .02); if (un && l * x > 0) l = 0;
            const cc = cap * (Math.abs(a) === .5 ? .21 : 1) / S.maxSteer; l = Math.max(-cc, Math.min(cc, l)); if (!a && Math.abs(l * S.maxSteer) > Math.abs(dl)) l = dl / S.maxSteer;
            dl += (l * S.maxSteer - dl) * C.steerApplyRate * .02; w += (Math.min(G, Math.max(-G, dl * K)) - w) * .02 / ty; b += w * .02; y += b * .02;
          }
          // a person leaves a small error alone: no key while the car ends up near enough by itself
          if (!u && Math.abs(y - Y) < dead) { best = -1; bk = 0; }
          const cost = (y - Y) ** 2 + pen * Math.abs(u) + (u * key < 0 ? pen : 0); if (cost < best) { best = cost; bk = u; bh = hold; }
        }
        if (bk && bk !== key) presses++; key = bk; upAt = bk && bh === job.tap ? time + bh * (1 + .15 * noise * gauss()) : 1e9;
        // out of slow corners a person taps the gas instead of holding it: 2 looks on, 1 off
        feather = c === 0 && v < (job.fv || 42) && v > 8 && Math.abs(s.steerAngle) > (job.fa || .062) ? (feather + 1) % 3 : 0;
      }
      if (time >= upAt) { key = 0; upAt = 1e9; }      // a short tap: up again before the next look
      if (c === 0 && feather === 2) c = 1;
      if (c === 0 && Math.abs(s.lateral) > 4.2 && v > 32 && !(d > 3880 && d < 4560)) c = 1;      // running wide in a corner: lift (not on the back straight)
      if (v < 13) c = 0; if (c !== last) { if (c !== 1) presses++; last = c; }
      H.carPos.y = s.position.y; r.setInput({ steer: key, analog: false, brake: +(c === 2), throttle: +(c === 0), handbrake: 0 });
      { const max = S.muY * (S.g + s.downforceN / S.mass), cap = Math.atan(S.wheelbase * max / v / v) + S.tanPeakY * S.steerCap * S.keySteerCap, rate = C.steerRate * S.steerSpeed / (1 + (v / 45) ** 2), ret = C.steerReturn * S.steerSpeed;
        const x = key * (.6 + .4 * Math.abs(key)), un = x * m < 0; m += (x - m) * (!un && Math.abs(x) >= Math.abs(m) ? rate : ret) / 60; if (un && m * x > 0) m = 0;
        const bd = cap * (Math.abs(key) === .5 ? .21 : 1) / S.maxSteer; m = Math.min(bd, Math.max(-bd, m)); }
      r.step(1 / 60); time += 1 / 60;
      const t = r.state(); let o = 0, on = H.onRoad(t.position.x, t.position.z); for (const x of t.surfaces) if (x) o++;
      r.setOnRoad(on);
      // the game's own time trial rule: all four wheels off the asphalt (kerbs count as outside)
      let all = !on; if (all) { const u = t.quaternion, y = Math.atan2(2 * (u.x * u.z + u.w * u.y), 1 - 2 * (u.x * u.x + u.y * u.y)), cc = Math.cos(y), sn = Math.sin(y), WX = C.wheelX || .85, WZ = C.wheelZ || 1.35;
        for (let i = 0; i < 4 && all; i++) { const lx = i & 1 ? WX : -WX, lz = i & 2 ? -WZ : WZ; if (H.onRoad(t.position.x + lx * cc + lz * sn, t.position.z - lx * sn + lz * cc)) all = false; } }
      if (o) off1 += 1 / 60; out4 = all && !s.preStart ? out4 + 1 / 60 : 0; worst = Math.max(worst, out4);
      if (out4 > 0.06 && !(grassAt.length && Math.abs(grassAt[grassAt.length - 1] - d) < 60)) grassAt.push(d);
      if (!s.preStart && lapSeen === 1) { const w = d > L - 299 && s.lapTime < 20 ? d - L : d; while (cuts.length < bounds.length && w >= bounds[cuts.length]) cuts.push(s.lapTime); }
      if (!s.preStart && (opt.rec)) rec.push([s.lap, k, s.lateral, v * 3.6, c, key, o, s.yawRate, s.steerAngle, Y0(s), m, s.wallHits, 0, s.position.x, s.position.z, s.downforceN, s.lapTime, time, 0, s.gear, s.ersCharge]);
      if (!s.preStart && lapSeen === 1) { const w = Math.floor(((d + 296) % L) / 250); if (w === marks.length) marks.push(+s.lapTime.toFixed(3)); }
    }
    r.dispose();
    return { t: times[0] || null, times, why: why || (times.length ? '' : 'slow'), grass: +off1.toFixed(2), out4: +worst.toFixed(2), presses, marks, rec, time, fails, grassAt, cuts };
  }
  const Y0 = () => 0;
  return require(require('path').resolve(process.env.JOB))({ lap, cl, H });
};
