(() => {
  'use strict';
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const state = {
    phase:'arrival', ride:0, player:{x:510,y:475}, time:10.25, energy:5, cat:12, pressure:18,
    budget:1250, rep:{'Pradhan Ji':38,'Manju Devi':45,'Vikas':52,'Prahlad':48,'Rinki':20,'Villagers':35},
    flags:{metVikas:false,metManju:false,metPrahlad:false,office:false,pump:false,studied:false,rested:false},
    quests:{paper:false,pump:false}, active:'', location:'Outside Panchayat office', dayEnd:false, sound:true, inventory:['Suitcase','Bedding roll','Backpack','Bucket','Tiffin box','CAT books'],
  };
  const spots = [
    {id:'office',x:525,y:288,r:91,label:'Panchayat office',kind:'building'},
    {id:'desk',x:483,y:330,r:39,label:'Office desk & registers',kind:'prop'},
    {id:'vikas',x:603,y:384,r:30,label:'Vikas',kind:'npc'},
    {id:'manju',x:665,y:298,r:31,label:'Manju Devi',kind:'npc'},
    {id:'prahlad',x:733,y:410,r:31,label:'Prahlad Pandey',kind:'npc'},
    {id:'bike',x:363,y:535,r:45,label:'Abhishek’s bike & luggage',kind:'prop'},
    {id:'pump',x:808,y:480,r:35,label:'Hand pump',kind:'prop'},
    {id:'chai',x:954,y:363,r:54,label:'Chai stall',kind:'building'},
    {id:'tanki',x:1002,y:220,r:42,label:'Water tanki & valve',kind:'prop'},
    {id:'school',x:219,y:270,r:51,label:'Phulera school',kind:'building'},
    {id:'hospital',x:188,y:455,r:50,label:'PHC / hospital',kind:'building'},
    {id:'temple',x:1049,y:475,r:39,label:'Temple',kind:'building'},
    {id:'tree',x:935,y:559,r:50,label:'Bhootha Ped & transformer',kind:'prop'},
    {id:'board',x:434,y:416,r:25,label:'Village task board',kind:'prop'},
  ];
  const episodes = [
    ['01','Gram Panchayat Phulera','Arrival, first introductions, a paperwork pile and one hand pump that has opinions.'],
    ['02','Bhootha Ped','A power cut disrupts CAT prep. Trace a transformer fault while the haunted tree gets most of the credit.'],
    ['03','Chakke Wali Kursi','Procure and place an office chair. The seating plan turns out to be the seating problem.'],
    ['04','Hamara Neta Kaisa Ho?','Allocate scheme support under lobbying from residents and a politely insistent official.'],
    ['05','Computer Nahi Monitor','Find a monitor for a perfectly functional computer and contain the rumour that follows.'],
    ['06','Bahot Hua Samman','An ego flare-up asks what respect looks like when nobody is impressed by a designation.'],
    ['07','Ladka Tez Hai Lekin..','CAT draws near as family expectations and Rinki’s clear-eyed questions interrupt revision.'],
    ['08','Season Finale','After the exam, a quiet show of village support helps Abhishek choose what comes next.'],
  ];
  let raf = 0, last = 0, toastTimer = 0, modalReturn = null, steerY = 0;

  function roundRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  function poly(points,fill,stroke){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
  function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
  function line(x1,y1,x2,y2,color,width=2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke()}
  function text(str,x,y,size,color='#384337',font='600 12px DM Sans',align='center'){ctx.font=font.replace('12px',size+'px');ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(str,x,y)}
  function shadow(x,y,rx,ry){ellipse(x,y,rx,ry,'#26382720')}
  function drawTree(x,y,s=1){shadow(x,y+24*s,22*s,6*s);line(x,y+5*s,x,y+34*s,'#725637',9*s);ellipse(x-12*s,y-9*s,20*s,20*s,'#668363');ellipse(x+9*s,y-15*s,22*s,23*s,'#77936b');ellipse(x+2*s,y-29*s,19*s,19*s,'#8ba278');ellipse(x-9*s,y-13*s,7*s,5*s,'#a4b487')}
  function drawNPC(x,y,name,color,initial,pose=0){shadow(x,y+13,13,5);ellipse(x,y-16,9,10,'#9b6345');roundRect(x-9,y-7,18,24,5,color);line(x-4,y+12,x-7,y+24,'#514c3c',3);line(x+4,y+12,x+7,y+24,'#514c3c',3);if(pose)line(x+8,y-1,x+15,y-9,'#9b6345',3);ellipse(x,y-17,8,7,'#e0bd88');text(initial,x,y-14,6,'#59422e','700 6px DM Sans');ctx.fillStyle='#fff7e7';ctx.font='9px DM Sans';ctx.textAlign='center';ctx.fillText(name,x,y+37)}
  function drawBuilding(x,y,w,h,body,roof,name,opts={}){
    shadow(x,y+h/2+17,w*.58,8);poly([[x-w/2,y],[x,y-25],[x+w/2,y],[x+w/2,y+h],[x-w/2,y+h]],body,'#806d50');poly([[x-w/2-7,y],[x,y-31],[x+w/2+7,y]],roof,'#735d41');
    for(let i=0;i<(opts.windows||2);i++){let wx=x-w*.29+i*w*.58;roundRect(wx-9,y+20,18,18,2,'#b4c5b0','#829174');line(wx,y+20,wx,y+38,'#829174',1)}
    roundRect(x-14,y+h-36,28,36,2,'#76563c','#5c4633');line(x-4,y+h-2,x+10,y+h-2,'#b99558',2);text(name,x,y+h+16,10,'#495341','700 10px DM Sans');
  }
  function drawBike(x,y,scale=1){shadow(x,y+20*scale,48*scale,9*scale);ctx.strokeStyle='#313c35';ctx.lineWidth=4*scale;ctx.beginPath();ctx.arc(x-25*scale,y+7*scale,13*scale,0,Math.PI*2);ctx.arc(x+26*scale,y+7*scale,13*scale,0,Math.PI*2);ctx.stroke();line(x-25*scale,y+7*scale,x-5*scale,y-4*scale,'#738e69',4*scale);line(x-5*scale,y-4*scale,x+8*scale,y+7*scale,'#738e69',4*scale);line(x+8*scale,y+7*scale,x-25*scale,y+7*scale,'#738e69',4*scale);line(x-5*scale,y-4*scale,x+26*scale,y+7*scale,'#738e69',4*scale);roundRect(x-2*scale,y-15*scale,28*scale,13*scale,4*scale,'#a85536');roundRect(x-33*scale,y-22*scale,22*scale,19*scale,3*scale,'#ad8457');line(x+20*scale,y-13*scale,x+28*scale,y-20*scale,'#4e594d',3*scale);ellipse(x+31*scale,y-19*scale,4*scale,3*scale,'#e3c66e')}
  function drawPump(x,y){shadow(x,y+25,23,6);roundRect(x-4,y-22,8,48,2,'#758477');roundRect(x-9,y+17,18,9,2,'#6b7568');line(x,y-20,x+17,y-30,'#68796e',4);line(x+14,y-31,x+29,y-25,'#68796e',4);line(x,y-17,x-8,y-31,'#8a9b8a',3);line(x-8,y-31,x+10,y-34,'#8a9b8a',3);line(x,y+25,x,y+33,'#5d6e5f',4);ellipse(x+1,y+32,9,3,'#9cc1ba')}
  function drawTanki(x,y){shadow(x,y+56,31,7);roundRect(x-24,y-49,48,81,10,'#8da0a0','#647c78');ellipse(x,y-49,24,7,'#acb8ad');ellipse(x,y+31,24,7,'#667d76');line(x-15,y-10,x-38,y-10,'#708b84',4);line(x-38,y-10,x-38,y+9,'#708b84',4);line(x-38,y+9,x-26,y+9,'#708b84',4);text('WATER',x,y-3,7,'#edf0da','700 7px DM Mono')}
  function drawWorld(){
    ctx.clearRect(0,0,1200,700);
    const sky=ctx.createLinearGradient(0,0,0,700);sky.addColorStop(0,'#c7d8c6');sky.addColorStop(.58,'#d7dfc8');sky.addColorStop(1,'#c3d0ad');ctx.fillStyle=sky;ctx.fillRect(0,0,1200,700);
    // distant field bands and scrub
    poly([[0,205],[160,167],[355,209],[523,167],[730,204],[915,161],[1200,203],[1200,700],[0,700]],'#c0d0a8');
    for(let i=0;i<13;i++){let x=i*102-20;line(x,204+(i%3)*7,x+21,194+(i%3)*7,'#a5bc8d',3);line(x+11,205,x+22,199,'#a5bc8d',2)}
    // village road
    poly([[0,474],[246,425],[505,414],[766,450],[1200,423],[1200,565],[827,578],[551,535],[264,554],[0,594]],'#c9b993');
    poly([[0,486],[260,441],[516,433],[770,466],[1200,439],[1200,455],[769,484],[512,452],[263,460],[0,509]],'#e5d7b7');
    line(0,559,271,527,'#ae9b77',2);line(809,555,1200,528,'#ae9b77',2);
    // little field strips
    for(let i=0;i<6;i++){line(26+i*7,260,41+i*7,386,'#adc092',1);line(20+i*7,260,34+i*7,386,'#adc092',1)}
    drawBuilding(219,232,115,68,'#d9c9a7','#a97652','SCHOOL');roundRect(201,298,35,3,1,'#9a714c');
    drawBuilding(188,418,99,60,'#e2d6be','#9c7760','PHC',{windows:1});
    drawBuilding(528,252,174,99,'#d6c6a5','#916748','PANCHAYAT');roundRect(508,291,39,29,2,'#83947d','#596d57');text('OFFICE',528,309,7,'#edf0d9','700 7px DM Mono');
    drawBuilding(952,338,89,48,'#d8bf91','#ae7650','CHAI');roundRect(916,378,72,5,2,'#916648');ellipse(920,370,9,8,'#d08d50');ellipse(982,374,6,5,'#e8dfc7');
    // office detail props
    roundRect(454,339,52,5,2,'#725743');roundRect(460,322,13,16,2,'#ba9b69');roundRect(479,317,15,21,2,'#748970');line(456,346,451,359,'#6a5945',3);line(501,346,504,359,'#6a5945',3);
    roundRect(648,343,34,11,3,'#768c64');line(654,354,652,367,'#6d624e',3);line(677,354,679,367,'#6d624e',3);
    // notice / props
    roundRect(417,383,27,40,2,'#86684a');roundRect(421,387,19,30,1,'#efe5c8');line(424,394,437,394,'#9d8760',1);line(424,400,437,400,'#9d8760',1);line(424,406,434,406,'#9d8760',1);text('NOTICE',430,432,7,'#53614c','700 7px DM Mono');
    drawTanki(1000,208);drawPump(808,472);
    // tea kettle + glasses
    ellipse(935,364,11,6,'#665547');roundRect(926,355,18,12,4,'#a34f36');line(944,360,950,356,'#a34f36',2);roundRect(963,367,8,8,2,'#d8d1b8');roundRect(977,367,8,8,2,'#d8d1b8');
    // temple and electricity
    poly([[1035,451],[1050,429],[1065,451],[1065,480],[1035,480]],'#d6c49c','#8d7552');poly([[1031,451],[1050,421],[1069,451]],'#b06e4c');line(1050,420,1050,408,'#866643',2);text('TEMPLE',1050,494,8,'#59644c','700 8px DM Sans');
    line(914,462,914,530,'#614f3f',5);line(880,481,951,481,'#614f3f',4);line(891,481,884,492,'#5f5545',2);line(938,481,945,493,'#5f5545',2);roundRect(902,476,24,13,3,'#69776c');text('TRANSFORMER',915,550,6,'#606d56','700 6px DM Mono');drawTree(955,565,1.15);
    // house hints
    drawBuilding(1070,267,92,55,'#decbaa','#a77250','DUBEY HOUSE');
    // path stones
    for(let i=0;i<7;i++)ellipse(500+i*16,406+i*5,5,2,'#ac9978');
    // luggage, bike prop
    drawBike(363,526,1.08);roundRect(322,486,24,28,3,'#aa8459');roundRect(348,485,28,8,4,'#cfb98e');roundRect(379,492,17,25,3,'#394d42');roundRect(400,495,13,22,3,'#e4d7b9');
    // NPCs
    drawNPC(604,376,'Vikas','#637d58','V',1);drawNPC(667,300,'Manju Devi','#a85f42','M');drawNPC(728,402,'Prahlad','#718f8b','P',1);
    // Avatar / ride state
    if(state.phase==='ride'){
      const x=150+state.ride*3.35;drawBike(x,500+steerY,1.15);drawNPC(x+1,452+steerY,'','#415b49','A');
      // luggage conspicuous on rear carrier
      roundRect(x-39,473,21,24,3,'#a88157');roundRect(x-62,476,25,7,3,'#d3bf99');roundRect(x-34,466,16,7,2,'#485d46');roundRect(x-19,474,12,20,2,'#eee0c3');
      poly([[x+40,491],[x+158,473],[x+197,519],[x+40,532]],'#d6c59e88');
    }else{
      const px=state.player.x,py=state.player.y;shadow(px,py+14,12,5);ellipse(px,py-15,8,9,'#9b6849');roundRect(px-8,py-7,16,23,5,'#536b55');line(px-4,py+14,px-6,py+25,'#4e493e',3);line(px+4,py+14,px+6,py+25,'#4e493e',3);ellipse(px,py-17,7,6,'#d9bd8f');
    }
    // hotspot glints when near or in active play
    if(state.phase==='play')spots.forEach(s=>{let d=Math.hypot(s.x-state.player.x,s.y-state.player.y);if(d<100){ctx.beginPath();ctx.arc(s.x,s.y,Math.max(14,s.r*.55),0,Math.PI*2);ctx.strokeStyle='#f8e5a56b';ctx.lineWidth=2;ctx.stroke()}});
  }
  function drawLoop(now){if(state.phase==='ride'&&state.ride<105){let d=Math.min(36,now-last);state.ride+=d*.038;$('rideProgress').style.width=Math.min(100,state.ride/105*100)+'%';if(state.ride>105)finishRide()}last=now;drawWorld();raf=requestAnimationFrame(drawLoop)}
  function startRender(){cancelAnimationFrame(raf);raf=requestAnimationFrame(drawLoop)}
  function notify(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
  function enterRide(){state.phase='ride';$('arrivalCard').classList.add('hidden');$('rideOverlay').classList.remove('hidden');$('controlHint').innerHTML='<kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd> steer · <kbd>Space</kbd> arrive';$('rideCaption').textContent='Delhi is behind you. Mostly.';state.ride=0;last=performance.now();}
  function finishRide(){if(state.phase!=='ride')return;state.phase='play';state.ride=105;$('rideOverlay').classList.add('hidden');$('sceneEyebrow').textContent='TUTORIAL DAY · 01';$('sceneTitle').textContent='The Panchayat office';$('locationTag').innerHTML='<span class="location-pin">●</span> Outside Panchayat office';$('controlHint').innerHTML='<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move <i>·</i> <kbd>E</kbd> interact <i>·</i> or click a person / prop';showDialogue('Vikas','Aap Abhishek ji? The bike is yours, the files are the village’s. Luggage can stay there. It has found better parking than I have.');updateUI()}
  function setLocation(name){state.location=name;$('locationTag').innerHTML='<span class="location-pin">●</span> '+name}
  function advanceTime(hours=1){state.time+=hours;if(state.time>=18){state.time=18;state.dayEnd=true}updateUI()}
  function spendEnergy(amount=1){state.energy=Math.max(0,state.energy-amount);updateUI()}
  function bump(name,amount){state.rep[name]=Math.max(0,Math.min(100,(state.rep[name]||25)+amount));updateUI()}
  function updateUI(){
    const total=Math.floor(state.time),min=Math.round((state.time-total)*60);$('clock').textContent=String(total).padStart(2,'0')+':'+String(min).padStart(2,'0');$('dayPeriod').textContent=state.time<12?'Morning':state.time<16?'Afternoon':'Evening';$('timeFill').style.width=Math.min(100,((state.time-9)/9)*100)+'%';
    $('energyDots').innerHTML=Array.from({length:5},(_,i)=>`<i class="${i>=state.energy?'empty':''}"></i>`).join('');$('energyLabel').textContent=state.energy+' / 5';$('catScore').innerHTML=state.cat+'<span>%</span>';$('catFill').style.width=state.cat+'%';$('pressureFill').style.width=state.pressure+'%';$('pressureScore').textContent=state.pressure;$('budget').textContent=state.budget.toLocaleString('en-IN');
    const names=['Pradhan Ji','Manju Devi','Vikas','Prahlad','Rinki','Villagers'],initials=['D','M','V','P','R','ग'];$('peopleList').innerHTML=names.map((n,i)=>`<div class="person-row"><span class="avatar">${initials[i]}</span><span class="person-meta"><b>${n}</b><small>${state.rep[n]} · ${relationLabel(state.rep[n])}</small></span><span class="relation-meter"><i style="width:${state.rep[n]}%"></i></span></div>`).join('');
    const q=[['paper','Sort the morning register','Office · 1 hour'],['pump','Check the hand pump','Village lane · 1 hour']];$('questList').innerHTML=q.map(([id,n,m])=>`<div class="quest-item ${state.quests[id]?'done':''}" data-quest="${id}"><span class="quest-check">${state.quests[id]?'✓':''}</span><span class="quest-copy"><span class="quest-name">${n}</span><span class="quest-meta">${state.quests[id]?'Completed · good work':m}</span></span></div>`).join('');$('taskCount').textContent=Object.values(state.quests).filter(v=>!v).length;
    if(state.quests.paper&&state.quests.pump){$('objectiveTitle').textContent='The day has made room';$('objectiveText').textContent='Two small fixes. One large pile of CAT books.'}else{$('objectiveTitle').textContent=state.flags.metVikas?'First day, first file':'Get to know the office';$('objectiveText').textContent=state.flags.metVikas?'Help with the register and the hand pump.':'The office will get to know you.'}
    if(state.dayEnd)$('dayPeriod').textContent='Evening';
  }
  function relationLabel(v){return v>70?'Trusting':v>50?'Warm':v>30?'Sizing you up':'Distant'}
  function showDialogue(name,quote,choices){openModal(`<div class="modal-kicker">PHULERA · FIELD CONVERSATION</div><h2>${name}</h2><div class="dialogue-box"><span class="speaker">${name.toUpperCase()}</span><p>${quote}</p></div><div class="choice-list">${(choices||[{label:'“Theek hai. I’ll take a look.”',detail:'A small yes is still a yes.',action:()=>closeModal()}]).map((c,i)=>`<button class="choice-btn" data-choice="${i}">${c.label}${c.detail?`<small>${c.detail}</small>`:''}</button>`).join('')}</div>`);document.querySelectorAll('[data-choice]').forEach((b,i)=>b.onclick=()=>{const c=(choices||[{action:()=>closeModal()}])[i];if(c.action)c.action()})}
  function openModal(html){$('modalCard').innerHTML='<button class="modal-close" aria-label="Close">×</button>'+html;$('modalLayer').classList.remove('hidden');$('modalCard').querySelector('.modal-close').onclick=closeModal;modalReturn=document.activeElement}
  function closeModal(){ $('modalLayer').classList.add('hidden');if(modalReturn&&modalReturn.focus)modalReturn.focus() }
  function nearbySpot(){let nearest=null,dist=Infinity;for(const s of spots){let d=Math.hypot(s.x-state.player.x,s.y-state.player.y);if(d<dist){dist=d;nearest=s}}return dist<100?nearest:null}
  function interact(id){if(state.phase!=='play')return;const spot=spots.find(s=>s.id===id);if(!spot)return;setLocation(spot.label);
    switch(id){
      case 'office':case 'desk':
        if(!state.flags.metVikas){state.flags.metVikas=true;showDialogue('Vikas','Aap Abhishek ji? The bike is yours, the files are the village’s. Luggage can stay there. It has found better parking than I have.');}
        else if(!state.quests.paper)paperwork();else showDialogue('Panchayat office','The fan turns at its own pace. The files have, for once, stopped multiplying.');break;
      case 'vikas':if(!state.flags.metVikas){state.flags.metVikas=true;showDialogue('Vikas','Aap Abhishek ji? I am Vikas. This is the office. The office is also the store room, so please don’t be alarmed by the geography.')}else if(!state.quests.paper)paperwork();else showDialogue('Vikas','Register is sorted. I have written “computer” on the requisition. Nobody has asked what it is yet.');break;
      case 'manju':if(!state.flags.metManju){state.flags.metManju=true;bump('Manju Devi',3);showDialogue('Manju Devi','Welcome, Sachiv ji. Tea is there, chair is there, work is everywhere. First, let us make sense of the register.')}else showDialogue('Manju Devi',state.quests.paper?'“Good. A file that can be found is already half a solution.”':'“Don’t rush the papers. They were here before you and are in no hurry to leave.”');break;
      case 'prahlad':if(!state.flags.metPrahlad){state.flags.metPrahlad=true;showDialogue('Prahlad Pandey','The pump near the neem is making a sound. It always makes a sound, but today people have started listening. Could you check it?')}else if(!state.quests.pump)pumpQuest();else showDialogue('Prahlad Pandey','Water is coming. People have stopped discussing the pump, which is how you know it is fixed.');break;
      case 'pump':if(!state.quests.pump)pumpQuest();else showDialogue('Hand pump','The handle gives a cooperative squeak. The bucket is full. For now, the village has enough water and enough opinions.');break;
      case 'bike':showDialogue('Abhishek’s bike','A practical 150cc companion. The luggage is still tied on: suitcase, bedding roll, backpack, bucket, tiffin and enough CAT material to briefly improve the bike’s suspension.',[{label:'“At least the bike got me here.”',action:()=>{closeModal();notify('Bike ready for short errands.')}} ,{label:'“I should unpack later.”',action:closeModal}]);break;
      case 'board':openTaskBoard();break;
      case 'chai':showDialogue('Chai stall','The kettle has a whistle. The bench has a wobble. Both are considered reliable sources of information.',[{label:'Have tea · take a breather',detail:'Restore 1 energy · lose 30 minutes.',action:()=>{closeModal();if(state.energy<5){state.energy++;advanceTime(.5);notify('Strong tea. One energy restored.')}else notify('You are already as rested as this office allows.')}} ,{label:'Listen to the village gossip',detail:'A little social goodwill. No file number required.',action:()=>{closeModal();bump('Villagers',4);advanceTime(.25);notify('You learned three things. One may be true.')}}]);break;
      case 'tanki':showDialogue('Water tanki','The valve is shut tight. A chalk mark on the pipe says “check after lunch”; the handwriting belongs to someone who has said that for a week.');break;
      case 'school':showDialogue('Phulera school','A blackboard reads “Today: attendance, fractions, and why the bell is late.” Benches are arranged with precise optimism.');break;
      case 'hospital':showDialogue('PHC','The nurse is inventorying medicine. The register has columns for stock, date and “who took the pen”.');break;
      case 'temple':showDialogue('Temple','A small bell moves in the dry afternoon wind. On the notice: “Community meeting, 5 pm. Please bring the issue, not just the cousin who has an issue.”');break;
      case 'tree':showDialogue('Bhootha Ped','The old peepal stands beside the transformer. A hand-painted sign reads “Do not climb. Even ghosts need uninterrupted power.”');break;
    }
  }
  function paperwork(){if(state.energy<=0){notify('You are out of energy. Rest at the chai stall or wait for evening.');return}openModal(`<div class="modal-kicker">MINI-GAME · PAPERWORK SORT</div><h2>The register has a system.</h2><p class="modal-lede">Vikas has handed you three loose papers and one confident instruction: “Just put them in the right order.” Sort the file from oldest to newest.</p><div class="mini-game"><b style="font-size:11px">Which sequence makes a usable register?</b><div class="mini-options"><button class="mini-option" data-paper="good">1. Dated receipt → attendance note → meeting minutes</button><button class="mini-option" data-paper="okay">2. Meeting minutes → dated receipt → attendance note</button><button class="mini-option" data-paper="bad">3. Put them wherever the staple reaches</button></div><div id="miniResult"></div></div>`);
    document.querySelectorAll('[data-paper]').forEach(btn=>btn.onclick=()=>{if(state.quests.paper){closeModal();return}let ok=btn.dataset.paper==='good';let nice=btn.dataset.paper==='okay';state.quests.paper=true;state.flags.office=true;spendEnergy(1);advanceTime(1);bump('Vikas',ok?12:5);bump('Manju Devi',ok?8:3);if(ok)state.budget-=0;$('miniResult').innerHTML=`<div class="result-note">${ok?'Correct. The dated receipt establishes the order; Vikas adds the attendance note and minutes. “Look at that,” he says. “The register can be read.”':nice?'Not quite chronological, but Manju spots the date and helps you put it right. She appreciates the attempt.':'The staple holds. The logic does not. Vikas quietly re-sorts the pages with you.'}<br><b>Quest complete · +${ok?12:5} Vikas · 1 hour · 1 energy</b></div><div class="action-row"><button class="solid-btn" id="finishMini">Put it on the shelf</button></div>`;updateUI();$('finishMini').onclick=()=>{closeModal();notify('Morning register sorted. One less mystery in the office.')}})
  }
  function pumpQuest(){if(state.quests.pump){interact('pump');return}if(state.energy<=0){notify('You are out of energy. Stop for tea before repairs.');return}openModal(`<div class="modal-kicker">MINI-GAME · FIELD INSPECTION</div><h2>A small pump problem.</h2><p class="modal-lede">The handle moves, but the water barely does. Prahlad is holding the bucket with the patience of a man who knows the pump will not be embarrassed into working.</p><div class="mini-game"><b style="font-size:11px">What do you check first?</b><div class="mini-options"><button class="mini-option" data-pump="good">Check the loose coupling and washer, then prime the pump</button><button class="mini-option" data-pump="wrong">Pull harder. The pump may respect confidence.</button><button class="mini-option" data-pump="wrong2">Turn the village tanki valve without checking the pipe</button></div><div id="miniResult"></div></div>`);
    document.querySelectorAll('[data-pump]').forEach(btn=>btn.onclick=()=>{if(state.quests.pump)return;let good=btn.dataset.pump==='good';state.quests.pump=true;state.flags.pump=true;spendEnergy(1);advanceTime(1);bump('Prahlad',good?12:3);bump('Villagers',good?8:2);if(good)state.budget-=40;$('miniResult').innerHTML=`<div class="result-note">${good?'The washer has slipped. You tighten the coupling, prime the handle with a bucket of water, and the next stroke draws a clear stream. Prahlad nods: “Good. No committee needed.”':'The handle does not respond to confidence. Prahlad points out the loose washer; together you reseat it and prime the pump.'}<br><b>Quest complete · village trust +${good?8:2} · ${good?'₹40 parts':''} · 1 hour · 1 energy</b></div><div class="action-row"><button class="solid-btn" id="finishMini">Fill the bucket</button></div>`;updateUI();$('finishMini').onclick=()=>{closeModal();notify('Pump working. Bucket full. A small problem, properly handled.')}})
  }
  function openTaskBoard(){openModal(`<div class="modal-kicker">GRAM PANCHAYAT · TODAY</div><h2>Task board</h2><p class="modal-lede">A working list for Monday. No task is solved by staring at it, but it does help to know what you promised.</p><div class="episode-row"><b>${state.quests.paper?'✓':'○'} Morning register · Office</b><small>${state.quests.paper?'Sorted and filed. Vikas can find the receipt.':'Vikas needs a hand sorting three loose papers.'}</small></div><div class="episode-row"><b>${state.quests.pump?'✓':'○'} Hand pump · Neem lane</b><small>${state.quests.pump?'Washer reset, pump primed, bucket filled.':'Prahlad noticed low flow; inspect before anyone blames the tanki.'}</small></div><div class="episode-row"><b>○ CAT preparation · Evening</b><small>${state.flags.studied?'Revision block completed.':'Find a quiet hour. The ceiling fan may or may not cooperate.'}</small></div><div class="action-row"><button class="solid-btn" id="boardClose">Back to Phulera</button></div>`);$('boardClose').onclick=closeModal}
  function study(){if(state.flags.studied){showDialogue('CAT notebook','One study session is enough for today. The mock test score is not a prophecy. It is just a number with very confident formatting.');return}if(state.energy<1){showDialogue('CAT notebook','Your eyes are reading the same line twice. Rest first; the quant questions will still be there.');return}openModal(`<div class="modal-kicker">EVENING · YOUR OTHER PLAN</div><h2>One quiet hour.</h2><p class="modal-lede">The village is winding down. You could revise, take a walk to the chai stall, or call it a day. There is no perfect choice, only the one you make tonight.</p><div class="choice-list"><button class="choice-btn" data-evening="study">Study CAT · Quant practice<small>+10 readiness · +8 pressure · −2 energy · 1 hour</small></button><button class="choice-btn" data-evening="social">Take tea with the others<small>+5 Villagers · −1 energy · half an hour</small></button><button class="choice-btn" data-evening="rest">Rest early<small>Restore energy · pressure eases a little</small></button></div>`);
    document.querySelectorAll('[data-evening]').forEach(btn=>btn.onclick=()=>{let choice=btn.dataset.evening;closeModal();if(choice==='study'){state.flags.studied=true;state.cat=Math.min(100,state.cat+10);state.pressure=Math.min(100,state.pressure+8);spendEnergy(Math.min(2,state.energy));advanceTime(1);notify('A solid hour of CAT prep. Progress, not a miracle.')}else if(choice==='social'){bump('Villagers',5);spendEnergy(1);advanceTime(.5);notify('Tea, conversation, and exactly one useful rumour.')}else{state.energy=5;state.pressure=Math.max(0,state.pressure-5);state.flags.rested=true;advanceTime(.5);notify('Early night. The files will still be there tomorrow.')}if(state.quests.paper&&state.quests.pump)finishDayIfReady();updateUI()})
  }
  function finishDayIfReady(){if(state.flags.studied||state.flags.rested){state.dayEnd=true;showDialogue('Phulera · 7:00 pm','The day ends with a sorted register, a working pump, and one page of algebra you can almost explain. Vikas locks the office. The bike waits outside, luggage still tied on. Tomorrow, the village has a power cut to discuss.',[{label:'Save this day',detail:'Your progress is stored on this device.',action:()=>{closeModal();saveGame();showEpisodeRecap()}}])}}
  function showEpisodeRecap(){openModal(`<div class="modal-kicker">EPISODE 1 · GRAM PANCHAYAT PHULERA</div><h2>A decent first day.</h2><p class="modal-lede">You arrived with a plan to leave. By evening, you had fixed two small things for people who will remember that you showed up.</p><div class="episode-row"><b>Office trust</b><small>Vikas ${state.rep.Vikas} · Manju Devi ${state.rep['Manju Devi']} · Prahlad ${state.rep.Prahlad}</small></div><div class="episode-row"><b>CAT readiness ${state.cat}%</b><small>Pressure ${state.pressure}% · energy ${state.energy}/5 · office fund ₹${state.budget.toLocaleString('en-IN')}</small></div><div class="action-row"><button class="solid-btn" id="recapClose">Close field log</button></div>`);$('recapClose').onclick=closeModal}
  function openMap(){openModal(`<div class="modal-kicker">PHULERA · WALKABLE VILLAGE HUB</div><h2>One village, several errands.</h2><p class="modal-lede">A compact hub. Short walks, familiar faces, and no reason to cross the map just to start a conversation.</p><div class="map-grid"><div class="map-location"><b>🏛 Panchayat office</b><small>Desk, chair, registers, computer, task board</small></div><div class="map-location"><b>🛵 Arrival & parking</b><small>Your bike, tied luggage, short errands</small></div><div class="map-location"><b>☕ Chai stall</b><small>Kettle, glasses, bench, gossip</small></div><div class="map-location"><b>💧 Hand pump & tanki</b><small>Handle, bucket, pipe, valve</small></div><div class="map-location"><b>🏫 School & PHC</b><small>Blackboard, attendance, medicine register</small></div><div class="map-location"><b>🌳 Fields, temple & pole</b><small>Community spot, transformer, Bhootha Ped</small></div></div><div class="action-row"><button class="solid-btn" id="mapClose">Back to the lane</button></div>`);$('mapClose').onclick=closeModal}
  const guideSections={
    'High concept':`<h3>One day, many files</h3><p>A warm, deadpan slice-of-life management adventure. Play Abhishek Tripathi, a Delhi engineering graduate newly posted as Sachiva in Phulera. He wants to clear CAT and leave; the village keeps offering small problems that become relationships.</p><h3>Design pillars</h3><ul><li><b>Small stakes, real consequences:</b> a pump washer or a seating choice can change who trusts you.</li><li><b>Time is the tension:</b> every errand competes with study, rest and conversation.</li><li><b>People over systems:</b> bureaucracy is funny because people have to live inside it.</li><li><b>One reusable village:</b> short routes, recognizable props, no open-world bloat.</li><li><b>Original fan concept:</b> non-commercial; no show dialogue, scripts, logos or assets reproduced.</li></ul>`,
    'Season 1':episodes.map(e=>`<div class="episode-row"><b>Episode ${e[0]} — ${e[1]}</b><small>${e[2]}</small></div>`).join('')+`<h3>Episode chain shape</h3><p>Each episode uses a request → investigate → choose who to inconvenience → Panchayat follow-up pattern. Episode 1 is playable now: sort the office register and restore the hand pump. Later episode ideas are a design map, not unfinished quest buttons.</p>`,
    'People':`<div class="episode-row"><b>Abhishek Tripathi · player</b><small>Wants: a CAT seat and a clean exit plan. Learns to be useful without pretending he has stopped wanting more. Choices change trust and pressure.</small></div><div class="episode-row"><b>Brij Bhushan Dubey · Pradhan Ji</b><small>Wants: influence, dignity and a village that keeps functioning. Relationship: respect his practical authority without flattering every idea.</small></div><div class="episode-row"><b>Manju Devi · elected Pradhan</b><small>Wants: outcomes, not speeches. Relationship: clear, fair follow-through earns trust; treating her role as ceremonial loses it.</small></div><div class="episode-row"><b>Vikas · office assistant</b><small>Wants: manageable files and a little credit. Relationship: share work, remember details, and avoid making him clean up your shortcuts.</small></div><div class="episode-row"><b>Prahlad Pandey · deputy Pradhan</b><small>Wants: calm resolutions. Relationship: listen first, then make a practical choice.</small></div><div class="episode-row"><b>Rinki Dubey · observant local</b><small>Wants: to be spoken to as a person, not a proposal. Relationship: genuine curiosity beats rehearsed charm.</small></div><div class="episode-row"><b>Supporting residents</b><small>Lineman, chai seller, teacher, nurse, scheme applicants. Each has a local want; collective goodwill reflects whether Abhishek shows up.</small></div>`,
    'Locations':`<div class="episode-row"><b>Panchayat office</b><small>Main hub: desk, chakke wali kursi, file racks, registers, notice board, fan, computer/monitor, printer/phone, task board.</small></div><div class="episode-row"><b>Arrival point & village road</b><small>Bike parking and tied suitcase, bedding roll, backpack, bucket, tiffin, CAT books; the bike is reusable for short errands.</small></div><div class="episode-row"><b>Chai stall & community spot</b><small>Kettle, glasses, bench, gossip and weekly meeting notices.</small></div><div class="episode-row"><b>Hand pump, water tanki & fields</b><small>Pump handle and bucket, tanki, pipes, tap and valve; fields frame the road and offer short-cut story beats.</small></div><div class="episode-row"><b>School & PHC</b><small>Blackboard, benches, attendance register; medicine cabinet, bed and clinic register.</small></div><div class="episode-row"><b>Temple, pole & Bhootha Ped</b><small>Small temple, electricity pole, transformer and old peepal tree; the power-cut investigation stays walkable.</small></div>`,
    'Props & systems':`<h3>Prop → interaction</h3><p><b>Bike + luggage:</b> arrival set-piece, inspect inventory, short errand fast-travel. <b>Desk / chair / racks / registers:</b> paperwork, placement, procurement, status gossip. <b>Notice board / task board:</b> requests and meeting agenda. <b>Ceiling fan:</b> power-state clue. <b>Computer / monitor / printer / phone:</b> procurement chain and rumour prop.</p><p><b>Hand pump / bucket:</b> diagnosis and prime-water sequence. <b>Tanki / pipes / tap / valve:</b> leak and supply routing. <b>School blackboard / benches / attendance:</b> attendance task. <b>PHC cabinet / bed / register:</b> medicine inventory and health camp. <b>Pole / transformer / wires / Bhootha Ped:</b> safe visual diagnosis and power-cut quest. <b>Kettle / glasses / bench:</b> energy-restoring tea and social gossip.</p><h3>Core systems</h3><ul><li>Choice dialogue flags and six relationship meters.</li><li>Episode quest state chain; this prototype has two complete quests.</li><li>Day clock, energy (5 points), CAT readiness, exam pressure and office budget.</li><li>Inventory and procurement hooks; autosave/manual save use local device storage.</li><li>Task board and map keep objectives legible.</li></ul><h3>Mini-game specs</h3><p>Paperwork: order dated receipt, attendance note, minutes. Pump: inspect coupling/washer, reseat, prime. Future chains: budget split under lobby pressure; chair placement with status trade-off; power-cut fault diagnosis; monitor procurement and rumour repair; school attendance; PHC stock and health-camp logistics. Each should resolve in 1–3 minutes and affect at least one relationship.</p>`,
    'Dialogue & plan':`<h3>Original sample dialogue</h3><p><b>Vikas:</b> “The files are in date order. The dates have simply chosen not to reveal themselves.”<br><b>Abhishek:</b> “I was told this was a desk job.”<br><b>Manju Devi:</b> “It is. The desk has just expanded.”<br><b>Prahlad:</b> “Pump is working. We can now discuss the next thing that is not working.”</p><p>These lines are original and aim for dry, affectionate understatement; they do not reproduce the show’s dialogue.</p><h3>Two-week prototype milestones</h3><ul><li><b>Days 1–2:</b> movement, arrival ride, scene blockout, interaction prompts.</li><li><b>Days 3–4:</b> three NPCs, dialogue choices, relationship flags, day clock.</li><li><b>Days 5–6:</b> paperwork + pump quest chains and consequence pass.</li><li><b>Days 7–8:</b> CAT/study/rest loop, task board, episode/prop guide.</li><li><b>Days 9–10:</b> save/load, responsive UI, accessibility and playtest.</li></ul><h3>Risks & scope guardrails</h3><ul><li>Keep the playable slice to one day, three core NPCs and two quests; the full eight-episode spine is a content map.</li><li>Do not simulate real procurement or sensitive scheme allocation in a glib way; use fictionalized stakes and clear trade-offs.</li><li>Respect privacy and rural nuance; avoid making superstition or bureaucracy the punchline by itself.</li><li>Fan/non-commercial only unless licensed. For commercial release, replace names, village, story, and recognizable adaptations with original analogues inspired only by broad slice-of-life themes.</li></ul>`
  };
  function openGuide(section='High concept'){const tabs=Object.keys(guideSections);openModal(`<div class="modal-kicker">FIELD NOTES · DESIGN & SEASON GUIDE</div><h2>Phulera, on paper.</h2><p class="modal-lede">High concept, full eight-episode spine, people, hub, systems, dialogue and prototype scope.</p><div class="guide-nav">${tabs.map((t,i)=>`<button class="guide-tab ${t===section?'active':''}" data-guide="${i}">${t}</button>`).join('')}</div><div class="guide-content" id="guideContent">${guideSections[section]}</div>`);document.querySelectorAll('[data-guide]').forEach((btn,i)=>btn.onclick=()=>{document.querySelectorAll('.guide-tab').forEach(t=>t.classList.remove('active'));btn.classList.add('active');$('guideContent').innerHTML=guideSections[tabs[i]]})}

  const SAVE_KEY='phulera-episode-1-save-v1';
  function saveGame(){
    try{
      localStorage.setItem(SAVE_KEY,JSON.stringify(state));
      $('savedState').textContent='Saved locally · just now';
      notify('Field log saved on this device.');
    }catch(error){notify('Could not save in this browser.');}
  }
  function loadGame(){
    try{
      const raw=localStorage.getItem(SAVE_KEY);
      if(!raw)return false;
      const saved=JSON.parse(raw);
      Object.assign(state,saved);
      state.phase='play';
      if(state.quests.paper&&state.quests.pump)state.player={x:510,y:475};
      $('savedState').textContent='Saved field log loaded';
      $('arrivalCard').classList.add('hidden');
      $('rideOverlay').classList.add('hidden');
      $('sceneEyebrow').textContent='TUTORIAL DAY · 01';
      $('sceneTitle').textContent='The Panchayat office';
      updateUI();
      notify('Saved field log loaded.');
      return true;
    }catch(error){localStorage.removeItem(SAVE_KEY);return false}
  }

  function onCanvasClick(event){
    if(state.phase!=='play')return;
    const rect=canvas.getBoundingClientRect();
    const x=(event.clientX-rect.left)*(canvas.width/rect.width);
    const y=(event.clientY-rect.top)*(canvas.height/rect.height);
    let nearest=null,best=Infinity;
    for(const spot of spots){const d=Math.hypot(spot.x-x,spot.y-y);if(d<spot.r+18&&d<best){best=d;nearest=spot}}
    if(nearest)interact(nearest.id);
  }

  function updateNearbyHint(){
    const nearest=nearbySpot();
    if(nearest&&state.phase==='play')canvas.title='Interact: '+nearest.label;
    else canvas.removeAttribute('title');
  }

  const keys=new Set();
  window.addEventListener('keydown',event=>{
    const key=event.key.toLower;
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e',' '].includes(key))event.preventDefault();
  });
  window.addEventListener('keydown',event=>{
    const key=event.key.toLower();
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))keys.add(key);
    if(key==='e'){
      const near=nearbySpot();if(near)interact(near.id);
    }
  });
  window.addEventListener('keyup',event=>keys.delete(event.key.toLower()));

  function movementLoop(){
    if(state.phase==='play'&&!$('modalLayer').classList.contains('hidden'))return;
    if(state.phase==='play'&&!keys.size){updateNearbyHint()}
    if(state.phase==='play'){
      let dx=0,dy=0;
      if(keys.has('a')||keys.has('arrowleft'))dx-=1;
      if(keys.has('d')||keys.has('arrowright'))dx+=1;
      if(keys.has('w')||keys.has('arrowup'))dy-=1;
      if(keys.has('s')||keys.has('arrowdown'))dy+=1;
      if(dx||dy){const length=Math.hypot(dx,dy);dx/=length;dy/=length;state.player.x=Math.max(35,Math.min(1165,state.player.x+dx*3));state.player.y=Math.max(180,Math.min(625,state.player.y+dy*3));updateNearbyHint()}
    }else if(state.phase==='ride'&&(keys.has('a')||keys.has('arrowleft')))steerY=Math.max(-35,steerY-2);
    else if(state.phase==='ride'&&(keys.has('d')||keys.has('arrowright')))steerY=Math.min(35,steerY+2);
    else if(state.phase==='ride'&&(keys.has(' ')))finishRide();
  }
  setInterval(movementLoop,16);

  $('rideBtn').onclick=enterRide;
  $('skipRide').onclick=finishRide;
  $('mapBtn').onclick=openMap;
  $('taskBtn').onclick=openTaskBoard;
  $('seeTasks').onclick=openTaskBoard;
  $('studyBtn').onclick=study;
  $('journalBtn').onclick=()=>openGuide();
  $('saveBtn').onclick=saveGame;
  $('peopleBtn').onclick=()=>openGuide('People');
  $('soundBtn').onclick=()=>{state.sound=!state.sound;$('soundBtn').textContent=state.sound?'♫':'×';notify(state.sound?'Ambience on':'Ambience off')};
  canvas.addEventListener('click',onCanvasClick);
  document.querySelectorAll('.quest-item').forEach(item=>item.addEventListener('click',()=>openTaskBoard()));
  window.addEventListener('beforeunload',()=>{if(state.phase==='play')saveGame()});

  updateUI();
  if(!loadGame())startRender();
  else startRender();
})();
