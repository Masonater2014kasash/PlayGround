(() => {
  const canvas = document.getElementById('arena');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const ui = {
    menu: $('menuScreen'), pause: $('pauseScreen'), result: $('resultScreen'), hud: $('hud'),
    tip: $('gameTip'), mobile: $('mobileControls'), callout: $('callout'),
    playerHealth: $('playerHealth'), cpuHealth: $('cpuHealth'), playerStamina: $('playerStamina'), cpuStamina: $('cpuStamina'),
    playerHealthText: $('playerHealthText'), cpuHealthText: $('cpuHealthText'), playerStaminaText: $('playerStaminaText'), cpuStaminaText: $('cpuStaminaText'), clock: $('clock')
  };
  let W = 0, H = 0, dpr = 1, last = 0, state = 'menu', elapsed = 0, fightTime = 180, calloutTime = 0;
  let keys = {}, soundOn = true, audio = null, cpuThink = 1.2, shake = 0, particles = [];
  const player = createFighter('player');
  const cpu = createFighter('cpu');
  function createFighter(side) { return {side, x: side === 'player' ? -.22 : .22, health: 100, stamina: 100, facing: side === 'player' ? 1 : -1, attack: null, attackT: 0, hitFlash: 0, stun: 0, guard: false, move: 0, bob: Math.random()*4, landed: 0}; }
  function resize() { dpr = Math.min(window.devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); }
  window.addEventListener('resize', resize); resize();

  function roundRect(c,x,y,w,h,r,fill,stroke) { c.beginPath(); c.roundRect(x,y,w,h,r); if(fill){c.fillStyle=fill;c.fill()} if(stroke){c.strokeStyle=stroke;c.stroke()} }
  function drawArena(t) {
    const sky = ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#111a25'); sky.addColorStop(.49,'#27313a'); sky.addColorStop(1,'#151b21'); ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    // Arena crowd and event lights
    const horizon = H*.39;
    ctx.save(); ctx.globalAlpha=.65;
    for(let row=0;row<5;row++){
      const y=horizon+row*H*.025, count=Math.ceil(W/11);
      for(let i=0;i<count;i++){
        const x=i*11 + ((row%2)*5); const seed=(i*17+row*53)%100;
        ctx.fillStyle=seed<30?'#e6a55e':seed<57?'#4f7891':seed<72?'#a94c48':seed<83?'#b9b8ae':'#17212b';
        ctx.beginPath();ctx.ellipse(x,y+Math.sin(t*2+i)*.5,2.8,3.5,0,0,Math.PI*2);ctx.fill();
        ctx.fillRect(x-3,y+3,6,4);
      }
    }
    ctx.restore();
    // Overhead lamps
    const lamps=[W*.12,W*.29,W*.71,W*.88];
    lamps.forEach((x,i)=>{ctx.save();ctx.globalAlpha=.72;ctx.fillStyle='#fff1ce';ctx.shadowColor='#fff4ce';ctx.shadowBlur=23;ctx.beginPath();ctx.ellipse(x, H*.13+(i%2)*8, 24,3.5,0,0,Math.PI*2);ctx.fill();ctx.restore();
      const beam=ctx.createLinearGradient(x, H*.14,x+(i<2?70:-70),H*.62);beam.addColorStop(0,'rgba(255,235,191,.12)');beam.addColorStop(1,'rgba(255,235,191,0)');ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x-12,H*.14);ctx.lineTo(x+12,H*.14);ctx.lineTo(x+(i<2?110:-110),H*.64);ctx.lineTo(x+(i<2?-90:90),H*.64);ctx.fill();});
    // Dark venue wall strip and sponsors
    ctx.fillStyle='#090e14';ctx.fillRect(0,horizon+H*.13,W,H*.19);
    ctx.fillStyle='#1d2932';ctx.fillRect(0,horizon+H*.13,W,3);
    ctx.fillStyle='#28343c';ctx.fillRect(0,horizon+H*.28,W,3);
    for(let i=0;i<Math.ceil(W/200);i++){ctx.fillStyle=i%2?'#23313a':'#292b2c';ctx.fillRect(i*200+12,horizon+H*.17,110,28);ctx.fillStyle='#a9a49a';ctx.font='bold 8px Arial';ctx.textAlign='center';ctx.fillText(i%2?'FIGHT NIGHT':'OCTAGON',i*200+67,horizon+H*.205)}
    drawCage(t);
    drawMat();
  }
  function drawCage(t) {
    const horizon=H*.4, left=W*.08, right=W*.92, bottom=H*.91;
    ctx.save();
    // Cage side panels
    ctx.fillStyle='rgba(10,17,23,.18)';ctx.beginPath();ctx.moveTo(left,horizon);ctx.lineTo(right,horizon);ctx.lineTo(W*.99,bottom);ctx.lineTo(W*.01,bottom);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(197,210,212,.34)';ctx.lineWidth=1;
    for(let i=0;i<=34;i++){const x=left+(right-left)*i/34;ctx.beginPath();ctx.moveTo(x,horizon);ctx.lineTo(W/2+(x-W/2)*1.08,bottom);ctx.stroke()}
    for(let j=1;j<10;j++){const p=j/10, y=horizon+(bottom-horizon)*p;ctx.beginPath();ctx.moveTo(left-(W*.01*p),y);ctx.lineTo(right+(W*.01*p),y);ctx.stroke()}
    // padded rails
    for(let r=0;r<3;r++){const y=horizon+H*(.08+r*.046);ctx.strokeStyle=r===1?'rgba(205,54,55,.68)':'rgba(220,223,220,.47)';ctx.lineWidth=r===1?3:2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
    ctx.restore();
  }
  function drawMat() {
    const cx=W/2, y=H*.69, rx=W*.37, ry=H*.19;
    const g=ctx.createRadialGradient(cx,y,10,cx,y,rx);g.addColorStop(0,'#b9b7aa');g.addColorStop(.68,'#8f948d');g.addColorStop(1,'#515b5b');
    ctx.save();ctx.fillStyle='#090c10';ctx.beginPath();ctx.ellipse(cx,y+9,rx+13,ry+12,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(cx,y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e0ded3';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='rgba(24,34,38,.72)';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(cx,y,rx*.88,ry*.82,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='rgba(245,241,226,.6)';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(cx,y,rx*.55,ry*.52,0,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='rgba(35,47,48,.55)';ctx.font=`900 ${Math.max(11,W*.014)}px Arial`;ctx.textAlign='center';ctx.fillText('OCTAGON',cx,y-ry*.58);
    ctx.fillStyle='rgba(37,51,52,.45)';ctx.font=`bold ${Math.max(7,W*.009)}px Arial`;ctx.fillText('FIGHT NIGHT  •  LAS VEGAS',cx,y+ry*.7);
    ctx.restore();
  }

  function limb(x1,y1,x2,y2,width,color,highlight) {
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(8,9,10,.44)';ctx.lineWidth=width+3;ctx.beginPath();ctx.moveTo(x1+1,y1+2);ctx.lineTo(x2+1,y2+2);ctx.stroke();
    const grad=ctx.createLinearGradient(x1-width/2,y1,x1+width/2,y1);grad.addColorStop(0,'#8e5942');grad.addColorStop(.35,color);grad.addColorStop(.72,highlight);grad.addColorStop(1,'#714634');
    ctx.strokeStyle=grad;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function drawFighter(f,t) {
    const scale=Math.min(W/920,H/600), floor=H*.72, x=W*(.5+f.x), h=H*.345, s=scale*(H/720+.68); 
    const isP=f.side==='player', skin=isP?'#bb8465':'#9c6349', skinLight=isP?'#dfa786':'#c17e5a';
    const moving=Math.abs(f.move)>.1 && !f.attack, attack=f.attack && f.attackT<.7;
    const phase=t*5+f.bob, bounce=Math.sin(phase)*(moving?2.8:1.1);
    const headY=floor-h*.86+bounce, shoulderY=floor-h*.61+bounce, hipY=floor-h*.36+bounce;
    const torsoW=h*.32, shoulderW=h*.38;
    const facing=f.facing;
    const punchPower=attack?Math.sin(Math.min(1,f.attackT/.68)*Math.PI):0;
    let frontX=x+facing*torsoW*.38, rearX=x-facing*torsoW*.35;
    let frontHandX=x+facing*torsoW*.52, frontHandY=shoulderY-h*.17;
    let rearHandX=x-facing*torsoW*.38, rearHandY=shoulderY-h*.16;
    if(f.guard){frontHandX=x+facing*torsoW*.39;frontHandY=headY+h*.12;rearHandX=x-facing*torsoW*.08;rearHandY=headY+h*.04}
    if(attack){
      const a=f.attack;
      if(a==='jab'){frontHandX=x+facing*(torsoW*.5+h*.45*punchPower);frontHandY=shoulderY-h*.12-punchPower*h*.02;}
      if(a==='rightHook'||a==='leftHook'){const isRear=(a==='rightHook');const base=isRear?rearX:frontX;const reach=(isRear?1:.8);const handX=x+facing*(torsoW*.4+Math.sin(Math.min(1,f.attackT/.68)*Math.PI)*h*.31*reach);const handY=shoulderY-h*.01-Math.sin(Math.min(1,f.attackT/.68)*Math.PI)*h*.11; if(isRear){rearHandX=handX;rearHandY=handY}else{frontHandX=handX;frontHandY=handY} }
      if(a==='uppercut'){rearHandX=x+facing*(torsoW*.12+punchPower*h*.1);rearHandY=headY+h*.02-punchPower*h*.2;}
    }
    ctx.save();
    // grounded shadow
    ctx.globalAlpha=.27;ctx.fillStyle='#060809';ctx.beginPath();ctx.ellipse(x,floor+5,h*.32,h*.055,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    // Legs, stance staggered
    const legY=hipY+h*.22, footY=floor;
    limb(x-torsoW*.25,legY,x-torsoW*.54,footY-h*.07,h*.105,isP?'#273a4b':'#433234','#64717a');
    limb(x+torsoW*.24,legY,x+torsoW*.52,footY-h*.07,h*.11,isP?'#314556':'#513a37','#75828a');
    // shorts
    ctx.fillStyle=isP?'#21374a':'#702d32';ctx.strokeStyle=isP?'#54728a':'#a34d4d';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x-torsoW*.48,hipY-h*.12);ctx.lineTo(x+torsoW*.48,hipY-h*.12);ctx.lineTo(x+torsoW*.48,hipY+h*.12);ctx.lineTo(x+torsoW*.13,hipY+h*.12);ctx.lineTo(x,hipY+h*.01);ctx.lineTo(x-torsoW*.16,hipY+h*.12);ctx.lineTo(x-torsoW*.48,hipY+h*.12);ctx.closePath();ctx.fill();ctx.stroke();
    // torso gradient and muscle contours
    const body=ctx.createLinearGradient(x-torsoW,shoulderY,x+torsoW,hipY);body.addColorStop(0,'#784c3b');body.addColorStop(.26,skinLight);body.addColorStop(.62,skin);body.addColorStop(1,'#714635');
    ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(x-shoulderW*.48,shoulderY);ctx.quadraticCurveTo(x,shoulderY-h*.12,x+shoulderW*.48,shoulderY);ctx.lineTo(x+torsoW*.42,hipY);ctx.quadraticCurveTo(x,hipY+h*.06,x-torsoW*.42,hipY);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(73,43,32,.3)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,shoulderY+h*.07);ctx.lineTo(x,hipY-h*.025);ctx.moveTo(x-torsoW*.23,shoulderY+h*.16);ctx.quadraticCurveTo(x-torsoW*.1,shoulderY+h*.28,x-torsoW*.21,shoulderY+h*.4);ctx.moveTo(x+torsoW*.22,shoulderY+h*.16);ctx.quadraticCurveTo(x+torsoW*.11,shoulderY+h*.28,x+torsoW*.2,shoulderY+h*.4);ctx.stroke();
    // arm back then lead: punch arm follows fist
    const rearShoulderX=x-facing*shoulderW*.36, frontShoulderX=x+facing*shoulderW*.36;
    const rearElbowX=(rearHandX+rearShoulderX)*.52-facing*h*.05, rearElbowY=(rearHandY+shoulderY)*.53+h*.035;
    const frontElbowX=(frontHandX+frontShoulderX)*.5+facing*h*.035, frontElbowY=(frontHandY+shoulderY)*.52+h*.04;
    limb(rearShoulderX,shoulderY+2,rearElbowX,rearElbowY,h*.105,skin,skinLight);limb(rearElbowX,rearElbowY,rearHandX,rearHandY,h*.087,skin,skinLight);
    limb(frontShoulderX,shoulderY+2,frontElbowX,frontElbowY,h*.115,skinLight,skin);limb(frontElbowX,frontElbowY,frontHandX,frontHandY,h*.09,skin,skinLight);
    // fight gloves
    const gloveColor=isP?'#2589c3':'#c8463f';
    [ [rearHandX,rearHandY],[frontHandX,frontHandY] ].forEach(([gx,gy])=>{
      ctx.fillStyle=gloveColor;ctx.strokeStyle='rgba(16,20,23,.8)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(gx,gy,h*.075,h*.059,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(gx-h*.035,gy+h*.03,h*.07,h*.012);
    });
    // neck and head
    ctx.fillStyle=skin;ctx.fillRect(x-h*.055,shoulderY-h*.04,h*.11,h*.15);
    const headG=ctx.createRadialGradient(x-facing*h*.018,headY-h*.04,1,x,headY,h*.12);headG.addColorStop(0,skinLight);headG.addColorStop(1,'#81513d');ctx.fillStyle=headG;
    ctx.beginPath();ctx.ellipse(x,headY,h*.115,h*.145,0,0,Math.PI*2);ctx.fill();
    // hair, brows, ear, face profile
    ctx.fillStyle=isP?'#252627':'#201b19';ctx.beginPath();ctx.ellipse(x,headY-h*.096,h*.118,h*.057,-.08,Math.PI,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e5b595';ctx.beginPath();ctx.ellipse(x+facing*h*.101,headY+h*.002,h*.021,h*.032,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#211d1b';ctx.beginPath();ctx.ellipse(x+facing*h*.058,headY-h*.014,h*.015,h*.009,0,0,Math.PI*2);ctx.fill();ctx.fillRect(x+facing*h*.041,headY-h*.036,h*.035,h*.01);
    ctx.fillStyle='#42312a';ctx.fillRect(x+facing*h*.039,headY+h*.051,h*.042,h*.009);
    // tape / logos
    ctx.fillStyle=isP?'#d9ebec':'#f2d2bb';ctx.fillRect(x-torsoW*.08,hipY+h*.04,torsoW*.16,h*.019);
    if(f.hitFlash>0){ctx.globalAlpha=f.hitFlash;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x,headY,h*.13,h*.16,0,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }

  function render(t) {
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)}
    drawArena(t);
    // Draw fighters in distance order; floor position varies subtly with position
    const menuPositions=state==='menu'?[.06,.33]:null;
    const fighters=[player,cpu];
    if(menuPositions){fighters[0].x=menuPositions[0];fighters[1].x=menuPositions[1]}
    fighters.sort((a,b)=>a.x-b.x).forEach(f=>drawFighter(f,t));
    if(menuPositions){player.x=-.22;cpu.x=.22}
    particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*p.life,0,Math.PI*2);ctx.fill()});
    ctx.restore();
  }
  function say(text,duration=1.3){ui.callout.textContent=text;calloutTime=duration}
  function sound(type){if(!soundOn)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.connect(gain);gain.connect(audio.destination);const now=audio.currentTime;osc.type=type==='hit'?'triangle':'sine';osc.frequency.setValueAtTime(type==='hit'?120:type==='punch'?180:400,now);osc.frequency.exponentialRampToValueAtTime(type==='hit'?55:type==='punch'?90:650,now+.11);gain.gain.setValueAtTime(type==='hit'?.09:.035,now);gain.gain.exponentialRampToValueAtTime(.001,now+.13);osc.start();osc.stop(now+.14)}catch(e){}}
  function startFight(){state='fight';elapsed=0;fightTime=180;player.x=-.22;cpu.x=.22;[player,cpu].forEach(f=>{f.health=100;f.stamina=100;f.attack=null;f.attackT=0;f.stun=0;f.guard=false;f.hitFlash=0});ui.menu.hidden=true;ui.pause.hidden=true;ui.result.hidden=true;ui.hud.hidden=false;ui.tip.hidden=false;ui.mobile.hidden=false;updateHud();say('FIGHT!',1.7);last=performance.now()}
  function doAttack(f,type){if(state!=='fight'||f.stun>0||f.attack||f.stamina<attackInfo[type].cost)return;const def=attackInfo[type];f.attack=type;f.attackT=0;f.stamina-=def.cost;f.guard=false;sound('punch');}
  const attackInfo={jab:{cost:7,damage:7,speed:.42,range:.45,label:'JAB'},leftHook:{cost:16,damage:13,speed:.66,range:.43,label:'LEFT HOOK'},rightHook:{cost:19,damage:16,speed:.78,range:.5,label:'RIGHT HOOK'},uppercut:{cost:23,damage:20,speed:.86,range:.35,label:'UPPERCUT'}};
  function strike(f,target){const info=attackInfo[f.attack];if(!info||f.landed)return;const dist=Math.abs(target.x-f.x);if(dist>info.range+Math.abs(f.x)*.04)return;f.landed=1;
    if(target.guard){target.stamina=Math.max(0,target.stamina-7);target.stun=Math.max(target.stun,.1);say('BLOCKED',.55);sound('block');return}
    const power=info.damage*(.58+f.stamina/240);target.health=Math.max(0,target.health-power);target.stun=.23+power*.012;target.hitFlash=.35;shake=Math.min(9,2+power*.28);sound('hit');
    const px=W*(.5+target.x),py=H*.72-H*.345*.86;for(let i=0;i<9;i++)particles.push({x:px+(Math.random()-.5)*20,y:py+(Math.random()-.5)*15,vx:(Math.random()-.5)*100,vy:-Math.random()*90,size:1+Math.random()*3,life:.75,color:i%2?'#f2d494':'#fb5d50'});
    if(target.health<=0){finish(f===player?'win':'loss');return}if(power>14)say(f.attack==='uppercut'?'CLEAN UPPERCUT!':'BIG SHOT!',.75);
  }
  function finish(result){state='result';ui.result.hidden=false;ui.pause.hidden=true;ui.mobile.hidden=true;ui.tip.hidden=true;ui.resultTitle.innerHTML=result==='win'?'YOUR HAND<br><em>IS RAISED.</em>':'NIGHT NIGHT.<br><em>GAME OVER.</em>';ui.resultText.textContent=result==='win'?'A sharp performance. The judges have made their decision.':'Vega found the opening. Take a breath and come back stronger.';ui.resultEyebrow.innerHTML='<span></span> '+(result==='win'?'WINNER · BLUE CORNER':'WINNER · RED CORNER');say(result==='win'?'VICTORY':'DEFEAT',2)}
  function updateHud(){ui.playerHealth.style.width=player.health+'%';ui.cpuHealth.style.width=cpu.health+'%';ui.playerStamina.style.width=player.stamina+'%';ui.cpuStamina.style.width=cpu.stamina+'%';ui.playerHealthText.textContent=Math.ceil(player.health);ui.cpuHealthText.textContent=Math.ceil(cpu.health);ui.playerStaminaText.textContent=Math.ceil(player.stamina);ui.cpuStaminaText.textContent=Math.ceil(cpu.stamina);const sec=Math.max(0,Math.ceil(fightTime));ui.clock.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
  function togglePause(){if(state==='fight'){state='paused';ui.pause.hidden=false;ui.mobile.hidden=true}else if(state==='paused'){state='fight';ui.pause.hidden=true;ui.mobile.hidden=false;last=performance.now()}}
  function inputAction(action,down=true){if(state!=='fight')return;if(action==='block'){player.guard=down;return}if(!down)return;if(action==='left')keys.ArrowLeft=true;if(action==='right')keys.ArrowRight=true;if(attackInfo[action])doAttack(player,action)}
  const keyMap={j:'jab',k:'leftHook',l:'rightHook',i:'uppercut'};
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='escape'||k==='p'){togglePause();return}keys[e.key]=true;if(k===' '){player.guard=true;return}if(keyMap[k])doAttack(player,keyMap[k]);});
  window.addEventListener('keyup',e=>{keys[e.key]=false;if(e.key===' ')player.guard=false});
  document.querySelectorAll('[data-action]').forEach(btn=>{const act=btn.dataset.action;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);inputAction(act,true)});['pointerup','pointercancel','lostpointercapture'].forEach(name=>btn.addEventListener(name,e=>{e.preventDefault();if(act==='block')inputAction(act,false);if(act==='left')keys.ArrowLeft=false;if(act==='right')keys.ArrowRight=false}))});
  $('startBtn').addEventListener('click',startFight);$('rematchBtn').addEventListener('click',startFight);$('pauseBtn').addEventListener('click',togglePause);$('resumeBtn').addEventListener('click',togglePause);
  function backToMenu(){state='menu';ui.menu.hidden=false;ui.pause.hidden=true;ui.result.hidden=true;ui.hud.hidden=true;ui.tip.hidden=true;ui.mobile.hidden=true;player.health=cpu.health=100}
  $('menuBtn').addEventListener('click',backToMenu);$('resultMenuBtn').addEventListener('click',backToMenu);$('soundBtn').addEventListener('click',()=>{soundOn=!soundOn;$('soundBtn').innerHTML=(soundOn?'♫':'♪')+' <span>SOUND '+(soundOn?'ON':'OFF')+'</span>'});
  function update(dt,t){if(calloutTime>0){calloutTime-=dt;if(calloutTime<=0)ui.callout.textContent=''}shake=Math.max(0,shake-dt*22);particles=particles.filter(p=>p.life>0);particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=180*dt;p.life-=dt*1.3});
    if(state!=='fight')return;elapsed+=dt;fightTime-=dt;
    const moving=(keys.ArrowLeft||keys.a? -1:0)+(keys.ArrowRight||keys.d?1:0);player.move=moving;player.facing=1;cpu.facing=-1;player.guard=player.guard||!!keys[' '];
    if(player.stun>0)player.stun-=dt;
    if(player.attack){player.attackT+=dt/attackInfo[player.attack].speed;if(player.attackT>=.34&&player.attackT<.55)strike(player,cpu);if(player.attackT>=1){player.attack=null;player.attackT=0;player.landed=0}}
    if(!player.attack&&player.stun<=0){player.x+=moving*dt*.42;player.x=Math.max(-.43,Math.min(.15,player.x))}if(!keys[' '])player.guard=false;
    if(cpu.stun>0)cpu.stun-=dt;
    if(cpu.attack){cpu.attackT+=dt/attackInfo[cpu.attack].speed;if(cpu.attackT>=.34&&cpu.attackT<.55)strike(cpu,player);if(cpu.attackT>=1){cpu.attack=null;cpu.attackT=0;cpu.landed=0}}
    const distance=cpu.x-player.x;cpuThink-=dt;
    if(!cpu.attack&&cpu.stun<=0){cpu.guard=false;if(distance>.42)cpu.x-=dt*.14;else if(distance<.24)cpu.x+=dt*.12;
      if(cpuThink<=0){cpuThink=.65+Math.random()*1.05;if(distance<.52){const choice=Math.random();if(choice<.29){cpu.guard=true;setTimeout(()=>{if(state==='fight')cpu.guard=false},500)}else doAttack(cpu,choice<.57?'jab':choice<.77?'leftHook':choice<.93?'rightHook':'uppercut')}}}
    player.stamina=Math.min(100,player.stamina+dt*(player.guard?4:8));cpu.stamina=Math.min(100,cpu.stamina+dt*7);
    player.hitFlash=Math.max(0,player.hitFlash-dt*2);cpu.hitFlash=Math.max(0,cpu.hitFlash-dt*2);
    if(fightTime<=0){finish(player.health>=cpu.health?'win':'loss');return}updateHud();
  }
  function loop(now){const dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt,now/1000);render(now/1000);requestAnimationFrame(loop)}
  last=performance.now();requestAnimationFrame(loop);
})();
