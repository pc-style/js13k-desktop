// Helper functions for Math methods
const abs=Math.abs,min=Math.min,max=Math.max,sqrt=Math.sqrt,sin=Math.sin,cos=Math.cos,atan2=Math.atan2,floor=Math.floor,rnd=Math.random;

// Optimized game engine
const c=document.getElementById('c'),ctx=c.getContext('2d'),
      W=c.width=innerWidth,H=c.height=innerHeight,PI=Math.PI;

// DOM Elements
const modal=document.getElementById('modal'),
      modalTitle=document.getElementById('modal-title'),
      modalScore=document.getElementById('modal-score'),
      modalButton=document.getElementById('modal-button'),
      levelSelect=document.getElementById('level-select'),
      levelGrid=document.getElementById('level-grid');

// Game state
let t=0,score=0,level=1,lives=9,stealth=100,highScore=localStorage.getItem('hs')||0,combo=1,comboTimer=0,gameState='levelSelect',maxLevelUnlocked=localStorage.getItem('mlu')||1,
    cat={x:W/2,y:H/2,vx:0,vy:0,angle:0,pouncing:false,isHiding:false,dashing:0,dashCd:0,inBush:false},
    mouseX=W/2,mouseY=H/2,keys={},particles=[],prey=[],shadows=[],lights=[],bushes=[];

// Level data - Expanded to 10 levels
const levels=[
    {name:'Midnight Garden',bg:'#0a0a0f',preyTypes:[0],preyCount:5,lightCount:2,bushCount:5},
    {name:'Moonlit Alley',bg:'#0f0f1a',preyTypes:[0,1],preyCount:7,lightCount:3,bushCount:4},
    {name:'The Backyards',bg:'#0a1a0f',preyTypes:[0,1,2],preyCount:9,lightCount:4,bushCount:6},
    {name:'Haunted Attic',bg:'#1a0f0a',preyTypes:[1,2,3],preyCount:10,lightCount:5,bushCount:1},
    {name:'Witches Lair',bg:'#0a1a0f',preyTypes:[1,2,4],preyCount:12,lightCount:5,bushCount:8},
    {name:'Sunken Crypt',bg:'#0d1a1a',preyTypes:[2,3],preyCount:14,lightCount:6,bushCount:2},
    {name:'Cursed Forest',bg:'#0d1a0f',preyTypes:[0,3,4,5],preyCount:15,lightCount:7,bushCount:10},
    {name:'The Watchtower',bg:'#1a0d0f',preyTypes:[4,5],preyCount:18,lightCount:8,bushCount:4},
    {name:'Ancient Ruins',bg:'#1a0d0f',preyTypes:[1,3,5],preyCount:20,lightCount:9,bushCount:4},
    {name:'Shadow Realm',bg:'#000',preyTypes:[4,5],preyCount:25,lightCount:10,bushCount:6}
];

const A=new(AudioContext||webkitAudioContext)(),sound=(f,v=.1,t='sine',d=.2,u=0)=>{if(A.state==='suspended')A.resume();const o=A.createOscillator(),g=A.createGain(),F=A.createBiquadFilter();o.connect(F);F.connect(g);g.connect(A.destination);o.frequency.value=f;o.type=t;o.detune.value=u;F.frequency.value=f*2;F.Q.value=1;g.gain.setValueAtTime(v,A.currentTime);g.gain.exponentialRampToValueAtTime(.001,A.currentTime+d);o.start();o.stop(A.currentTime+d);},meow=()=>sound(300,.15,'sawtooth',.3,rnd()*100-50),purr=()=>sound(80,.08,'sine',.5,rnd()*20-10),pounceSound=()=>sound(150,.2,'square',.2),catchSound=()=>sound(500,.2,'sine',.4),alertSound=()=>sound(800,.1,'triangle',.15),dashSound=()=>sound(200,.15,'sawtooth',.1),newHighScoreSound=()=>sound(600,.2,'triangle',.5);

class Particle{constructor(x,y,vx=0,vy=0,col='#fff',life=60,size=2){this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.col=col;this.life=this.maxLife=life;this.size=size;}update(){this.x+=this.vx;this.y+=this.vy;this.vx*=.95;this.vy+=.1;this.life--;return this.life>0;}draw(){const a=this.life/this.maxLife;ctx.globalAlpha=a;ctx.fillStyle=this.col;ctx.beginPath();ctx.arc(this.x,this.y,this.size*a,0,PI*2);ctx.fill();ctx.globalAlpha=1;}}

class Light{constructor(x,y,r=120){this.x=x;this.y=y;this.r=r;this.f=.05;this.i=.35;}update(){this.f+=.05;}draw(){const r=this.r*(1+sin(this.f)*.05),g=ctx.createRadialGradient(this.x,this.y,0,this.x,this.y,r);g.addColorStop(0,'rgba(255,240,180,0.4)');g.addColorStop(.5,'rgba(255,220,150,0.2)');g.addColorStop(1,'rgba(255,200,100,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(this.x,this.y,r,0,PI*2);ctx.fill();}illuminates(x,y){const dx=x-this.x,dy=y-this.y;return sqrt(dx*dx+dy*dy)<this.r*.9;}}

class Bush{
  constructor(x,y,r=40){
    this.x=x;this.y=y;this.r=r;
    this.leaves=[];
    for(let i=0;i<20;i++){
      const angle=rnd()*PI*2;
      const dist=rnd()*this.r;
      this.leaves.push({
        x:this.x+cos(angle)*dist,
        y:this.y+sin(angle)*dist,
        s:3+rnd()*5,
        c:`hsl(120, 60%, ${10+rnd()*15}%)`
      });
    }
  }
  draw(){
    this.leaves.forEach(l=>{
      ctx.fillStyle=l.c;
      ctx.beginPath();
      ctx.arc(l.x,l.y,l.s,0,PI*2);
      ctx.fill();
    });
  }
  contains(x,y){
    const dx=x-this.x,dy=y-this.y;
    return sqrt(dx*dx+dy*dy)<this.r;
  }
}

class Prey{constructor(type){let a=0;do{this.x=rnd()*W;this.y=rnd()*H;a++;}while(a<10&&lights.some(l=>l.illuminates(this.x,this.y)));this.vx=(rnd()-.5)*1.5;this.vy=(rnd()-.5)*1.5;this.type=type;this.scared=false;this.caught=false;this.escaped=false;this.size=6+rnd()*3;this.angle=rnd()*PI*2;this.alertRadius=70;this.escapeTimer=0;this.trail=this.type===3?[]:null;this.lookoutAngle=rnd()*PI*2;

    // Prey characteristics [color, points, speed]
    const types=[
      ['#8b4513',15,1.5], // 0: Mouse
      ['#4169e1',25,1.8], // 1: Bird
      ['#f5f5dc',35,2.0], // 2: Rabbit
      ['#ff69b4',50,2.2], // 3: Firefly
      ['#ffd700',40,0.5], // 4: Lookout (Canary)
      ['#de3163',75,3.0]  // 5: Dashing (Cardinal)
    ];
    [this.color,this.points,this.speed]=types[this.type];
  }
  update(){if(this.caught||this.escaped)return false;const dx=this.x-cat.x,dy=this.y-cat.y,dist=sqrt(dx*dx+dy*dy),inLight=lights.some(l=>l.illuminates(cat.x,cat.y)),catSpeed=sqrt(cat.vx*cat.vx+cat.vy*cat.vy),catVisible=inLight&&!cat.isHiding;

    // Lookout logic
    if(this.type===4){
      this.lookoutAngle+=0.02;
      const lx=this.x+cos(this.lookoutAngle)*this.alertRadius,ly=this.y+sin(this.lookoutAngle)*this.alertRadius;
      const catInView=sqrt((lx-cat.x)**2+(ly-cat.y)**2)<25;
      if(catInView&&catVisible&&!this.scared){
        this.scared=true;
        alertSound();
        prey.forEach(p=>{if(p!==this&&sqrt((p.x-this.x)**2+(p.y-this.y)**2)<this.alertRadius*2)p.scared=true;});
      }
    }

    if((dist<this.alertRadius&&catVisible)||(catSpeed>1.5&&dist<50)){this.scared=true;}
    
    if(this.scared){
      this.escapeTimer++;
      const toLeft=this.x,toRight=W-this.x,toTop=this.y,toBottom=H-this.y,minDist=min(toLeft,toRight,toTop,toBottom);
      if(minDist===toLeft)this.vx-=1;else if(minDist===toRight)this.vx+=1;else if(minDist===toTop)this.vy-=1;else this.vy+=1;
      if(this.escapeTimer>180){this.escaped=true;lives--;score=max(0,score-10);sound(150,.2,'sawtooth',.3);return false;}
    }else{
      this.escapeTimer=max(0,this.escapeTimer-1);
      if(this.type===3){this.vx+=sin(t*.1+this.angle)*.3;this.vy+=cos(t*.15+this.angle)*.2;}
      else if(this.type!==4){this.vx+=(rnd()-.5)*.4;this.vy+=(rnd()-.5)*.4;}
      this.vx*=.92;this.vy*=.92;
    }
    
    const maxSpeed=this.scared?this.speed*1.8:this.speed;
    this.vx=max(-maxSpeed,min(maxSpeed,this.vx));this.vy=max(-maxSpeed,min(maxSpeed,this.vy));
    
    this.x+=this.vx;this.y+=this.vy;
    this.angle=atan2(this.vy,this.vx);

    // Edge bouncing
    const m = this.size;
    if (this.x < m) { this.x = m; this.vx = abs(this.vx); }
    if (this.x > W - m) { this.x = W - m; this.vx = -abs(this.vx); }
    if (this.y < m) { this.y = m; this.vy = abs(this.vy); }
    if (this.y > H - m) { this.y = H - m; this.vy = -abs(this.vy); }

    if(this.trail){this.trail.push({x:this.x,y:this.y,life:15});this.trail=this.trail.filter(t=>t.life-->0);}
    return true;
  }
  draw(){if(this.trail&&this.trail.length>1){ctx.strokeStyle='rgba(255,105,180,0.2)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(this.trail[0].x,this.trail[0].y);this.trail.forEach(t=>ctx.lineTo(t.x,t.y));ctx.stroke();}ctx.save();ctx.translate(this.x,this.y);ctx.rotate(this.angle);const c=this.scared?'#ff4444':this.color,s=this.scared?this.size*1.2:this.size;ctx.fillStyle=c;if(this.escapeTimer>120){ctx.strokeStyle='#ff0000';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,s*2,0,PI*2);ctx.stroke();}
    
    // Redesigned Prey
    switch(this.type){
      case 0: // Mouse
        ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,s,s*0.7,0,0,PI*2);ctx.fill();
        ctx.fillStyle='#333';ctx.beginPath();ctx.arc(s*0.6,0,s*0.4,0,PI*2);ctx.fill();
        ctx.fillStyle='#f00';ctx.beginPath();ctx.arc(s*0.8,-s*0.1,s*0.1,0,PI*2);ctx.fill();
        break;
      case 1: // Bird
        ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,s,0,PI*2);ctx.fill();
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s*0.3,0,s*0.8,PI*1.5,PI*0.5);ctx.fill();
        ctx.fillStyle='#f90';ctx.beginPath();ctx.moveTo(s*0.8,0);ctx.lineTo(s*1.2,-s*0.2);ctx.lineTo(s*1.2,s*0.2);ctx.closePath();ctx.fill();
        break;
      case 2: // Rabbit
        ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,s*1.2,s*0.8,0,0,PI*2);ctx.fill();
        ctx.beginPath();ctx.ellipse(-s*0.5,-s,s*0.3,s,PI*0.2,0,PI*2);ctx.fill();
        ctx.beginPath();ctx.ellipse(s*0.5,-s,s*0.3,s,-PI*0.2,0,PI*2);ctx.fill();
        break;
      case 3: // Firefly
        const w=sin(t*.4)*.2;ctx.fillStyle=`rgba(255,105,180,${0.5+w*2})`;ctx.beginPath();ctx.arc(0,0,s,0,PI*2);ctx.fill();
        ctx.fillStyle='#444';ctx.fillRect(-s/2,-s/4,s,s/2);
        break;
      case 4: // Lookout
        ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,s,0,PI*2);ctx.fill();
        ctx.save();ctx.rotate(this.lookoutAngle);ctx.fillStyle='rgba(255,255,255,0.2)';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(this.alertRadius, -20);ctx.lineTo(this.alertRadius, 20);ctx.closePath();ctx.fill();ctx.restore();
        break;
      case 5: // Dashing
        ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-s,0);ctx.lineTo(s,s);ctx.lineTo(s,-s);ctx.closePath();ctx.fill();
        break;
    }
    ctx.restore();
  }
  getCaught(){
    this.caught=true;
    score+=this.points*combo;
    combo++;
    comboTimer=120; // 2 seconds
    catchSound();
    for(let i=0;i<10;i++){const a=i*PI/5,v=2+rnd()*2;particles.push(new Particle(this.x,this.y,cos(a)*v,sin(a)*v,this.color,40,2));}
    return true;
  }
  checkCaught(){const dx=this.x-cat.x,dy=this.y-cat.y,dist=sqrt(dx*dx+dy*dy);if(dist<30&&cat.pouncing){this.getCaught();}return false;}
}

// Cat physics and rendering
const updateCat=()=>{
  const dx=mouseX-cat.x,dy=mouseY-cat.y,dist=sqrt(dx*dx+dy*dy);
  cat.angle=atan2(dy,dx);
  
  cat.inBush=bushes.some(b=>b.contains(cat.x,cat.y));
  cat.isHiding=keys['Space']||cat.inBush;

  const inLight=lights.some(l=>l.illuminates(cat.x,cat.y));
  if(cat.isHiding)stealth=min(100,stealth+1.5);
  else if(inLight)stealth=max(0,stealth-1.5);
  else stealth=min(100,stealth+0.5);

  if(cat.dashCd>0)cat.dashCd--;
  if(cat.pouncing)cat.pouncing--;
  
  if(keys['ShiftLeft'] && cat.dashCd<=0&&stealth>=40){
    cat.dashing=12;
    cat.dashCd=180; // 3 seconds cooldown
    stealth-=40;
    cat.vx=cos(cat.angle)*30;
    cat.vy=sin(cat.angle)*30;
    dashSound();
  }

  if(cat.dashing>0){
    cat.dashing--;
    cat.vx*=.95;cat.vy*=.95;
    prey.forEach(p=>{if(!p.caught&&sqrt((p.x-cat.x)**2+(p.y-cat.y)**2)<30)p.getCaught();});
  } else {
    if(dist>5){
      const speed=cat.isHiding?0.5:1.4;
      cat.vx+=(dx/dist)*speed*.35;cat.vy+=(dy/dist)*speed*.35;
    }
    cat.vx*=.88;cat.vy*=.88;
  }
  
  cat.x+=cat.vx;cat.y+=cat.vy;

  // Edge wrapping
  if (cat.x < -15) cat.x = W + 15;
  if (cat.x > W + 15) cat.x = -15;
  if (cat.y < -15) cat.y = H + 15;
  if (cat.y > H + 15) cat.y = -15;
  
  cat.eyeGlow=sin(t*.1)*.3+.7;
};

const drawCat=()=>{
  ctx.save();
  ctx.translate(cat.x,cat.y);
  ctx.rotate(cat.angle);
  const scale = 1.2; // Increased cat scale
  
  // Shadow
  if(!cat.isHiding){
    ctx.fillStyle='rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(2,2,18*scale,12*scale,0,0,PI*2);
    ctx.fill();
  }
  
  // Body
  ctx.fillStyle=cat.isHiding?'rgba(20,20,20,0.6)':'#1a1a1a';
  ctx.beginPath();
  ctx.ellipse(0,0,(cat.pouncing?20:16)*scale,10*scale,0,0,PI*2);
  ctx.fill();
  
  // Head
  ctx.beginPath();
  ctx.arc(12*scale,0,8*scale,0,PI*2);
  ctx.fill();
  
  // Ears
  ctx.beginPath();
  ctx.moveTo(15*scale,-6*scale);ctx.lineTo(20*scale,-10*scale);ctx.lineTo(18*scale,-4*scale);ctx.closePath();
  ctx.moveTo(15*scale,6*scale);ctx.lineTo(20*scale,10*scale);ctx.lineTo(18*scale,4*scale);ctx.closePath();
  ctx.fill();
  
  // Eyes (glowing)
  ctx.fillStyle=`rgba(0,255,100,${cat.eyeGlow})`;
  ctx.beginPath();
  ctx.arc(16*scale,-2*scale,1*scale,0,PI*2);ctx.arc(16*scale,2*scale,1*scale,0,PI*2);
  ctx.fill();
  
  // Tail
  ctx.strokeStyle=cat.isHiding?'rgba(30,30,30,0.6)':'#2a2a2a';
  ctx.lineWidth=6*scale;ctx.lineCap='round';
  ctx.beginPath();
  ctx.arc(-12*scale,0,8*scale,PI*.7,PI*1.3);
  ctx.stroke();
  
  ctx.restore();
};

// Input handling
c.onmousemove=e=>{mouseX=e.clientX;mouseY=e.clientY;};
c.onclick=e=>{
  if(!cat.pouncing){
    cat.pouncing=15;
    pounceSound();
    for(let i=0;i<6;i++){particles.push(new Particle(cat.x,cat.y,(rnd()-.5)*8,(rnd()-.5)*8,'#444',30));}
  }
};
c.oncontextmenu=e=>{
  e.preventDefault();
};

onkeydown=e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault();};
onkeyup=e=>{keys[e.code]=false;};

const showModal=(title,buttonText)=>{
  modal.classList.remove('hidden');
  modalTitle.textContent=title;
  modalScore.textContent=`Score: ${score} | High Score: ${highScore}`;
  modalButton.textContent=buttonText;
}

modalButton.onclick=()=>{
  modal.classList.add('hidden');
  showLevelSelect();
}

const showLevelSelect=()=>{
  gameState='levelSelect';
  levelSelect.classList.remove('hidden');
  levelGrid.innerHTML='';
  for(let i=1;i<=levels.length;i++){
    const btn=document.createElement('button');
    btn.textContent=i;
    btn.className='level-button';
    if(i>maxLevelUnlocked){
      btn.classList.add('locked');
    } else {
      btn.onclick=()=>{
        level=i;
        score=0;
        lives=9;
        stealth=100;
        combo=1;
        initLevel();
        gameState='playing';
        levelSelect.classList.add('hidden');
      }
    }
    levelGrid.appendChild(btn);
  }
}

// Level management
const initLevel=()=>{
  const lvl=levels[min(level-1,levels.length-1)];
  document.body.style.background=lvl.bg;
  
  prey=[];
  for(let i=0;i<lvl.preyCount;i++){
    const type = lvl.preyTypes[floor(rnd()*lvl.preyTypes.length)];
    prey.push(new Prey(type));
  }
  
  lights=[];
  for(let i=0;i<lvl.lightCount;i++){
    const x=80+rnd()*(W-160);
    const y=80+rnd()*(H-160);
    lights.push(new Light(x,y,100+rnd()*60));
  }
  
  bushes=[];
  for(let i=0;i<lvl.bushCount;i++){
    let x,y,valid;
    do {
      x=80+rnd()*(W-160);
      y=80+rnd()*(H-160);
      valid = !lights.some(l => sqrt((x-l.x)**2 + (y-l.y)**2) < l.r * 0.7);
    } while(!valid);
    bushes.push(new Bush(x,y,35+rnd()*20));
  }
  
  document.getElementById('levelName').textContent=lvl.name;
};

// Game loop
const gameLoop=()=>{
  t++;
  
  if(gameState==='playing'){
    if(comboTimer>0)comboTimer--;
    else combo=1;

    updateCat();
  
    prey=prey.filter(p=>{
      if(!p.update())return false;
      p.checkCaught();
      return !p.caught;
    });
  
    particles=particles.filter(p=>p.update());
  }
  
  // Drawing logic (runs regardless of state)
  const gradient=ctx.createLinearGradient(0,0,0,H);
  gradient.addColorStop(0,levels[min(level-1,levels.length-1)].bg);
  gradient.addColorStop(1,'#000');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,W,H);
  
  ctx.fillStyle='rgba(255,255,255,0.6)';
  for(let i=0;i<60;i++){
    const x=(i*137.5)%W,y=(i*73.2)%H;
    const twinkle=sin(t*.02+i*1.5);
    if(twinkle>.3){
      ctx.globalAlpha=max(0,twinkle-0.3);
      ctx.beginPath();ctx.arc(x,y,1,0,PI*2);ctx.fill();
      ctx.globalAlpha=1;
    }
  }
  
  lights.forEach(l=>{l.update();l.draw();});
  bushes.forEach(b=>b.draw());
  prey.forEach(p=>p.draw());
  drawCat();
  particles.forEach(p=>p.draw());
  
  // UI updates
  document.getElementById('score').textContent=score;
  document.getElementById('level').textContent=level;
  document.getElementById('stealth').textContent=floor(stealth);
  document.getElementById('combo').textContent=`x${combo}`;
  
  const livesEl=document.getElementById('lives');
  livesEl.innerHTML='🐱'.repeat(lives);
  if(lives>6)livesEl.className='purring';
  
  // State checks
  if(gameState==='playing' && prey.length===0){
    if(level<levels.length){
      gameState='levelComplete';
      if(level+1 > maxLevelUnlocked){
        maxLevelUnlocked = level+1;
        localStorage.setItem('mlu',maxLevelUnlocked);
      }
      showModal('Level Complete!', 'Continue');
    } else {
      gameState='win';
      if(score>highScore){
        highScore=score;
        localStorage.setItem('hs',highScore);
        newHighScoreSound();
      }
      showModal('🏆 Shadow Master! 🏆', 'Play Again?');
    }
  }
  
  if(gameState==='playing' && (stealth<=0||lives<=0)){
    gameState='gameOver';
    if(score>highScore){
      highScore=score;
      localStorage.setItem('hs',highScore);
      newHighScoreSound();
    }
    showModal('Game Over', 'Restart');
  }
  
  requestAnimationFrame(gameLoop);
};

// Initialize
showLevelSelect();
requestAnimationFrame(gameLoop);