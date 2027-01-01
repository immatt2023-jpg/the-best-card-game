(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const C = E.CARDS, CH = E.CHARS, SK = E.SKILLS;
  const PREFIX = 'zhipai-duel-v1-';
  const G = { mode: null, state: null, me: 0, view: null, peer: null, conn: null, code: '', disc: null, lastGid: null, overGid: null, botT: 0, retry: 0 };
  window.G = G;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function show(id) { ['auth', 'menu', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('on', s === id)); }
  let toastT;
  function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1900); }
  function closeSheet() { $('sheet').classList.remove('on'); }
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });

  /* ---------- 帳號與頭貼（資料存在這台裝置的瀏覽器） ---------- */
  const mem = {};
  const store = {
    get(k) { let v = null; try { v = JSON.parse(localStorage.getItem(k)); } catch (e) { /* 忽略 */ } return v != null ? v : (k in mem ? mem[k] : null); },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 忽略 */ } }
  };
  const BUILT = [['🐉', '#ff6a4a', '#5a0d0d'], ['🦊', '#ffa23c', '#5a2a05'], ['🐺', '#9fb4d8', '#1c2a44'], ['🦅', '#ffd86a', '#5a4208'], ['🐯', '#ffb84a', '#4a1d05'], ['🦉', '#b98cff', '#2a1060'], ['🐙', '#ff7ab8', '#5a0a38'], ['🤖', '#7df9ff', '#08384a'], ['🐼', '#e8f0ff', '#2a3448'], ['🦈', '#5ab4ff', '#08204a']];
  const okAv = (a) => typeof a === 'string' && (/^b:\d$/.test(a) || (a.length < 90000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a)));
  const safeProf = (p) => ({ name: String((p && p.name) || '玩家').slice(0, 12), av: p && okAv(p.av) ? p.av : 'b:0' });
  function avHtml(av, cls) {
    if (!okAv(av)) av = 'b:0';
    if (av[0] === 'd') return '<span class="av ' + (cls || '') + '"><img src="' + av + '" alt=""></span>';
    const b = BUILT[+av[2]];
    return '<span class="av ' + (cls || '') + '" style="background:radial-gradient(circle at 38% 30%,' + b[1] + ',' + b[2] + ')">' + b[0] + '</span>';
  }
  async function hashPw(salt, pw) {
    const str = salt + '|' + pw;
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* 改用備用雜湊 */ }
    let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return 'x' + (h >>> 0).toString(16);
  }
  const accounts = () => store.get('zp_acc') || {};
  function saveAcc() { if (!G.acc) return; const all = accounts(); Object.assign(all[G.acc.user], { name: G.acc.name, av: G.acc.av, w: G.acc.w, l: G.acc.l }); store.set('zp_acc', all); chip(); }
  const myProf = () => (G.acc ? { name: G.acc.name, av: G.acc.av } : { name: '玩家', av: 'b:0' });
  function enter(user) {
    const a = accounts()[user]; if (!a) return false;
    G.acc = { user: user, name: a.name || user, av: okAv(a.av) ? a.av : 'b:0', w: a.w || 0, l: a.l || 0 };
    store.set('zp_ses', user); chip(); show('menu'); return true;
  }
  async function authGo(create) {
    const user = $('auUser').value.trim(), pw = $('auPw').value;
    if (!/^[^\s]{2,12}$/.test(user)) return toast('帳號要 2～12 個字，不能有空白');
    if (pw.length < 4) return toast('密碼至少 4 個字');
    const all = accounts();
    if (create) {
      if (all[user]) return toast('這個帳號已經有人用了');
      const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
      all[user] = { salt: salt, hash: await hashPw(salt, pw), name: user, av: 'b:' + Math.floor(Math.random() * BUILT.length), w: 0, l: 0 };
      store.set('zp_acc', all); toast('帳號建立成功！');
    } else {
      if (!all[user]) return toast('找不到這個帳號，請先建立');
      if (all[user].hash !== await hashPw(all[user].salt, pw)) return toast('密碼不對');
    }
    $('auPw').value = ''; enter(user);
  }
  function chip() {
    const a = G.acc; if (!a) return;
    $('profChip').innerHTML = avHtml(a.av, 'lg') + '<div><b>' + esc(a.name) + '</b><small>' + a.w + ' 勝 ' + a.l + ' 敗 ‧ 點這裡改頭貼</small></div>';
  }
  function profileSheet() {
    const a = G.acc;
    let grid = ''; BUILT.forEach((b, i) => { grid += '<button class="avb' + (a.av === 'b:' + i ? ' sel' : '') + '" data-act="av:' + i + '">' + avHtml('b:' + i, 'lg') + '</button>'; });
    if (a.av[0] === 'd') grid += '<button class="avb sel">' + avHtml(a.av, 'lg') + '</button>';
    sheet('<h3>我的檔案</h3><p style="margin:2px 0 6px">帳號：' + esc(a.user) + ' ‧ ' + a.w + ' 勝 ' + a.l + ' 敗</p>' +
      '<div class="row" style="flex-wrap:nowrap;gap:8px"><input class="code" id="pfName" maxlength="12" style="flex:1;font-size:18px;letter-spacing:1px;width:auto" value="' + esc(a.name) + '"><button class="btn sm" style="width:auto;flex:none" data-act="pfname">改名字</button></div>' +
      '<h4 style="margin:12px 0 6px;color:var(--cy)">選頭貼</h4><div class="avg">' + grid + '</div>' +
      '<div class="col" style="margin-top:10px"><button class="btn pri" data-act="avup">上傳圖片當頭貼</button>' +
      '<button class="btn" data-act="mute">音效：' + (G.mute ? '關' : '開') + '</button><button class="btn dng" data-act="logout">登出</button></div>');
  }
  function upload(file) {
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
        const m = Math.min(img.width, img.height);
        cv.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
        const d = cv.toDataURL('image/jpeg', 0.82);
        if (!okAv(d)) return toast('這張圖片不能用，換一張試試');
        G.acc.av = d; saveAcc(); profileSheet(); toast('頭貼已更新');
      };
      img.onerror = () => toast('讀不到這張圖片');
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ---------- 音效（用程式合成，不需要音檔） ---------- */
  G.mute = !!store.get('zp_mute');
  let AC = null;
  function ac() {
    if (G.mute) return null;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; }
    return AC;
  }
  function tone(f, d, type, vol, to, delay) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.03);
  }
  function noise(d, vol, freq, delay, q) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + (delay || 0), n = Math.max(1, (a.sampleRate * d) | 0), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    src.buffer = b; fl.type = 'bandpass'; fl.frequency.value = freq || 1500; fl.Q.value = q || 1; g.gain.value = vol || 0.2;
    src.connect(fl); fl.connect(g); g.connect(a.destination); src.start(t);
  }
  const arp = (fs, d, type, vol, gap) => fs.forEach((f, i) => tone(f, d, type, vol, 0, i * gap));
  const SFX = {
    atk() { noise(0.22, 0.35, 1800, 0, 0.7); tone(150, 0.18, 'sawtooth', 0.16, 60, 0.03); },
    def() { tone(900, 0.12, 'square', 0.08); tone(1350, 0.2, 'square', 0.06, 1150, 0.02); noise(0.08, 0.18, 4200); },
    heal() { arp([660, 880, 1320], 0.24, 'sine', 0.13, 0.09); },
    eq() { tone(392, 0.12, 'triangle', 0.14); tone(587, 0.22, 'triangle', 0.14, 0, 0.1); noise(0.1, 0.08, 5200, 0.1); },
    tec() { tone(300, 0.3, 'sine', 0.14, 1100); tone(600, 0.3, 'sine', 0.07, 1600, 0.05); },
    job() { arp([523, 659, 784], 0.16, 'triangle', 0.12, 0.07); },
    hurt() { tone(180, 0.28, 'sawtooth', 0.22, 50); noise(0.18, 0.28, 500); },
    skill() { arp([523, 659, 784, 1047, 1319], 0.45, 'sine', 0.12, 0.11); },
    ult() { arp([392, 523, 659, 784, 1047, 1568], 0.7, 'sine', 0.12, 0.13); arp([196, 262, 330, 392], 0.8, 'triangle', 0.07, 0.2); },
    turn() { tone(880, 0.15, 'sine', 0.13); tone(1320, 0.28, 'sine', 0.11, 0, 0.12); },
    tick() { tone(1000, 0.05, 'square', 0.07); },
    win() { arp([523, 659, 784, 1047, 1319], 0.4, 'triangle', 0.15, 0.14); },
    lose() { arp([440, 392, 330, 262], 0.45, 'sine', 0.14, 0.18); },
    click() { tone(720, 0.035, 'square', 0.04); }
  };
  function sfx(n) { try { if (SFX[n]) SFX[n](); } catch (e) { /* 沒有聲音也沒關係 */ } }

  // 出牌特效：每張牌在中央亮相一次，再收進出牌區
  const castQ = []; let castBusy = false;
  function pumpCast() {
    if (castBusy || !castQ.length) return;
    castBusy = true;
    const it = castQ.shift(), c = C[it.c];
    sfx(c.k);
    const el = $('cast');
    el.className = 'on k-' + c.k + (it.mine ? ' mine' : ' opp');
    el.innerHTML = '<div class="cring"></div><div class="cring r2"></div><div class="cbig">' + cardHtml(it.c, -1) + '</div>';
    setTimeout(() => { el.className = ''; el.innerHTML = ''; castBusy = false; pumpCast(); }, castQ.length ? 430 : 640);
  }
  function heroFx(p, cls) {
    const el = $(p === G.view.me ? 'heroM' : 'heroO'); if (!el) return;
    const f = document.createElement('div'); f.className = 'hfx ' + cls; el.appendChild(f);
  }

  /* ---------- 連線與流程 ---------- */
  function newState() { return E.newGame((Date.now() ^ (Math.random() * 0x7fffffff)) | 0); }
  function send(a) {
    closeSheet();
    if (G.mode === 'guest') {
      if (!G.conn || !G.conn.open) return toast('連線中斷，重新連線中…');
      G.conn.send({ k: 'act', a: a });
      return;
    }
    if (G.pz.on) return toast('暫停中');
    const r = E.act(G.state, G.me, a);
    if (r.err) return toast(r.err);
    sync();
  }
  const T_TURN = 30000, T_RESP = 10000;
  G.pz = { on: false, req: null, left: 0 };
  // 暫停（房主端處理）：要雙方都同意才會暫停；跟電腦練習時直接暫停
  function pauseOp(p, op) {
    const z = G.pz, s = G.state;
    if (!s || s.winner != null) return;
    const start = () => { z.on = true; z.req = null; z.left = G.tm ? Math.max(0, G.tm.end - Date.now()) : 0; clearTimeout(G.tmT); clearTimeout(G.botT); };
    if (op === 'req') { if (z.on) return; if (G.mode === 'cpu' || z.req === 1 - p) start(); else z.req = z.req === p ? null : p; }
    else if (op === 'yes') { if (z.req === 1 - p) start(); }
    else if (op === 'no') z.req = null;
    else if (op === 'resume') { if (z.on) { z.on = false; if (G.tm) G.tm.end = Date.now() + z.left; } }
    sync();
  }
  function sendPause(op) {
    closeSheet();
    if (G.mode === 'guest') { if (G.conn && G.conn.open) G.conn.send({ k: 'pause', op: op }); }
    else pauseOp(G.me, op);
  }
  function tickTimer() {
    const s = G.state; clearTimeout(G.tmT);
    if (!s || s.winner != null) { G.tm = null; return null; }
    if (G.pzGid !== s.gid) { G.pzGid = s.gid; G.pz.on = false; G.pz.req = null; }
    if (G.pz.on && G.tm) return { who: G.tm.who, left: G.pz.left, total: G.tm.total, kind: G.tm.mode, paused: true };
    const now = Date.now(), pd = s.stack[s.stack.length - 1], key = s.gid + ':' + s.turnNo;
    let tm = G.tm;
    if (!tm || tm.key !== key) tm = G.tm = { key: key, turnLeft: T_TURN + (s.turnNo === 1 ? 8000 : 0), mode: null };
    if (pd) {
      if (tm.mode === 'turn') tm.turnLeft = Math.max(0, tm.end - now);
      if (tm.mode !== 'resp' || tm.pd !== pd || tm.who !== pd.p) { tm.mode = 'resp'; tm.pd = pd; tm.who = pd.p; tm.end = now + T_RESP; tm.total = T_RESP; }
    } else if (tm.mode !== 'turn') { tm.mode = 'turn'; tm.pd = null; tm.who = s.turn; tm.end = now + tm.turnLeft; tm.total = T_TURN; }
    if (G.evTGid !== s.gid) { G.evTGid = s.gid; G.evT = 0; }
    s.ev.forEach((e) => { if (e.q > G.evT) { G.evT = e.q; tm.end += e.t === 'ult' ? 3800 : 3200; } });
    G.tmT = setTimeout(timeUp, Math.max(0, tm.end - now) + 60);
    return { who: tm.who, left: Math.max(0, tm.end - now), total: tm.total, kind: tm.mode };
  }
  function timeUp() {
    const s = G.state, tm = G.tm;
    if (!s || !tm || G.pz.on || s.winner != null || Date.now() < tm.end) return;
    const who = E.actor(s), pd = s.stack[s.stack.length - 1], h = s.players[who].hand;
    let a;
    if (!pd) {
      const over = E.view(s, who).players[who].endOver, d = [];
      for (let i = h.length - 1; i >= 0 && d.length < over; i--) if (h[i] !== 'm_slashc') d.push(i);
      a = { t: 'end', discard: d };
    } else if (pd.type === 'nullify') a = { t: 'nullify', use: false };
    else if (pd.type === 'duel') a = { t: 'duel', i: null };
    else if (pd.type === 'toss') a = { t: 'toss', i: h.findIndex((c) => c !== 'm_slashc') };
    else a = { t: 'respond', kind: 'take' };
    s.log.push('⏰ «' + who + '» 時間到');
    E.act(s, who, a);
    if (who === G.me) { G.disc = null; G.pickX = null; G.pickD = null; closeSheet(); }
    sync();
  }
  function sync() {
    const tmr = tickTimer();
    const pz = { on: G.pz.on, req: G.pz.req };
    G.view = E.view(G.state, G.me); G.view.timer = tmr; G.view.pause = pz;
    if (G.mode === 'host' && G.conn && G.conn.open) { const gv = E.view(G.state, 1); gv.timer = tmr; gv.pause = pz; G.conn.send({ k: 'view', v: gv }); }
    render();
    if (G.mode === 'cpu') botTick();
  }
  function botTick() {
    clearTimeout(G.botT);
    if (!G.state || G.pz.on || E.actor(G.state) !== 1) return;
    G.botT = setTimeout(() => {
      if (G.mode !== 'cpu' || G.pz.on || E.actor(G.state) !== 1) return;
      const r = E.act(G.state, 1, E.bot(G.state, 1));
      if (r.err) { const t = G.state.stack[G.state.stack.length - 1]; E.act(G.state, 1, !t ? { t: 'end', discard: [] } : t.type === 'nullify' ? { t: 'nullify', use: false } : t.type === 'toss' ? { t: 'toss', i: G.state.players[1].hand.findIndex((c) => c !== 'm_slashc') } : t.type === 'duel' ? { t: 'duel', i: null } : { t: 'respond', kind: 'take' }); }
      sync();
    }, 850);
  }
  function startLocal() { G.state = newState(); G.me = 0; G.disc = null; G.profs = [myProf(), { name: '電腦', av: 'b:7' }]; show('game'); sync(); }
  function leave() {
    clearTimeout(G.botT); clearTimeout(G.tmT); G.tm = null;
    try { if (G.peer) G.peer.destroy(); } catch (e) { /* 忽略 */ }
    G.peer = G.conn = G.state = G.view = null; G.mode = null; G.disc = null; G.prev = null; G.lastGid = null; $('fx').innerHTML = '';
    $('over').classList.remove('on'); closeSheet(); show('menu');
  }

  function lobby(html) { $('lobbyBody').innerHTML = html; show('lobby'); }
  function peerErr(e) {
    const t = e && e.type;
    if (t === 'peer-unavailable') { if (G.mode === 'guest' && G.view) return; lobby('<div class="note">找不到這個房間。<br>請確認房號，並請房主停在等待畫面。</div>'); }
    else if (t === 'unavailable-id') host();
    else if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') toast('網路不穩，正在重試…');
    else if (t === 'browser-incompatible') lobby('<div class="note">這個瀏覽器不支援線上對戰，請改用 Chrome 或 Safari。</div>');
    else toast('連線問題：' + (t || e));
  }

  function host() {
    if (G.peer) try { G.peer.destroy(); } catch (e) { /* 忽略 */ }
    G.mode = 'host'; G.me = 0; G.state = null; G.profs = [myProf(), { name: '對手', av: 'b:0' }];
    G.code = String(Math.floor(10000 + Math.random() * 90000));
    lobby('<div class="note">正在開房間…</div>');
    const peer = G.peer = new Peer(PREFIX + G.code);
    peer.on('open', () => {
      const url = location.origin + location.pathname + '?room=' + G.code;
      lobby('<div class="note">把房號告訴朋友</div><div class="bigcode">' + G.code + '</div>' +
        '<button class="btn pri" id="bShare">📨 分享邀請連結</button><div class="note">等朋友加入後會自動開始。<br>請不要關掉或離開這個畫面。</div>');
      $('bShare').onclick = () => {
        if (navigator.share) navigator.share({ title: '紙牌對決', text: '來跟我打一場紙牌對決！房號 ' + G.code, url: url }).catch(() => {});
        else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('已複製邀請連結'));
        else toast(url);
      };
    });
    peer.on('connection', (conn) => {
      if (G.conn && G.conn.open && G.conn !== conn) try { G.conn.close(); } catch (e) { /* 忽略 */ }
      G.conn = conn;
      conn.on('open', () => {
        if (!G.state) { G.state = newState(); show('game'); } else toast('對手已連線');
        sync();
      });
      conn.on('data', (m) => {
        if (!m || G.conn !== conn) return;
        if (m.k === 'pause') return pauseOp(1, m.op);
        if (m.k === 'act') { if (G.pz.on) return conn.send({ k: 'err', m: '暫停中' }); const r = E.act(G.state, 1, m.a); if (r.err) conn.send({ k: 'err', m: r.err }); sync(); }
        else if (m.k === 'hello') { G.profs = [myProf(), safeProf(m.prof)]; conn.send({ k: 'prof', p: G.profs }); sync(); }
      });
      conn.on('close', () => { if (G.conn === conn && G.mode === 'host') toast('對手斷線了，等他重新加入…'); });
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { /* 忽略 */ } });
    peer.on('error', peerErr);
  }

  function join(code) {
    code = String(code || '').replace(/\D/g, '');
    if (code.length !== 5) return toast('請輸入 5 位數房號');
    G.mode = 'guest'; G.me = 1; G.code = code; G.view = null; G.retry = 0;
    lobby('<div class="note">正在加入房間 ' + code + ' …</div>');
    const peer = G.peer = new Peer();
    peer.on('open', connectGuest);
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { /* 忽略 */ } });
    peer.on('error', (e) => { peerErr(e); if (G.view && e.type === 'peer-unavailable') retryGuest(); });
  }
  function connectGuest() {
    if (G.mode !== 'guest' || !G.peer || G.peer.destroyed) return;
    const conn = G.conn = G.peer.connect(PREFIX + G.code, { reliable: true });
    conn.on('open', () => { G.retry = 0; conn.send({ k: 'hello', prof: myProf() }); });
    conn.on('data', (m) => {
      if (!m) return;
      if (m.k === 'view') { G.view = m.v; G.me = 1; show('game'); render(); }
      else if (m.k === 'prof' && Array.isArray(m.p)) { G.profs = m.p.map(safeProf); if (G.view) render(); }
      else if (m.k === 'err') toast(m.m);
    });
    conn.on('close', () => { if (G.conn === conn) retryGuest(); });
  }
  function retryGuest() {
    if (G.mode !== 'guest' || !G.view) return;
    if (G.retry++ > 20) return toast('無法重新連線，請回主選單重新加入');
    toast('連線中斷，重新連線中…');
    setTimeout(connectGuest, 2500);
  }

  /* ---------- 畫面 ---------- */
  const ART = {
    mantis: '<svg viewBox="0 0 100 100"><defs><radialGradient id="mg" cx="50%" cy="35%"><stop offset="0" stop-color="#3cff9a"/><stop offset=".55" stop-color="#0c6b4a"/><stop offset="1" stop-color="#03140f"/></radialGradient><linearGradient id="mb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b8ffd0"/><stop offset="1" stop-color="#1fa05c"/></linearGradient></defs><rect width="100" height="100" fill="url(#mg)"/><path d="M46 30Q36 14 22 8M54 30Q64 14 78 8" stroke="#d6ffe4" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M22 100Q-2 62 26 20Q22 56 46 84Z" fill="url(#mb)" stroke="#063" stroke-width="1.5"/><path d="M78 100Q102 62 74 20Q78 56 54 84Z" fill="url(#mb)" stroke="#063" stroke-width="1.5"/><path d="M50 26L70 46L50 70L30 46Z" fill="#14b866" stroke="#eafff2" stroke-width="2"/><path d="M50 40L56 52L50 64L44 52Z" fill="#0a7a44"/><ellipse cx="37" cy="44" rx="6" ry="9" fill="#fff36b" transform="rotate(-28 37 44)"/><ellipse cx="63" cy="44" rx="6" ry="9" fill="#fff36b" transform="rotate(28 63 44)"/><circle cx="38" cy="46" r="2.2" fill="#222"/><circle cx="62" cy="46" r="2.2" fill="#222"/></svg>',
    snake: '<svg viewBox="0 0 100 100"><defs><radialGradient id="sg" cx="50%" cy="35%"><stop offset="0" stop-color="#c58bff"/><stop offset=".55" stop-color="#4a1c8f"/><stop offset="1" stop-color="#0d0420"/></radialGradient><linearGradient id="sb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dffd6"/><stop offset="1" stop-color="#0d8f7a"/></linearGradient></defs><rect width="100" height="100" fill="url(#sg)"/><path d="M8 92Q40 70 74 86Q98 94 90 72Q82 56 52 62Q20 68 24 50Q28 40 44 44" stroke="url(#sb)" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M8 92Q40 70 74 86Q98 94 90 72Q82 56 52 62Q20 68 24 50Q28 40 44 44" stroke="#eafffa" stroke-width="2" stroke-dasharray="2 9" fill="none" stroke-linecap="round"/><path d="M34 46Q24 22 50 16Q76 22 66 46Q50 60 34 46Z" fill="#19c2a0" stroke="#eafffa" stroke-width="2"/><path d="M38 17L41 4L50 12L59 4L62 17Z" fill="#ffd25a" stroke="#7a5200" stroke-width="1.5"/><path d="M39 32L47 36L40 39Z" fill="#fff36b"/><path d="M61 32L53 36L60 39Z" fill="#fff36b"/><path d="M50 50L50 62M50 62L45 69M50 62L55 69" stroke="#ff4d6a" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M43 49L45 56M57 49L55 56" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>'
  };
  let artN = 0;
  function art(ch) { const n = '_' + (++artN); return ART[ch].replace(/id="(\w+)"/g, (m, k) => 'id="' + k + n + '"').replace(/url\(#(\w+)\)/g, (m, k) => 'url(#' + k + n + ')'); }
  const GEM = { atk: '攻', def: '防', heal: '回', tec: '技', job: '職', eq: '裝' };
  const nameOf = (v, p) => (p === v.me ? '你' : '對手');
  const logText = (v, t) => esc(t).replace(/«(\d)»/g, (m, d) => '<b>' + nameOf(v, +d) + '</b>');
  function heroHtml(ch, hp, id, big, av) {
    let inner = art(ch);
    if (av) {
      if (!okAv(av)) av = 'b:0';
      inner = av[0] === 'd' ? '<div class="avbig"><img src="' + av + '" alt=""></div>' : '<div class="avbig" style="background:radial-gradient(circle at 38% 30%,' + BUILT[+av[2]][1] + ',' + BUILT[+av[2]][2] + ')">' + BUILT[+av[2]][0] + '</div>';
    }
    return '<div class="hero' + (big ? ' big' : '') + '"' + (id ? ' id="' + id + '"' : '') + ' data-info="h:' + ch + '"><div class="ring">' + inner + '</div>' +
      (hp == null ? '' : '<div class="hpw"></div><div class="hp">' + hp + '</div>') + '</div>';
  }
  function slotHtml(id, label, ghost) {
    if (!id) return '<div class="slot"><span>' + ghost + '</span>' + label + '</div>';
    return '<div class="slot on" data-info="c:' + id + '"><div><span>' + C[id].icon + '</span>' + C[id].n + '</div></div>';
  }
  const prof = (v, p) => (G.profs && G.profs[p]) || { name: p === v.me ? '你' : '對手', av: 'b:0' };
  function panel(v, p) {
    const pl = v.players[p], ch = CH[pl.char], mine = p === v.me;
    let socks = '';
    const own = Object.keys(SK).filter((k) => SK[k].c === pl.char);
    pl.skills.forEach((k) => { socks += '<div class="sock on" data-info="s:' + k + '">' + SK[k].n[0] + '</div>'; });
    for (let i = pl.skills.length; i < own.length; i++) socks += '<div class="sock"></div>';
    socks += '<div class="sock ult' + (pl.ult ? ' on" data-info="u:' + pl.char : '') + '">★</div>';
    return '<div class="pn ' + (v.turn === p && v.winner == null ? 'turnOn ' : '') + (pl.sealed ? 'sealed' : '') + '">' +
      heroHtml(pl.char, pl.hp, mine ? 'heroM' : 'heroO', false, prof(v, p).av) +
      '<div class="pinfo"><div class="pname">' + esc(prof(v, p).name) + '<small data-info="h:' + pl.char + '"><span class="av ch">' + art(pl.char) + '</span>' + ch.n + '</small></div><div class="socks">' + socks + '</div>' +
      '<div class="psub">血量上限 ' + pl.maxHp + ' ‧ 手牌 ' + pl.handC + '/' + (pl.handLimit > 50 ? '∞' : pl.handLimit) + (pl.sealed ? ' ‧ 被封印' : '') + '</div></div>' +
      '<div class="slots">' + slotHtml(pl.weapon, '武器', '⚔️') + slotHtml(pl.armor, '防具', '🛡️') + '</div></div>';
  }
  function cardHtml(id, i, cls) {
    const c = C[id];
    const jb = c.job && c.k !== 'job';
    return '<div class="card k-' + c.k + (jb ? ' jobc ' : ' ') + (cls || '') + '" data-i="' + i + '"><div class="in"><div class="art"><span>' + c.icon + '</span>' + (jb ? '<div class="jr">＋職業卡</div>' : '') + '</div><div class="cn">' + c.n + '</div></div>' +
      '<div class="gw"></div><div class="gem">' + GEM[c.k] + '</div>' + (jb ? '<div class="jb">✦</div>' : '') + '</div>';
  }
  function btn(label, act, cls, dis) { return '<button class="btn sm ' + (cls || '') + '" data-act="' + act + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>'; }
  function blockPlan(v, prefer) {
    const my = v.players[v.me], pd = v.pending, ds = [];
    if (!pd || pd.type !== 'defend' || pd.unblock) return null;
    const par = [];
    my.hand.forEach((c, i) => { if (E.isDef(c) && i !== prefer) (c === 'parry' ? par : ds).push(i); });
    ds.sort((x, y) => (my.hand[x] === 'def' ? 0 : 1) - (my.hand[y] === 'def' ? 0 : 1));
    if (prefer != null) { ds.unshift(prefer); par.forEach((i) => ds.push(i)); }   // 沒指定時，「出防」不會自動用掉格擋
    let plan = null;
    if (ds.length >= pd.need) plan = { cards: ds.slice(0, pd.need), wood: false };
    else if (my.weapon === 'w_wood' && ds.length === pd.need - 1) plan = { cards: ds, wood: true };
    // 鐮刀斬：還要再加任意一張牌
    if (plan && pd.extra && my.hand.filter((c, i) => c !== 'm_slashc' && plan.cards.indexOf(i) < 0).length < 1) return null;
    return plan;
  }
  function usable(v, id) {
    const me = v.me, my = v.players[me], op = v.players[1 - me], pd = v.pending;
    if (v.winner != null) return false;
    if (id === 'heal' && my.canHeal && my.hp < my.maxHp) return true;
    if (pd) {
      if (pd.p !== me) return false;
      if (pd.type === 'nullify') return id === 'seal';
      if (pd.type === 'toss') return id !== 'm_slashc';
      if (pd.type === 'duel') return E.isAtk(id);
      return (E.isDef(id) && !!blockPlan(v, my.hand.indexOf(id))) || (id === 'counter' && pd.chain) || id === 'parry';
    }
    if (v.turn !== me || v.tf.forceEnd) return false;
    const atk = v.atkLeft > 0;
    if (E.isAtk(id) || id === 'arrow') return atk;
    if (id === 'm_slashc') return atk && (v.tf.used > 0 || v.tf.count > 0);
    if (id === 'dragon') return my.handC >= 2;
    if (E.isDef(id)) return (my.char === 'snake' && !v.tf.convUsed && atk) || (v.tf.defHeal === me && my.canHeal && my.hp < my.maxHp);
    if (id === 'counter' || id === 'seal' || id === 'parry') return false;
    if (id === 'heal') return (my.canHeal && my.hp < my.maxHp) || (my.skills.indexOf('s_tail') >= 0 && atk);
    if (id === 'magnet') return !!(op.handC || op.weapon || op.armor);
    if (id === 'destroy') return !!(op.weapon || op.armor);
    return true;
  }

  function render() {
    const v = G.view; if (!v) return;
    const me = v.me, my = v.players[me], op = v.players[1 - me], pd = v.pending;
    const myTurn = v.turn === me, prev = G.prev && G.prev.gid === v.gid ? G.prev : null;
    $('opp').innerHTML = panel(v, 1 - me);
    $('mine').innerHTML = panel(v, me);
    let backs = ''; for (let i = 0; i < Math.min(op.handN, 10); i++) backs += '<div class="back"></div>';
    $('ohand').innerHTML = backs;
    $('pile').innerHTML = '<span>🂠 <b>' + v.deckN + '</b></span><span>♻ <b>' + v.discardN + '</b></span><span>第 <b>' + v.turnNo + '</b> 回</span>';
    if (G.playGid !== v.gid) { G.playGid = v.gid; G.playSeen = v.turnNo <= 1 ? 0 : v.played.reduce((m, e) => Math.max(m, e.q), 0); }
    [[1 - me, 'zoneO'], [me, 'zoneM']].forEach((z) => {
      const all = v.played.filter((e) => e.p === z[0]), now = all.filter((e) => e.t === v.turnNo), show = all.slice(-3);
      let k = 0;
      $(z[1]).innerHTML = '<div class="zl">' + (z[0] === me ? '你' : '對手') + '出的牌' + (now.length ? '<b>本回合 ' + now.length + ' 張</b>' : '') + '</div><div class="zc">' +
        (show.map((e) => { const fresh = e.q > G.playSeen; return '<div class="pc' + (e.t === v.turnNo ? '' : ' old') + (fresh ? ' fly' : '') + '"' + (fresh ? ' style="--dl:' + (k++ * 0.16) + 's"' : '') + ' data-info="c:' + e.c + '">' + cardHtml(e.c, -1) + (fresh ? '<i class="burst"></i>' : '') + '</div>'; }).join('') || '<div class="ze">—</div>') + '</div>';
    });
    v.played.forEach((e) => { if (e.q > G.playSeen) { G.playSeen = e.q; if (castQ.length < 6) castQ.push({ c: e.c, mine: e.p === me }); if (C[e.c].k === 'def') setTimeout(() => heroFx(e.p, 'guard'), 60); } });
    pumpCast();
    $('ticker').innerHTML = v.log.filter((t) => t.indexOf('——') !== 0).slice(-4).map((t) => '<div>' + logText(v, t) + '</div>').join('');

    let pr = '', cls = '', acts = '';
    const over = my.endOver;
    const mainPhase = myTurn && !pd && v.winner == null;
    if (v.winner != null) { pr = v.winner === 2 ? '平手！' : v.winner === me ? '勝利！' : '敗北…'; G.disc = null; }
    else if (pd && pd.p === me && pd.type === 'nullify') {
      cls = 'warn';
      pr = pd.neg ? '對手用「無效」擋掉你的【' + pd.label + '】！要用「無效」反制嗎？' : '對手使用【' + pd.label + '】！要用「無效」嗎？';
      acts += btn('🚫 使用無效', 'nul:1', 'pri') + btn('不用', 'nul:0');
    } else if (pd && pd.p === me && pd.type === 'defend') {
      cls = 'warn';
      pr = '對手攻擊你！傷害 ' + pd.dmg + (pd.unblock ? '（「防」無效）' : pd.extra ? '（鐮刀斬：要 ' + pd.need + ' 張防＋任意 1 張牌才擋得住）' : pd.need > 1 ? '（要 ' + pd.need + ' 張防才擋得住）' : '');
      if (!pd.extra) G.pickX = null;
      if (G.pickX) { pr = '再點一張手牌，跟防一起丟出去'; acts += btn('取消', 'xcancel'); }
      else {
      const plan = blockPlan(v), ci = my.hand.indexOf('counter');
      if (plan) acts += btn('🛡️ 出防' + (pd.need > 1 ? ' ×' + pd.need : '') + (plan.wood ? '＋木劍' : ''), 'block', 'pri');
      const pi = my.hand.indexOf('parry');
      if (pi >= 0) acts += btn('🤺 格擋', 'parry:' + pi, 'pri');
      if (!pd.unblock && pd.need === 1 && !pd.extra) {
        if (my.weapon === 'w_wood' && !(plan && plan.wood)) acts += btn('🌳 木劍擋', 'rwood');
        if (my.skills.indexOf('m_dance') >= 0 && !pd.danced) acts += btn('🦋 飛舞', 'dance');
      }
      if (pd.chain && ci >= 0) acts += btn('↩️ 反擊', 'counter:' + ci);
      acts += btn('不擋（扣 ' + pd.dmg + ' 血）', 'take', 'dng');
      }
    } else if (pd && pd.p === me && pd.type === 'toss') {
      cls = 'warn'; pr = '被無情雙刀砍中！點一張手牌把它丟掉';
    } else if (pd && pd.p === me && pd.type === 'duel') {
      cls = 'warn'; pr = (pd.n ? '決鬥繼續！對手丟出了攻，換你' : '對手發起決鬥！') + '丟出一張「攻」，否則扣 1 滴血';
      const ai = my.hand.findIndex((c) => c === 'atk'), aj = my.hand.findIndex(E.isAtk);
      if (aj >= 0) acts += btn('🗡️ 丟出攻', 'duel:' + (ai >= 0 ? ai : aj), 'pri');
      acts += btn('扣 1 滴血', 'duel:x', 'dng');
    } else if (pd) { cls = 'wait'; pr = '等待對手回應…'; }
    else if (myTurn && G.disc) {
      pr = '手牌最多留 ' + my.handLimit + ' 張，請選 ' + over + ' 張丟掉（已選 ' + G.disc.size + '）';
      acts += btn('確定丟棄並結束', 'enddisc', 'pri', G.disc.size !== over) + btn('取消', 'canceldisc');
      const hi = my.hand.indexOf('heal');
      if (hi >= 0 && my.canHeal && my.hp < my.maxHp) acts += btn('💚 先用一張回', 'dischel:' + hi);
    } else if (myTurn && v.tf.forceEnd) {
      cls = 'warn'; pr = '被對手格擋！你的回合直接結束，請按「回合結束」';
    } else if (myTurn) {
      if (G.pickD != null && my.hand[G.pickD] !== 'dragon') G.pickD = null;
      pr = '你的回合' + (v.tf.noAtk ? ' ‧ 這回合不能攻擊' : '') + (v.tf.defHeal === me ? ' ‧ 防可以當回' : '') + (v.unblock ? ' ‧ 對手「防」無效' : '') + (v.dmg > 1 ? ' ‧ 攻擊傷害 ' + v.dmg : '');
      if (my.char === 'mantis') acts += btn('💚 不攻擊，回 1 血', 'sk:heal', '', v.tf.healUsed || v.tf.used > 0 || v.tf.count > 0 || my.hp >= my.maxHp || !my.canHeal);
      if (v.tf.free > 0 && !v.tf.noAtk) acts += btn('🌟 免費攻擊 ×' + v.tf.free, 'sk:free');
      if (my.weapon === 'w_sixth') acts += btn('☀️ 聖劍攻擊', 'sk:six', '', v.tf.six || v.tf.noAtk);
      if (my.weapon === 'w_gold' && my.hp === 2) acts += btn('🔪 金刀攻擊', 'sk:golda', '', v.tf.goldA || v.tf.noAtk);
      if (my.giantReady) acts += btn('🩸 血甲回 1 血', 'sk:giant', '', my.hp >= my.maxHp || !my.canHeal);
      if (my.ultDraws > 0) acts += btn('🐍 額外抽牌 ×' + my.ultDraws, 'sk:sdraw');
      if (my.weapon === 'w_wood') acts += btn('🌳 木劍', 'wood');
      if (G.pickD != null) { pr = '龍之吐息：點一張要丟掉的手牌'; acts = btn('取消', 'dcancel'); }
    } else { cls = 'wait'; pr = '對手的回合…'; }
    $('prompt').className = cls; $('prompt').textContent = pr; $('acts').innerHTML = acts;

    if (!(pd && pd.p === me && pd.type === 'defend')) G.pickX = null;
    if (!mainPhase) G.pickD = null;
    const inf = v.atkLeft > 50, n = inf ? 5 : Math.min(v.atkLeft, 5);
    let orbs = ''; for (let i = 0; i < 5; i++) orbs += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    const tm = v.timer;
    G.tEnd = tm ? Date.now() + tm.left : 0; G.tHold = tm && tm.paused ? tm.left : null;
    $('side').innerHTML = (tm && v.winner == null ? '<div class="clock ' + (tm.who === me ? 'me' : 'op') + (tm.kind === 'resp' ? ' resp' : '') + '" id="clock" data-total="' + tm.total + '"><b></b><span>' + (tm.who === me ? (tm.kind === 'resp' ? '快決定！' : '你的時間') : (tm.kind === 'resp' ? '對手思考中' : '對手的時間')) + '</span></div>' : '') +
      '<button class="endb" data-act="end"' + (mainPhase && !G.disc ? '' : ' disabled') + '>' + (mainPhase || (myTurn && v.winner == null) ? '回合<br>結束' : v.winner != null ? '結束' : '對手<br>回合') + '</button>' +
      '<div class="pp">' + (myTurn ? '可攻擊' : '對手可攻') + '<b>' + (inf ? '∞' : v.atkLeft) + '</b>次<div class="orbs">' + orbs + '</div></div>';

    const hand = $('hand');
    hand.innerHTML = my.hand.map((c, i) => cardHtml(c, i, G.pickD != null ? (i === G.pickD ? 're' : c !== 'm_slashc' ? 'ok' : '') : G.pickX ? (G.pickX.cards.indexOf(i) >= 0 ? 're' : c !== 'm_slashc' ? 'ok' : '') : G.disc ? (G.disc.has(i) ? 'pick' : '') : usable(v, c) ? (pd ? 're' : 'ok') : '')).join('') ||
      '<div class="note" style="margin:auto">沒有手牌</div>';
    const nC = my.hand.length, first = hand.querySelector('.card');
    if (first && nC > 1) {
      const cw = first.offsetWidth, w = hand.clientWidth - 24;
      hand.style.setProperty('--ov', Math.max(-cw * 0.3, Math.min(6, (w - cw * nC) / (nC - 1))) + 'px');
    }

    // 扣血／回血特效
    if (prev) [0, 1].forEach((p) => {
      const d = v.players[p].hp - prev.hp[p]; if (!d) return;
      if (d < 0) { setTimeout(() => sfx('hurt'), 180); setTimeout(() => heroFx(p, 'slash'), 30); } else setTimeout(() => heroFx(p, 'mend'), 30);
      const el = $(p === me ? 'heroM' : 'heroO'), f = document.createElement('div');
      f.className = 'float ' + (d < 0 ? 'd' : 'h'); f.textContent = (d > 0 ? '+' : '') + d; el.appendChild(f);
      if (d < 0) el.classList.add('hit');
    });
    if (prev && prev.turn !== v.turn && v.turn === me && v.winner == null) sfx('turn');
    if (v.winner == null && (!prev || prev.turn !== v.turn)) turnBanner(v.turn === me, v.turnNo);
    G.prev = { gid: v.gid, hp: v.players.map((x) => x.hp), discardN: v.discardN, turn: v.turn };
    drawFx(); clockTick();
    // 暫停畫面
    const pzEl = $('pz'), pa = v.pause || {};
    if (v.winner != null || (!pa.on && pa.req !== 1 - me)) pzEl.className = '';
    else {
      pzEl.className = 'on';
      pzEl.innerHTML = pa.on ? '<div class="box"><div class="pzi">⏸</div><h3>暫停中</h3><p>時間已經停住，準備好再繼續。</p><button class="btn pri" data-act="pz:resume">繼續遊戲</button></div>'
        : '<div class="box"><div class="pzi">⏸</div><h3>對手想要暫停</h3><p>你同意的話遊戲才會暫停。</p><div class="col"><button class="btn pri" data-act="pz:yes">同意暫停</button><button class="btn" data-act="pz:no">不要，繼續玩</button></div></div>';
    }
    const pb = $('pbtn'); if (pb) pb.classList.toggle('wait', pa.req === me);
    if (pa.req === me && !G.pzToast) { G.pzToast = true; toast('已送出暫停要求，等對手同意（再按一次取消）'); } else if (pa.req !== me) G.pzToast = false;
    // 學到技能的通知
    if (v.gid !== G.evGid) { G.evGid = v.gid; G.evSeen = v.turnNo <= 1 ? 0 : v.ev.reduce((m, e) => Math.max(m, e.q), 0); }
    v.ev.forEach((e) => { if (e.q > G.evSeen) { G.evSeen = e.q; fxQ.push({ e: e, mine: e.p === me }); } });
    pumpFx();

    if (v.gid !== G.lastGid) { G.lastGid = v.gid; G.overGid = null; intro(v); }
    else if (v.winner != null && G.overGid !== v.gid) { G.overGid = v.gid; setTimeout(() => gameOver(v), 900); }
  }

  // 換回合提示
  let tbT = 0;
  function turnBanner(mine, no) {
    const el = $('tban');
    el.className = ''; void el.offsetWidth;
    el.innerHTML = '<div class="tbin"><small>第 ' + no + ' 回合</small><b>' + (mine ? '你的回合' : '對手的回合') + '</b></div>';
    el.className = 'on ' + (mine ? 'me' : 'op');
    clearTimeout(tbT); tbT = setTimeout(() => { el.className = ''; el.innerHTML = ''; }, 1500);
  }
  function clockTick() {
    const c = $('clock'); if (!c) return;
    const left = G.tHold != null ? G.tHold : Math.max(0, G.tEnd - Date.now()), sec = Math.ceil(left / 1000);
    c.firstChild.textContent = sec;
    c.style.setProperty('--pct', Math.min(100, left / (+c.dataset.total) * 100) + '%');
    c.classList.toggle('low', sec <= 5);
    if (G.tHold == null && sec <= 5 && sec > 0 && c.classList.contains('me') && G.tickSec !== sec) { G.tickSec = sec; sfx('tick'); }
  }
  setInterval(clockTick, 200);

  // 技能通知動畫（排隊一個一個播）
  const fxQ = []; let fxBusy = false;
  function pumpFx() {
    if (fxBusy || !fxQ.length) return;
    fxBusy = true;
    sfx(fxQ[0].e.t === 'ult' ? 'ult' : 'skill');
    const it = fxQ.shift(), e = it.e, ult = e.t === 'ult';
    const name = ult ? CH[e.id].ult.n : SK[e.id].n, desc = (ult ? CH[e.id].ult.d : SK[e.id].d).replace('大招：', '');
    let sparks = ''; for (let i = 0; i < 18; i++) sparks += '<i style="--x:' + Math.round(Math.cos(i * 2.4) * (60 + (i * 37) % 110)) + 'px;--y:' + Math.round(Math.sin(i * 2.4) * (40 + (i * 53) % 90)) + 'px;--d:' + (i % 6) * 0.22 + 's;--s:' + (4 + (i % 4) * 2) + 'px"></i>';
    const el = $('skfx');
    el.className = 'on ' + (ult ? 'ult ' : '') + (it.mine ? 'mine' : 'opp');
    el.innerHTML = '<div class="rays"></div><div class="ring2"></div><div class="sparks">' + sparks + '</div>' +
      '<div class="who">' + esc(prof(G.view, e.p).name) + ' ' + (ult ? '大招覺醒！' : '學會新技能！') + '</div>' +
      '<div class="orb">' + (ult ? '★' : name[0]) + '</div><div class="sname">' + name + '</div><div class="sdesc">' + esc(desc) + '</div>';
    setTimeout(() => { el.classList.add('out'); }, ult ? 3100 : 2500);
    setTimeout(() => { el.className = ''; el.innerHTML = ''; fxBusy = false; pumpFx(); }, ult ? 3800 : 3200);
  }

  // 攻擊指示光弧：從攻擊者連到被攻擊者
  function drawFx() {
    const v = G.view, fx = $('fx'), pd = v && v.pending;
    if (!pd || pd.type !== 'defend' || (v.pause && v.pause.on) || !$('game').classList.contains('on') || !$('heroM')) { fx.innerHTML = ''; return; }
    const a = $(pd.p === v.me ? 'heroO' : 'heroM').getBoundingClientRect(), b = $(pd.p === v.me ? 'heroM' : 'heroO').getBoundingClientRect();
    const x1 = a.left + a.width / 2, y1 = a.top + a.height / 2, x2 = b.left + b.width / 2, y2 = b.top + b.height / 2;
    const cx = Math.min(window.innerWidth - 30, Math.max(x1, x2) + window.innerWidth * 0.45), cy = (y1 + y2) / 2;
    const d = 'M' + x1 + ' ' + y1 + ' Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y2;
    fx.setAttribute('class', pd.p === v.me ? 'red' : '');
    fx.innerHTML = '<path class="g" d="' + d + '"/><path class="l" d="' + d + '"/><circle cx="' + x2 + '" cy="' + y2 + '" r="7"/>';
  }
  window.addEventListener('resize', () => { if (G.view && $('game').classList.contains('on')) render(); });

  function intro(v) {
    const my = v.players[v.me], op = v.players[1 - v.me], ch = CH[my.char];
    $('overBox').innerHTML = '<div class="vs" style="justify-content:center">' + heroHtml(my.char, null, null, true) + '<b>VS</b>' + heroHtml(op.char, null, null, true) + '</div>' +
      '<div class="coin">🪙</div><h3>' + (v.first === v.me ? '你先攻！' : '對手先攻') + '</h3>' +
      '<p class="vsn">' + avHtml(prof(v, v.me).av) + esc(prof(v, v.me).name) + ' <i>vs</i> ' + avHtml(prof(v, 1 - v.me).av) + esc(prof(v, 1 - v.me).name) + '</p>' +
      '<p>你的角色：<b>' + ch.n + '</b><br>' + esc(ch.d) + '</p><button class="btn pri" id="bGo">開始對戰</button>';
    $('over').classList.add('on');
    $('bGo').onclick = () => $('over').classList.remove('on');
  }
  function gameOver(v) {
    if (!G.view || G.view.gid !== v.gid) return;
    const win = v.winner === v.me, dr = v.winner === 2;
    sfx(win || dr ? 'win' : 'lose');
    if (G.acc && G.statGid !== v.gid && !dr) { G.statGid = v.gid; if (win) G.acc.w++; else G.acc.l++; saveAcc(); }
    $('overBox').innerHTML = '<div class="result ' + (win || dr ? 'w' : 'l') + '">' + (dr ? '平手' : win ? '勝利' : '敗北') + '</div>' +
      '<div class="row">' + heroHtml(v.players[v.me].char, null, null, true) + '</div>' +
      '<div class="col" style="margin-top:16px">' + (G.mode === 'guest' ? '<p class="note" style="margin:auto">等房主按「再來一局」…</p>' : '<button class="btn pri" id="bAgain">再來一局</button>') +
      '<button class="btn" id="bSee">看看戰況</button><button class="btn" id="bQuit">回主選單</button></div>';
    $('over').classList.add('on');
    if ($('bAgain')) $('bAgain').onclick = () => { $('over').classList.remove('on'); G.state = newState(); G.disc = null; sync(); };
    $('bSee').onclick = () => $('over').classList.remove('on');
    $('bQuit').onclick = leave;
  }
  function logSheet() {
    const v = G.view;
    sheet('<h3>對戰紀錄</h3><div class="flog">' + v.log.map((t) => '<div' + (t.indexOf('——') === 0 ? ' class="t"' : '') + '>' + logText(v, t) + '</div>').join('') + '</div>');
    $('sheetBox').scrollTop = 1e6;
  }
  function menuSheet() {
    sheet('<h3>選單</h3><div class="col"><button class="btn" data-act="log">對戰紀錄</button><button class="btn" data-act="lib">規則與卡牌圖鑑</button><button class="btn dng" data-act="quit">離開對戰</button></div>');
  }

  /* ---------- 卡片說明與出牌 ---------- */
  function sheet(html) { $('sheetBox').innerHTML = html + '<div class="col" style="margin-top:9px"><button class="btn sm" data-close="1">關閉</button></div>'; $('sheet').classList.add('on'); }
  function info(key) {
    const t = key[0], id = key.slice(2);
    if (t === 'c') sheet('<h3>' + C[id].icon + ' ' + C[id].n + '</h3><p>' + esc(C[id].d) + '</p>');
    else if (t === 's') sheet('<h3>✨ ' + SK[id].n + '</h3><p>' + esc(SK[id].d) + '</p>');
    else if (t === 'u') sheet('<h3>🌟 ' + CH[id].ult.n + '</h3><p>' + esc(CH[id].ult.d) + '</p>');
    else if (t === 'h') sheet('<h3>' + CH[id].icon + ' ' + CH[id].n + '</h3><p>' + esc(CH[id].d) + '</p><p>' + esc(CH[id].ult.d) + '</p>');
  }
  function cardSheet(i) {
    const v = G.view, me = v.me, my = v.players[me], op = v.players[1 - me], id = my.hand[i], c = C[id], pd = v.pending;
    let b = '', why = '';
    const B = (label, act, pri) => { b += '<button class="btn ' + (pri ? 'pri' : '') + '" data-act="' + act + '">' + label + '</button>'; };
    if (v.winner != null) why = '';
    else if (id === 'heal') {
      const main = !pd && v.turn === me && !v.tf.forceEnd;
      if (!my.canHeal) why = '現在無法使用「回」'; else if (my.hp >= my.maxHp) why = '血量已滿'; else B('💚 回血（隨時可用）', 'play:' + i, 1);
      if (main && my.skills.indexOf('s_tail') >= 0 && v.atkLeft > 0) B('🐍 當作「攻」使用', 'playatk:' + i);
      if (pd && pd.p === me && pd.type === 'toss') B('🗑️ 丟掉這張', 'toss:' + i);
    }
    else if (pd && pd.p === me && pd.type === 'nullify') {
      if (id === 'seal') B('🚫 使用無效', 'nul:1', 1); else why = '現在只能決定要不要用「無效」';
    } else if (pd && pd.p === me && pd.type === 'defend') {
      if (E.isDef(id)) { if (pd.unblock) why = '這次攻擊「防」無效'; else if (!blockPlan(v, i)) why = '需要 ' + pd.need + ' 張「防」才擋得住'; else B((id === 'parry' ? '🤺 格擋（對手回合直接結束）' : '🛡️ 用來防禦') + (pd.need > 1 ? '（會一起打出 ' + pd.need + ' 張）' : ''), 'block:' + i, 1); }
      else if (id === 'counter') { if (pd.chain) B('↩️ 反擊', 'counter:' + i, 1); else why = '這次不能反擊'; }
      else if (id === 'parry') B('🤺 格擋（對手回合直接結束）', 'parry:' + i, 1);
      else why = '現在要先回應對手的攻擊';
    } else if (pd && pd.p === me && pd.type === 'toss') {
      if (id === 'm_slashc') why = '鐮刀斬不能丟棄'; else B('🗑️ 丟掉這張', 'toss:' + i, 1);
    } else if (pd && pd.p === me && pd.type === 'duel') {
      if (E.isAtk(id)) B('🗡️ 丟出這張攻', 'duel:' + i, 1); else why = '決鬥只能丟出「攻」';
    } else if (pd || v.turn !== me) why = id === 'seal' ? '「無效」要在對手出牌的當下使用' : '還沒輪到你';
    else if (v.tf.forceEnd) why = '被格擋了，這回合只能結束';
    else {
      const noAtk = v.atkLeft <= 0;
      if (E.isAtk(id) || id === 'arrow') { if (noAtk) why = '這回合不能再攻擊了'; else B('🗡️ 攻擊！', 'play:' + i, 1); }
      else if (id === 'm_slashc') { if (!(v.tf.used > 0 || v.tf.count > 0)) why = '要先用過「攻」才能打出'; else if (noAtk) why = '這回合不能再攻擊了'; else B('🌙 鐮刀斬！', 'play:' + i, 1); }
      else if (id === 'seal') why = '「無效」要在對手出牌的當下使用';
      else if (id === 'destroy') {
        if (op.weapon) B('🔨 破壞武器【' + C[op.weapon].n + '】', 'mag:' + i + ':weapon', 1);
        if (op.armor) B('🔨 破壞防具【' + C[op.armor].n + '】', 'mag:' + i + ':armor', !op.weapon);
        if (!b) why = '對手沒有裝備';
      }
      else if (id === 'dragon') { if (my.handC >= 2) B('🐲 發動（再選一張牌丟掉）', 'dragon:' + i, 1); else why = '需要另外一張手牌可以丟'; }
      else if (E.isDef(id) && v.tf.defHeal === me && my.canHeal && my.hp < my.maxHp) {
        B('💗 當作「回」使用', 'playheal:' + i, 1);
        if (my.char === 'snake' && !v.tf.convUsed && !noAtk) B('🐍 當作「攻」使用', 'playatk:' + i);
      }
      else if (E.isDef(id)) {
        if (my.char === 'snake' && !v.tf.convUsed && !noAtk) B('🐍 當作「攻」使用', 'playatk:' + i);
        else why = '「防」要等對手攻擊時才能出';
      } else if (id === 'counter') why = '「反擊」要等對手攻擊時才能出';
      else if (id === 'parry') why = '「格擋」要等對手攻擊時才能出';
      else if (id === 'heal') {
        if (!my.canHeal) why = '對手的裝備讓你無法使用「回」'; else if (my.hp >= my.maxHp) why = '血量已滿'; else B('💚 回血', 'play:' + i, 1);
        if (my.skills.indexOf('s_tail') >= 0 && !noAtk) B('🐍 當作「攻」使用', 'playatk:' + i);
      } else if (id === 'magnet') {
        if (op.handC) B('🧲 吸一張手牌（隨機）', 'mag:' + i + ':hand', 1);
        if (op.weapon) B('🧲 吸武器【' + C[op.weapon].n + '】' + (my.weapon ? '（丟掉你的 ' + C[my.weapon].n + '）' : ''), 'mag:' + i + ':weapon');
        if (op.armor) B('🧲 吸防具【' + C[op.armor].n + '】' + (my.armor ? '（丟掉你的 ' + C[my.armor].n + '）' : ''), 'mag:' + i + ':armor');
        if (!b) why = '對手沒有東西可以吸';
      } else if (c.k === 'eq') {
        const old = my[c.slot];
        B('🎽 裝備' + (old ? '（丟掉 ' + C[old].n + '）' : ''), 'play:' + i, 1);
      } else B('使用', 'play:' + i, 1);
    }
    sheet('<div class="row" style="justify-content:flex-start;gap:14px;flex-wrap:nowrap"><div class="cwrap">' + cardHtml(id, -1) + '</div><div style="flex:1"><h3>' + c.n + '</h3><p>' + esc(c.d) + '</p></div></div>' +
      '<div class="col">' + b + '</div>' + (why ? '<div class="why">' + why + '</div>' : ''));
  }
  function woodSheet() {
    sheet('<h3>🌳 世界樹木劍</h3><p>' + esc(C.w_wood.d) + '</p><div class="col">' +
      '<button class="btn" data-act="wd:atk">🗡️ 當作「攻」</button><button class="btn" data-act="wd:heal">💚 當作「回」</button><button class="btn" data-act="wd:draw">🃏 抽 2 張牌</button></div>');
  }

  function doAct(a) {
    const p = a.split(':');
    if (['av', 'avup', 'pfname', 'mute', 'logout', 'prof', 'lib'].indexOf(p[0]) >= 0 && !G.view) { G.view = null; }
    const v = G.view, my = v ? v.players[v.me] : null;
    switch (p[0]) {
      case 'play': return send({ t: 'play', i: +p[1] });
      case 'playatk': return send({ t: 'play', i: +p[1], asAtk: true });
      case 'playheal': return send({ t: 'play', i: +p[1], asHeal: true });
      case 'dragon': G.pickD = +p[1]; closeSheet(); return render();
      case 'dcancel': G.pickD = null; return render();
      case 'mag': return send({ t: 'play', i: +p[1], target: p[2] });
      case 'sk': return send({ t: 'skill', id: p[1] });
      case 'wood': return woodSheet();
      case 'wd': return send({ t: 'skill', id: 'wood', as: p[1] });
      case 'block': { const pl = blockPlan(v, p[1] == null ? null : +p[1]); if (!pl) return toast('防不夠'); if (v.pending.extra) { G.pickX = pl; closeSheet(); return render(); } return send({ t: 'respond', kind: 'block', cards: pl.cards, wood: pl.wood }); }
      case 'xcancel': G.pickX = null; return render();
      case 'toss': return send({ t: 'toss', i: +p[1] });
      case 'nul': return send({ t: 'nullify', use: p[1] === '1' });
      case 'counter': return send({ t: 'respond', kind: 'counter', i: +p[1] });
      case 'parry': return send({ t: 'respond', kind: 'parry', i: +p[1] });
      case 'rwood': return send({ t: 'respond', kind: 'block', cards: [], wood: true });
      case 'dance': return send({ t: 'respond', kind: 'dance' });
      case 'take': return send({ t: 'respond', kind: 'take' });
      case 'duel': return send({ t: 'duel', i: p[1] === 'x' ? null : +p[1] });
      case 'end':
        if (my.endOver > 0) { G.disc = new Set(); render(); } else send({ t: 'end', discard: [] });
        return;
      case 'enddisc': { const d = Array.from(G.disc); G.disc = null; return send({ t: 'end', discard: d }); }
      case 'canceldisc': G.disc = null; return render();
      case 'dischel': G.disc = null; return send({ t: 'play', i: +p[1] });
      case 'av': G.acc.av = 'b:' + p[1]; saveAcc(); return profileSheet();
      case 'avup': return $('avFile').click();
      case 'pfname': { const n = $('pfName').value.trim().slice(0, 12); if (!n) return toast('名字不能空白'); G.acc.name = n; saveAcc(); return toast('名字已更新'); }
      case 'mute': G.mute = !G.mute; store.set('zp_mute', G.mute); if (!G.mute) sfx('turn'); return profileSheet();
      case 'logout': G.acc = null; store.set('zp_ses', null); closeSheet(); return show('auth');
      case 'prof': return profileSheet();
      case 'pause': return sendPause('req');
      case 'pz': return sendPause(p[1]);
      case 'log': return logSheet();
      case 'menu': return menuSheet();
      case 'lib': return library();
      case 'quit': closeSheet(); return leave();
    }
  }

  document.addEventListener('click', (e) => {
    let t = e.target.closest('[data-act],[data-info],[data-close],.card');
    if (t && t.classList.contains('card') && t.parentNode.id !== 'hand') t = t.closest('[data-info]');
    if (!t) return;
    if (t.dataset.close) return closeSheet();
    if (t.dataset.act) return doAct(t.dataset.act);
    if (t.dataset.info) return info(t.dataset.info);
    if (t.classList.contains('card') && t.parentNode.id === 'hand') {
      const i = +t.dataset.i, v = G.view;
      if (G.pickD != null) {
        if (i === G.pickD) return toast('請選另一張牌來丟');
        if (v.players[v.me].hand[i] === 'm_slashc') return toast('鐮刀斬不能丟');
        const d = G.pickD; G.pickD = null;
        return send({ t: 'play', i: d, extra: i });
      }
      if (G.pickX) {
        if (G.pickX.cards.indexOf(i) >= 0) return toast('這張已經當作防了，請選另一張');
        if (v.players[v.me].hand[i] === 'm_slashc') return toast('鐮刀斬不能丟');
        const pl = G.pickX; G.pickX = null;
        return send({ t: 'respond', kind: 'block', cards: pl.cards, wood: pl.wood, extra: i });
      }
      if (G.disc) {
        const over = v.players[v.me].endOver;
        if (v.players[v.me].hand[i] === 'm_slashc') return toast('鐮刀斬不能丟棄');
        if (G.disc.has(i)) G.disc.delete(i); else if (G.disc.size < over) G.disc.add(i); else toast('只需要丟 ' + over + ' 張');
        return render();
      }
      cardSheet(i);
    }
  });

  function library() {
    let h = '<div class="lib"><h3>規則</h3>' +
      '<div class="it">1. 兩位玩家共用一個牌庫，擲硬幣決定先攻，角色隨機分配，每人 4 滴血。</div>' +
      '<div class="it">2. 開局各抽 5 張。輪到你時先抽 2 張，再自由出牌，最後結束回合（手牌最多留的張數＝你現在的血量，有些技能會再加）。</div>' +
      '<div class="it">3.「攻」一回合只能出一次（除非有特性），打中扣 1 滴血；對手可以用「防」擋。其他牌可以無限出。</div>' +
      '<div class="it">　「無效」可以在對手出牌、發動角色技能或裝備能力的當下使用，把它無效掉。</div>' +
      '<div class="it">4. 寫著「＋抽職業卡」的牌，使用後可以抽一張角色專屬技能。四招抽完再抽就獲得大招。</div>' +
      '<div class="it">5. 可以裝一件武器和一件防具，換新的就要把舊的丟掉。</div>' +
      '<div class="it">6. 對手血量歸零就獲勝。</div><h4>角色</h4>';
    Object.keys(CH).forEach((k) => {
      h += '<div class="it"><b>' + CH[k].icon + ' ' + CH[k].n + '</b>：' + esc(CH[k].d) + '</div>';
      Object.keys(SK).filter((s) => SK[s].c === k).forEach((s) => { h += '<div class="it">　✨<b>' + SK[s].n + '</b>：' + esc(SK[s].d) + '</div>'; });
      h += '<div class="it">　🌟<b>' + CH[k].ult.n + '</b>：' + esc(CH[k].ult.d.replace('大招：', '')) + '</div>';
    });
    h += '<h4>牌庫（共 ' + Object.values(E.DECK).reduce((a, b) => a + b, 0) + ' 張）</h4>';
    Object.keys(E.DECK).forEach((k) => { h += '<div class="it"><b>' + C[k].icon + ' ' + C[k].n + (C[k].job && C[k].k !== 'job' ? '＋' : '') + '</b> ×' + E.DECK[k] + '：' + esc(C[k].d) + '</div>'; });
    sheet(h + '</div>');
  }

  $('menuVs').innerHTML = heroHtml('mantis', null, null, true) + '<b>VS</b>' + heroHtml('snake', null, null, true);
  $('bHost').onclick = host;
  $('bJoin').onclick = () => join($('joinCode').value);
  $('bCpu').onclick = () => { G.mode = 'cpu'; startLocal(); };
  $('auIn').onclick = () => authGo(false);
  $('auNew').onclick = () => authGo(true);
  $('avFile').onchange = (e) => { upload(e.target.files[0]); e.target.value = ''; };
  document.addEventListener('pointerdown', () => { ac(); }, { passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest('button')) sfx('click'); }, true);
  if (window.NO_ONLINE) $('bHost').onclick = $('bJoin').onclick = () => lobby('<div class="note">這個頁面是 Claude 作品版，環境不允許連線，所以不能線上對戰。<br>要線上對戰請用放在 GitHub Pages 的版本；這裡可以跟電腦練習。</div>');
  if (!enter(store.get('zp_ses'))) show('auth');
  $('bLib').onclick = library;
  $('bBack').onclick = leave;
  window.addEventListener('beforeunload', (e) => { if (G.view && G.view.winner == null && G.mode !== 'cpu') { e.preventDefault(); e.returnValue = ''; } });
  const q = new URLSearchParams(location.search).get('room');
  if (q) { $('joinCode').value = q.replace(/\D/g, '').slice(0, 5); }
})();
