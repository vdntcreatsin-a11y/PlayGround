(() => {
  'use strict';
  const canvas = document.getElementById('world');
  const ctx = null;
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

  let scene, camera, renderer, worldRoot, playerMesh, rideMesh, bikeMesh, npcMeshes={}, propMeshes={}, hotMeshes=[];
  const clock3d=new THREE.Clock();

  function mat(color, rough=0.85){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:0.04})}
  function box(w,h,d,color,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,h/2+z);sceneAdd(m);return m}
  function cylinder(rt,rb,h,color,x=0,y=0,z=0,segments=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat(color));m.position.set(x,y,h/2+z);sceneAdd(m);return m}
  function sceneAdd(m){worldRoot.add(m);return m}
  function toWorld(x,y,z=0){return new THREE.Vector3((x-600)/35,-(y-350)/35,z)}

  function addBuilding(x,y,w,h,body,roof,name=''){
    const p=toWorld(x,y); const group=new THREE.Group();worldRoot.add(group);
    const base=new THREE.Mesh(new THREE.BoxGeometry(w/35,h/35,2.1),mat(body));base.position.set(p.x,p.y,1.05);group.add(base);
    const roofMesh=new THREE.Mesh(new THREE.CylinderGeometry(Math.max(w,h)/52,Math.max(w,h)/52,0.12,3),mat(roof));roofMesh.position.set(p.x,p.y,2.45);roofMesh.rotation.z=Math.PI/2;roofMesh.scale.set(1.55,.75,1);group.add(roofMesh);
    for(let i=-1;i<=1;i+=2){const door=new THREE.Mesh(new THREE.BoxGeometry(.55,0.08,1.15),mat('#76563c'));door.position.set(p.x+i*w/140,p.y-h/70+0.02,.58);group.add(door)}
    return group;
  }
  function addTree(x,y,s=1){const p=toWorld(x,y);const trunk=cylinder(.22*s,.35*s,2.2*s,'#725637',p.x,p.y,0,10);for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.DodecahedronGeometry((1.1+i*.12)*s,1),mat(i===1?'#77936b':'#668363'));crown.position.set(p.x+(i-1)*.55*s,p.y+(i%2)*.35*s,2.3+i*.25*s);sceneAdd(crown)}}
  function addNPC(id,x,y,color){const p=toWorld(x,y);const g=new THREE.Group();const legs=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.75,8),mat('#514c3c'));legs.position.z=.38;g.add(legs);const body=new THREE.Mesh(new THREE.CylinderGeometry(.38,.48,1.05,10),mat(color));body.position.z=1.25;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),mat('#d9bd8f'));head.position.z=1.95;g.add(head);g.position.set(p.x,p.y,0);worldRoot.add(g);npcMeshes[id]=g;return g}
  function addPump(x,y){const p=toWorld(x,y);cylinder(.28,.32,1.6,'#758477',p.x,p.y,0,12);box(.55,.18,.22,'#68796e',p.x+.25,p.y,1.15)}
  function addTanki(x,y){const p=toWorld(x,y);cylinder(.78,.78,2.3,'#8da0a0',p.x,p.y,0,14);cylinder(.78,.78,.12,'#acb8ad',p.x,p.y,2.3,14)}
  function addBike(x,y){const p=toWorld(x,y);const g=new THREE.Group();worldRoot.add(g);for(const sx of [-.75,.75]){const w=new THREE.Mesh(new THREE.TorusGeometry(.42,.055,8,16),mat('#313c35'));w.position.set(sx,0,.42);w.rotation.y=Math.PI/2;g.add(w)}const frame=new THREE.Mesh(new THREE.BoxGeometry(1.35,.09,.09),mat('#738e69'));frame.position.z=.7;g.add(frame);g.position.set(p.x,p.y,0);bikeMesh=g;return g}

  function initThree(){
    if(!window.THREE)return;
    scene=new THREE.Scene();scene.background=new THREE.Color('#d8c99e');scene.fog=new THREE.Fog('#d8c99e',20,48);
    camera=new THREE.PerspectiveCamera(43,1,.1,100);camera.position.set(0,-18,15);camera.lookAt(0,3,2);
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
    worldRoot=new THREE.Group();scene.add(worldRoot);
    scene.add(new THREE.HemisphereLight('#edf2dc','#8b7d60',2.1));const sun=new THREE.DirectionalLight('#fff1c8',2.4);sun.position.set(-12,-8,24);sun.castShadow=true;scene.add(sun);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(34,22),mat('#b9965d'));ground.position.set(0,0,-.02);ground.receiveShadow=true;worldRoot.add(ground);
    const road=new THREE.Mesh(new THREE.PlaneGeometry(34,4.6),mat('#b6a47a'));road.position.set(0,-2.4,.01);road.receiveShadow=true;worldRoot.add(road);
    addBuilding(219,270,3.5,2.2,'#d9c9a7','#a97652','SCHOOL');
    addBuilding(188,455,3.1,1.9,'#e2d6be','#9c7760','PHC');
    addBuilding(528,252,5.4,3.0,'#d6c6a5','#916748','PANCHAYAT');
    addBuilding(952,338,3.1,1.8,'#d8bf91','#ae7650','CHAI');
    addBuilding(1070,267,3.0,1.8,'#decbaa','#a77250','HOUSE');
    addPump(808,480);addTanki(1000,220);addBike(363,535);
    addTree(935,565,1.15);addTree(220,580,.8);
    addNPC('vikas',603,384,'#637d58');addNPC('manju',665,298,'#a85f42');addNPC('prahlad',733,410,'#718f8b');
    const px=toWorld(state.player.x,state.player.y);playerMesh=new THREE.Group();const torso=new THREE.Mesh(new THREE.CylinderGeometry(.35,.43,.95,10),mat('#536b55'));torso.position.z=.95;playerMesh.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,8),mat('#d9bd8f'));head.position.z=1.72;playerMesh.add(head);playerMesh.position.set(px.x,px.y,0);worldRoot.add(playerMesh);
    resizeThree();
  }
  function resizeThree(){if(!renderer)return;const rect=canvas.getBoundingClientRect();renderer.setSize(rect.width,rect.height,false);camera.aspect=Math.max(.1,rect.width/rect.height);camera.updateProjectionMatrix();}
  function startRender(){
    initThree();
    if(!renderer)return;
    const renderFrame=now=>{
      raf=requestAnimationFrame(renderFrame);
      const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
      if(state.phase==='ride'){
        state.ride=Math.min(100,state.ride+dt*19);
        const progress=$('rideProgress');if(progress)progress.style.width=state.ride+'%';
        if(state.ride>=100){finishRide();}
      }
      updateThree();
      renderer.render(scene,camera);
    };
    last=performance.now();
    raf=requestAnimationFrame(renderFrame);
  }
  function updateThree(){
    if(!worldRoot)return;
    const pp=toWorld(state.player.x,state.player.y);if(playerMesh){playerMesh.position.set(pp.x,pp.y,0);playerMesh.visible=state.phase!=='ride'}
    if(bikeMesh){const bp=toWorld(state.phase==='ride'?150+state.ride*3.35:363,state.phase==='ride'?500+steerY:535);bikeMesh.position.set(bp.x,bp.y,0)}
    if(npcMeshes.vikas)npcMeshes.vikas.visible=state.phase==='play';
  }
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
    if(state.phase!=='play'||!camera||!renderer)return;
    const rect=canvas.getBoundingClientRect();
    const mouse=new THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    const ray=new THREE.Raycaster();ray.setFromCamera(mouse,camera);
    const hits=ray.intersectObjects(worldRoot.children,true);
    if(hits.length){
      const point=hits[0].point;
      const sx=600+point.x*35,sy=350-point.y*35;
      let nearest=null,best=Infinity;
      for(const spot of spots){const d=Math.hypot(spot.x-sx,spot.y-sy);if(d<spot.r+55&&d<best){best=d;nearest=spot}}
      if(nearest){interact(nearest.id);return}
    }
    const x=(event.clientX-rect.left)*(1200/rect.width);const y=(event.clientY-rect.top)*(700/rect.height);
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
  const touchMove={x:0,y:0,active:false,running:false};

  function setupTouchControls(){
    const joystick=$('joystick'),knob=$('joystickKnob');
    if(!joystick||!knob)return;
    function moveStick(event){
      const pointer=event.touches?event.touches[0]:event;
      if(!pointer)return;
      const rect=joystick.getBoundingClientRect();
      const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
      let dx=pointer.clientX-cx,dy=pointer.clientY-cy;
      const max=rect.width*.31,r=Math.hypot(dx,dy);
      if(r>max){dx=dx/r*max;dy=dy/r*max}
      knob.style.transform=`translate(${dx}px,${dy}px)`;
      touchMove.x=dx/max;touchMove.y=dy/max;touchMove.active=true;
    }
    function releaseStick(){touchMove.x=0;touchMove.y=0;touchMove.active=false;knob.style.transform='translate(0,0)'}
    joystick.addEventListener('pointerdown',event=>{joystick.setPointerCapture(event.pointerId);moveStick(event);event.preventDefault()});
    joystick.addEventListener('pointermove',event=>{if(touchMove.active)moveStick(event)});
    joystick.addEventListener('pointerup',releaseStick);joystick.addEventListener('pointercancel',releaseStick);
    $('interactBtn').addEventListener('pointerdown',event=>{event.preventDefault();const near=nearbySpot();if(near)interact(near.id);else notify('Move closer to a person or prop.')});
    const run=$('runBtn');
    ['pointerdown','touchstart'].forEach(type=>run.addEventListener(type,event=>{event.preventDefault();touchMove.running=true;run.classList.add('active')},{passive:false}));
    ['pointerup','pointercancel','pointerleave','touchend','touchcancel'].forEach(type=>run.addEventListener(type,()=>{touchMove.running=false;run.classList.remove('active')},{passive:false}));
  }

  function updateDestinationMarkers(){
    const host=$('destinationMarkers');if(!host||!camera||!renderer||!worldRoot)return;
    host.replaceChildren();
    if(state.phase!=='play')return;
    const targets=state.quests.paper?(!state.quests.pump?[spots.find(s=>s.id==='pump')]:[]):[spots.find(s=>s.id==='desk')];
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    const rect=canvas.getBoundingClientRect();
    for(const spot of targets.filter(Boolean)){
      const pos=toWorld(spot.x,spot.y,2.4);
      pos.project(camera);
      if(!Number.isFinite(pos.x)||!Number.isFinite(pos.y)||pos.z<-.999||pos.z>1)continue;
      const x=(pos.x*.5+.5)*rect.width,y=(-pos.y*.5+.5)*rect.height;
      if(x<24||x>rect.width-24||y<62||y>rect.height-24)continue;
      const marker=document.createElement('div');marker.className='destination-marker';marker.style.left=x+'px';marker.style.top=y+'px';
      marker.innerHTML='<i></i><span></span><b>'+Math.round(Math.hypot(spot.x-state.player.x,spot.y-state.player.y)/35)+' m</b>';host.appendChild(marker);
    }
  }
  window.addEventListener('keydown',event=>{
    const key=event.key.toLowerCase();
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e',' '].includes(key))event.preventDefault();
  });
  window.addEventListener('keydown',event=>{
    const key=event.key.toLowerCase();
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))keys.add(key);
    if(key==='e'){
      const near=nearbySpot();if(near)interact(near.id);
    }
  });
  window.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));

  function movementLoop(){
    if(state.phase==='play'&&!$('modalLayer').classList.contains('hidden'))return;
    if(state.phase==='play'&&!keys.size){updateNearbyHint()}
    if(state.phase==='play'){
      let dx=touchMove.active?touchMove.x:0,dy=touchMove.active?touchMove.y:0;
      if(keys.has('a')||keys.has('arrowleft'))dx-=1;
      if(keys.has('d')||keys.has('arrowright'))dx+=1;
      if(keys.has('w')||keys.has('arrowup'))dy-=1;
      if(keys.has('s')||keys.has('arrowdown'))dy+=1;
      if(dx||dy){const length=Math.hypot(dx,dy);dx/=length;dy/=length;const speed=touchMove.running?4.2:3;state.player.x=Math.max(35,Math.min(1165,state.player.x+dx*speed));state.player.y=Math.max(180,Math.min(625,state.player.y+dy*speed));updateNearbyHint()}
    }else if(state.phase==='ride'&&(keys.has('a')||keys.has('arrowleft')))steerY=Math.max(-35,steerY-2);
    else if(state.phase==='ride'&&(keys.has('d')||keys.has('arrowright')))steerY=Math.min(35,steerY+2);
    else if(state.phase==='ride'&&(keys.has(' ')))finishRide();
  }
  setInterval(movementLoop,16);
  setupTouchControls();

  const markerTimer=setInterval(updateDestinationMarkers,500);
  window.addEventListener('beforeunload',()=>clearInterval(markerTimer));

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
  window.addEventListener('resize',resizeThree);

  updateUI();
  if(!loadGame())startRender();
  else startRender();
})();
