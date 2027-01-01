const E=require('../src/engine.js');const assert=require('assert');
function mk(c0,c1){const s=E.newGame(5,{chars:[c0||'mantis',c1||'snake']});s.stack=[];s.turn=0;s.tf={used:0,count:0,unlimited:false,breakdef:false,healUsed:false,convUsed:false,noAtk:false,forceEnd:false,free:0};s.players.forEach(p=>{p.hand=[];p.hp=4;p.maxHp=4});return s;}
const ok=(r)=>{assert(!r.err,r.err)};const bad=(r)=>assert(r.err,'expected error');
let s,A,B;
// 反擊：自己不受傷，反打2
s=mk();[A,B]=s.players;A.hand=['atk'];B.hand=['counter'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'counter',i:0}));assert.equal(B.hp,4);ok(E.act(s,0,{t:'respond',kind:'take'}));assert.equal(A.hp,2);
// 巨人斧：要2張防，被擋抽1，最多攻1次
s=mk('snake','mantis');[A,B]=s.players;A.weapon='w_axe';A.hand=['atk','atk'];B.hand=['def','def','def'];ok(E.act(s,0,{t:'play',i:0}));bad(E.act(s,1,{t:'respond',kind:'block',cards:[0]}));ok(E.act(s,1,{t:'respond',kind:'block',cards:[0,1]}));assert.equal(B.hand.length,1);assert.equal(A.hand.length,2);assert.equal(B.hp,4);bad(E.act(s,0,{t:'play',i:0}));
// 格擋：對手回合直接結束
s=mk();[A,B]=s.players;A.hand=['atk','heal','atk'];B.hand=['parry'];ok(E.act(s,0,{t:'play',i:0}));bad(E.act(s,1,{t:'respond',kind:'block',cards:[0]}));ok(E.act(s,1,{t:'respond',kind:'parry',i:0}));assert(s.tf.forceEnd);assert.equal(B.skills.length,1);bad(E.act(s,0,{t:'play',i:0}));ok(E.act(s,0,{t:'end',discard:[]}));assert.equal(s.turn,1);
// 無效：擋掉攻擊
s=mk();[A,B]=s.players;A.hand=['atk'];B.hand=['seal'];ok(E.act(s,0,{t:'play',i:0}));assert.equal(E.actor(s),1);ok(E.act(s,1,{t:'nullify',use:true}));assert.equal(s.stack.length,0);assert.equal(B.hp,4);assert.equal(B.hand.length,0);
// 無效：擋掉防，攻擊繼續；無效反制無效
s=mk();[A,B]=s.players;A.hand=['atk','seal'];B.hand=['def'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'block',cards:[0]}));assert.equal(E.actor(s),0);ok(E.act(s,0,{t:'nullify',use:true}));assert.equal(E.actor(s),1);assert.equal(s.stack[0].type,'defend');ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,3);
s=mk();[A,B]=s.players;A.hand=['atk','seal'];B.hand=['seal'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'nullify',use:true}));assert.equal(E.actor(s),0);ok(E.act(s,0,{t:'nullify',use:true}));assert.equal(s.stack[0].type,'defend');
// 無效裝備 → 進棄牌
s=mk();[A,B]=s.players;A.hand=['w_spear'];B.hand=['seal'];const d0=s.discard.length;ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'nullify',use:true}));assert.equal(A.weapon,null);assert(s.discard.includes('w_spear'));
// 磁鐵：吸裝備直接取代
s=mk();[A,B]=s.players;A.hand=['magnet'];A.weapon='w_wood';B.weapon='w_spear';ok(E.act(s,0,{t:'play',i:0,target:'weapon'}));assert.equal(A.weapon,'w_spear');assert.equal(B.weapon,null);assert(s.discard.includes('w_wood'));
// 巨人血甲：上限+1，不自動回，一次性回血
s=mk();[A,B]=s.players;A.hp=2;A.hand=['a_giant'];ok(E.act(s,0,{t:'play',i:0}));assert.equal(A.maxHp,5);assert.equal(A.hp,2);ok(E.act(s,0,{t:'skill',id:'giant'}));assert.equal(A.hp,3);bad(E.act(s,0,{t:'skill',id:'giant'}));
// 螳螂：不攻擊才能回血
s=mk();[A,B]=s.players;A.hp=2;A.hand=['atk'];ok(E.act(s,0,{t:'skill',id:'heal'}));assert.equal(A.hp,3);bad(E.act(s,0,{t:'play',i:0}));
s=mk();[A,B]=s.players;A.hp=2;A.hand=['atk'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));bad(E.act(s,0,{t:'skill',id:'heal'}));
// 鐮刀斬＋螳螂鐮
s=mk();[A,B]=s.players;A.skills=['m_slash','m_scythe','m_combo'];A.hand=['m_slashc','atk','atk'];bad(E.act(s,0,{t:'play',i:0}));ok(E.act(s,0,{t:'play',i:1}));ok(E.act(s,1,{t:'respond',kind:'take'}));ok(E.act(s,0,{t:'play',i:0}));assert.equal(A.hand.length,4);ok(E.act(s,1,{t:'respond',kind:'take'}));assert(A.slashOut);ok(E.act(s,0,{t:'play',i:0}));assert.equal(A.hand.length,3,'螳螂鐮只抽一次');ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,1);ok(E.act(s,0,{t:'end',discard:[]}));assert(A.hand.includes('m_slashc'));
// 鐮刀斬佔一格：5張+斬出去 → 要丟1
s=mk();[A,B]=s.players;A.skills=['m_slash'];A.hand=['atk','def','def','def','def','def','m_slashc'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));ok(E.act(s,0,{t:'play',i:5}));ok(E.act(s,1,{t:'respond',kind:'take'}));bad(E.act(s,0,{t:'end',discard:[0]}));ok(E.act(s,0,{t:'end',discard:[0,1]}));assert.equal(A.hand.length,5);
// 蛇王大招
s=mk('snake','mantis');[A,B]=s.players;A.skills=['s_fang','s_tail','s_skin','s_nest'];A.maxHp=6;A.hp=1;A.hand=['job'];ok(E.act(s,0,{t:'play',i:0}));assert(A.ult);assert.equal(A.hp,6);assert.equal(A.ultDraws,2);ok(E.act(s,0,{t:'skill',id:'sdraw'}));ok(E.act(s,0,{t:'skill',id:'sdraw'}));bad(E.act(s,0,{t:'skill',id:'sdraw'}));assert.equal(A.hand.length,2);A.hp=3;ok(E.act(s,0,{t:'end',discard:[]}));B.hand=[];ok(E.act(s,1,{t:'end',discard:[]}));assert.equal(B.hp,3);assert.equal(A.hp,3);assert.equal(A.hand.length,2+4);
// 破壞、邪惡儀式+1
s=mk();[A,B]=s.players;A.hand=['destroy','atk'];B.armor='a_ritual';ok(E.act(s,0,{t:'play',i:1}));assert.equal(s.stack[0].dmg,2);ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,2);ok(E.act(s,0,{t:'play',i:0,target:'armor'}));assert.equal(B.armor,null);
// 飛舞：抽到攻防回都成功
let win=0,n=0;for(let k=0;k<300;k++){s=E.newGame(k*31+7,{chars:['snake','mantis']});s.stack=[];s.turn=0;s.tf.used=0;[A,B]=s.players;B.skills=['m_dance'];A.hand=['atk'];const top=s.deck[s.deck.length-1],kk=E.CARDS[top].k;ok(E.act(s,0,{t:'play',i:0}));if(s.stack[0]&&s.stack[0].type==='nullify')continue;const hp=B.hp;ok(E.act(s,1,{t:'respond',kind:'dance'}));n++;assert.equal(B.hp===hp,['atk','def','heal'].includes(kk),top);}
console.log('all rule tests passed; dance cases',n);
// ---- 新裝備 ----
s=mk('snake','snake');[A,B]=s.players;A.weapon='w_sixth';ok(E.act(s,0,{t:'skill',id:'six'}));ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,3);bad(E.act(s,0,{t:'skill',id:'six'}));A.hand=['atk'];ok(E.act(s,0,{t:'play',i:0}));
s=mk('snake','snake');[A,B]=s.players;A.weapon='w_gold';bad(E.act(s,0,{t:'skill',id:'golda'}));A.hp=2;ok(E.act(s,0,{t:'skill',id:'golda'}));ok(E.act(s,1,{t:'respond',kind:'take'}));ok(E.act(s,0,{t:'end',discard:[]}));B.hand=['atk'];ok(E.act(s,1,{t:'play',i:0}));const hn=A.hand.length;ok(E.act(s,0,{t:'respond',kind:'take'}));assert.equal(A.hp,1);assert.equal(A.hand.length,hn+1);
s=mk('snake','snake');[A,B]=s.players;A.weapon='w_ruth';A.hand=['atk'];B.hand=['heal','duel'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(E.actor(s),1);assert.equal(s.stack[0].type,'toss');ok(E.act(s,1,{t:'toss',i:0}));assert.deepEqual(B.hand,['duel']);
s=mk('snake','snake');[A,B]=s.players;B.armor='a_thorn';A.hand=['atk'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,3);assert.equal(A.hp,3);
for(const [top,chk] of [['atk',()=>assert.equal(s.tf.bonus,1)],['heal',()=>assert.equal(A.hand.length,1)],['def',()=>assert.equal(A.weapon,null)],['duel',()=>assert.equal(A.weapon,'w_judge')]]){s=mk('snake','snake');[A,B]=s.players;A.weapon='w_judge';A.hand=['atk'];s.deck.push(top);ok(E.act(s,0,{t:'play',i:0}));chk();}
// 手牌上限＝血量
s=mk('snake','snake');[A,B]=s.players;A.hp=2;A.hand=['def','def','def'];bad(E.act(s,0,{t:'end',discard:[]}));ok(E.act(s,0,{t:'end',discard:[0]}));
s=mk('snake','snake');[A,B]=s.players;A.hp=2;A.skills=['s_tail'];A.hand=['def','def','def'];ok(E.act(s,0,{t:'end',discard:[]}));
// 無效：擋技能與裝備能力
s=mk('snake','snake');[A,B]=s.players;A.weapon='w_sixth';B.hand=['seal'];ok(E.act(s,0,{t:'skill',id:'six'}));assert.equal(E.actor(s),1);ok(E.act(s,1,{t:'nullify',use:true}));assert.equal(s.stack.length,0);bad(E.act(s,0,{t:'skill',id:'six'}));assert.equal(A.weapon,'w_sixth');
s=mk();[A,B]=s.players;A.hp=2;B.hand=['seal'];ok(E.act(s,0,{t:'skill',id:'heal'}));ok(E.act(s,1,{t:'nullify',use:true}));assert.equal(A.hp,2);
s=mk('snake','mantis');[A,B]=s.players;B.skills=['m_dance'];A.hand=['atk','seal'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'dance'}));assert.equal(E.actor(s),0);ok(E.act(s,0,{t:'nullify',use:true}));assert.equal(s.stack[0].type,'defend');bad(E.act(s,1,{t:'respond',kind:'dance'}));
// 決鬥輪流
s=mk('snake','snake');[A,B]=s.players;A.hand=['duel','atk'];B.hand=['atk','atk'];ok(E.act(s,0,{t:'play',i:0}));assert.equal(E.actor(s),1);ok(E.act(s,1,{t:'duel',i:0}));assert.equal(E.actor(s),0);ok(E.act(s,0,{t:'duel',i:0}));assert.equal(E.actor(s),1);ok(E.act(s,1,{t:'duel',i:0}));assert.equal(E.actor(s),0);ok(E.act(s,0,{t:'duel',i:null}));assert.equal(A.hp,3);assert.equal(B.hp,4);assert.equal(s.stack.length,0);
// 螳螂可吃無限攻擊；鐮刀斬不算次數
s=mk();[A,B]=s.players;A.weapon='w_staff';A.hand=['atk','atk','atk','atk'];for(let k=0;k<4;k++){ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));if(s.winner!=null)break;}assert.equal(s.winner,0);
s=mk();[A,B]=s.players;A.skills=['m_slash'];A.hand=['atk','atk','m_slashc','atk'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));bad(E.act(s,0,{t:'play',i:1}));ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,1);
// 邪惡儀式：雙方都不能回血；螳螂回血視為「回」
s=mk();[A,B]=s.players;A.armor='a_ritual';A.hp=2;B.hp=2;A.hand=['heal'];bad(E.act(s,0,{t:'play',i:0}));bad(E.act(s,0,{t:'skill',id:'heal'}));A.weapon='w_hero';A.hand=['atk'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,0);assert.equal(A.hp,2);
s=mk();[A,B]=s.players;A.weapon='w_dual';A.hp=1;ok(E.act(s,0,{t:'skill',id:'heal'}));assert.equal(A.hp,3);
s=mk();[A,B]=s.players;B.armor='a_samurai';A.hp=1;bad(E.act(s,0,{t:'skill',id:'heal'}));
// 判定之劍連招：每次攻擊都判定
s=mk('snake','snake');[A,B]=s.players;A.weapon='w_judge';A.hand=['atk','atk','atk'];s.deck.push('atk','atk','atk');for(let k=0;k<3;k++){ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));}assert.equal(B.hp,1);assert.equal(s.tf.bonus,3);
s=mk('snake','snake');[A,B]=s.players;A.weapon='w_sixth';A.armor='a_spike';B.weapon='w_judge';B.hand=['atk'];A.hand=['def'];s.turn=1;s.deck.push('heal','heal');const bh=0;ok(E.act(s,1,{t:'play',i:0}));assert.equal(B.hand.length,1);
// 蛇牙：要 2 張防
s=mk('snake','mantis');[A,B]=s.players;A.skills=['s_fang'];A.hand=['atk'];B.hand=['def','def'];ok(E.act(s,0,{t:'play',i:0}));bad(E.act(s,1,{t:'respond',kind:'block',cards:[0]}));ok(E.act(s,1,{t:'respond',kind:'block',cards:[0,1]}));assert.equal(B.hp,4);assert.equal(E.view(s,0).played.length,3);
// 鐮刀斬：要 1 張防＋任意 1 張牌才能擋
s=mk();[A,B]=s.players;A.skills=['m_slash'];A.hand=['atk','m_slashc'];B.hand=['def','def','w_spear'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'block',cards:[0]}));ok(E.act(s,0,{t:'play',i:0}));assert.equal(s.stack[0].extra,1);bad(E.act(s,1,{t:'respond',kind:'block',cards:[0]}));bad(E.act(s,1,{t:'respond',kind:'block',cards:[0],extra:0}));ok(E.act(s,1,{t:'respond',kind:'block',cards:[0],extra:1}));assert.equal(B.hp,4);assert.equal(B.hand.length,0);assert(s.discard.includes('w_spear'));assert.equal(s.stack.length,0);
// 回：任何時候都能用（對手回合、被攻擊時）
s=mk('snake','snake');[A,B]=s.players;A.hand=['atk'];B.hp=1;B.hand=['heal'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'play',i:0}));assert.equal(B.hp,2);assert.equal(s.stack[0].type,'defend');ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,1);
s=mk('snake','snake');[A,B]=s.players;B.hp=2;B.hand=['heal'];ok(E.act(s,1,{t:'play',i:0}));assert.equal(B.hp,3);
// 無限連擊：已經攻擊過之後再用也有效
s=mk('snake','snake');[A,B]=s.players;A.hand=['atk','unlimited','atk','atk'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));bad(E.act(s,0,{t:'play',i:1}));ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,1);
// ---- 第三批新卡 ----
s=mk('snake','snake');[A,B]=s.players;A.hand=['def','dragon','atk'];bad(E.act(s,0,{t:'play',i:1}));bad(E.act(s,0,{t:'play',i:1,extra:1}));ok(E.act(s,0,{t:'play',i:1,extra:0}));assert.equal(B.hp,3);assert.deepEqual(A.hand,['atk']);
s=mk('snake','snake');[A,B]=s.players;A.hand=['dragon','def','atk'];ok(E.act(s,0,{t:'play',i:0,extra:2}));assert.equal(B.hp,3);assert.deepEqual(A.hand,['def']);
s=mk('snake','snake');[A,B]=s.players;A.hand=['vortex'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,0,{t:'end',discard:[]}));B.hand=['atk'];bad(E.act(s,1,{t:'play',i:0}));ok(E.act(s,1,{t:'end',discard:[]}));ok(E.act(s,0,{t:'end',discard:E.view(s,0).players[0].endOver?[0]:[]}));B.hand=['atk'];ok(E.act(s,1,{t:'play',i:0}));
s=mk('snake','snake');[A,B]=s.players;A.hand=['atk'];B.hand=['iron'];ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,1,{t:'respond',kind:'block',cards:[0]}));assert.equal(B.hp,4);assert.equal(B.hand.length,1);
s=mk('snake','snake');[A,B]=s.players;A.hp=1;A.hand=['balance'];ok(E.act(s,0,{t:'play',i:0}));assert.equal(B.hp,1);
s=mk('snake','snake');[A,B]=s.players;A.hp=2;A.hand=['def','bigheal'];bad(E.act(s,0,{t:'play',i:0,asHeal:true}));ok(E.act(s,0,{t:'play',i:1}));ok(E.act(s,0,{t:'play',i:0,asHeal:true}));assert.equal(A.hp,3);
s=mk('snake','snake');[A,B]=s.players;A.hand=['holy'];s.deck.push('w_spear');ok(E.act(s,0,{t:'play',i:0}));assert.equal(A.hand.length,0);assert.equal(A.skills.length,1);assert.equal(B.skills.length,1);assert(s.discard.includes('w_spear'));
s=mk('snake','snake');[A,B]=s.players;A.hand=['holy'];s.deck.push('atk');ok(E.act(s,0,{t:'play',i:0}));assert.equal(A.skills.length,0);assert.deepEqual(A.hand,['atk']);
s=mk('snake','snake');[A,B]=s.players;A.hand=['bless'];ok(E.act(s,0,{t:'play',i:0}));assert.equal(A.skills.length,1);assert.equal(B.skills.length,1);
s=mk('snake','snake');[A,B]=s.players;A.hand=['equal','atk'];B.hand=['def','def','def','def','def'];A.weapon='w_spear';B.armor='a_spike';A.hp=4;B.hp=1;ok(E.act(s,0,{t:'play',i:0}));assert.equal(A.hand.length,3);assert.equal(B.hand.length,3);assert.equal(A.hp,2);assert.equal(B.hp,2);assert.equal(A.weapon,null);assert.equal(B.armor,null);
// 格擋是技能不是防：防無效、要 2 張防的攻擊也能化解；蛇王不能把它當攻
s=mk('snake','mantis');[A,B]=s.players;A.weapon='w_spear';A.skills=['s_fang'];A.hand=['atk'];B.hand=['parry','def'];ok(E.act(s,0,{t:'play',i:0}));assert(s.stack[0].unblock);ok(E.act(s,1,{t:'respond',kind:'parry',i:0}));assert.equal(B.hp,4);assert.equal(s.stack.length,0);
s=mk('snake','mantis');[A,B]=s.players;A.hand=['parry'];bad(E.act(s,0,{t:'play',i:0,asAtk:true}));bad(E.act(s,0,{t:'play',i:0}));
assert.equal(E.CARDS.parry.k,'tec');assert.equal(E.CARDS.counter.k,'tec');
// 大鐮連斬：手牌無上限；每次攻擊判定，翻到攻防回就多一次免費攻擊（會連鎖）
s=mk();[A,B]=s.players;A.skills=['m_combo'];A.hand=['atk','def','def','def','def','def','def','def'];s.deck.push('duel','heal','atk');ok(E.act(s,0,{t:'play',i:0}));assert.equal(s.tf.free,1);ok(E.act(s,1,{t:'respond',kind:'take'}));ok(E.act(s,0,{t:'skill',id:'free'}));assert.equal(s.tf.free,1);ok(E.act(s,1,{t:'respond',kind:'take'}));ok(E.act(s,0,{t:'skill',id:'free'}));assert.equal(s.tf.free,0);ok(E.act(s,1,{t:'respond',kind:'take'}));assert.equal(B.hp,1);assert.equal(s.tf.used,1);ok(E.act(s,0,{t:'end',discard:[]}));assert.equal(A.hand.length,7);
// 飛舞是免疫：防無效、要 2 張防也能躲；不觸發尖刺盾與巨人斧抽牌
s=mk('snake','mantis');[A,B]=s.players;A.weapon='w_axe';B.armor='a_spike';B.skills=['m_dance'];A.hand=['breakdef','atk'];s.deck.push('def');ok(E.act(s,0,{t:'play',i:0}));ok(E.act(s,0,{t:'play',i:0}));assert(s.stack[0].unblock);ok(E.act(s,1,{t:'respond',kind:'dance'}));assert.equal(B.hp,4);assert.equal(s.stack.length,0);assert.equal(A.hand.length,0);assert.equal(A.hp,4);
// 抽牌保底：連續 2 張同一種攻防回後，第 3 張還是同一種的機率明顯下降
{ let same=0,tot=0,other=0; const kk=(c)=>{const k=E.CARDS[c].k;return k==='atk'||k==='def'||k==='heal'?k:null};
  for(let g=0;g<4000;g++){ const s2=E.newGame(g*97+3); const h=s2.players[s2.first].hand; // 開局 5 張 + 第一回合抽的牌，依抽牌順序
    for(let i=2;i<h.length;i++){ const a=kk(h[i-2]),b=kk(h[i-1]),c=kk(h[i]); if(a&&a===b){tot++; if(c===a)same++; else if(c)other++;} } }
  const r=same/tot; console.log('連抽兩張同種後，第三張仍同種的比例',(r*100).toFixed(1)+'%','換成另外兩種',(other/tot*100).toFixed(1)+'%','樣本',tot); assert(r<0.12); }
console.log('new equipment tests passed');
