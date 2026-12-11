'use strict';
/* ================= ядро ================= */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const api=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(u);return r.json()};
const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('ru-RU');
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const D=Math.PI/180;
const TEAM={ferrari:'#e8002d',mercedes:'#27f4d2','red-bull':'#3671c6',mclaren:'#ff8000',williams:'#37bedd',alpine:'#ff87bc','aston-martin':'#229971',haas:'#b6babd','racing-bulls':'#6692ff',alphatauri:'#5e8faa','kick-sauber':'#52e252',sauber:'#52e252','alfa-romeo':'#a42134',renault:'#ffd800','toro-rosso':'#469bff','racing-point':'#f596c8','force-india':'#f596c8',lotus:'#ffb800','team-lotus':'#d8b100',brabham:'#2a8f4b',tyrrell:'#2f5fb3',benetton:'#00a0dd',jordan:'#f5d100','bmw-sauber':'#6fa6ff',brawn:'#c9f031',cooper:'#1f8f5a',maserati:'#c0392b',vanwall:'#2e7d32',matra:'#2b6cb0',ligier:'#3a7bd5',audi:'#bb0a30',cadillac:'#d4af37',minardi:'#222',arrows:'#ff8c00',march:'#7e57c2',other:'#555b6e'};
function tc(k){k=String(k||'').toLowerCase().trim().replace(/\s+/g,'-');if(TEAM[k])return TEAM[k];let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0;h%=360;const S=.68,L=.58,a=S*Math.min(L,1-L),f=n=>{const q=(n+h/30)%12,v=L-a*Math.max(-1,Math.min(q-3,9-q,1));return Math.round(255*v).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
const SHORT={'Andrea Kimi Antonelli':'Kimi Antonelli','Carlos Sainz Vázquez de Castro':'Carlos Sainz','Charles Marc Hervé Perceval Leclerc':'Charles Leclerc','Lewis Carl Davidson Hamilton':'Lewis Hamilton','Alexander Philippe Albon Ansusinha':'Alex Albon','Esteban José Jean-Pierre Ocon-Khelfane':'Esteban Ocon','Nicolas Hülkenberg':'Nico Hülkenberg','Fernando Alonso Díaz':'Fernando Alonso','Pierre Gasly':'Pierre Gasly'};
const sn=n=>{if(SHORT[n])return SHORT[n];let p=String(n).split(' ');if(/^Jr\.?$/i.test(p[p.length-1])&&p.length>2){p=[p[0],p[p.length-2]+' '+p[p.length-1]]}return p.length>2?p[0]+' '+p[p.length-1]:p.join(' ')};
function fit(cv){const d=Math.min(devicePixelRatio||1,2),r=cv.getBoundingClientRect();cv.width=Math.max(1,r.width*d);cv.height=Math.max(1,r.height*d);const x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);return{x,w:r.width,h:r.height}}
const hs=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ph=(w,h)=>({w,h});

/* болид сверху (смотрит вправо, длина ≈10 ед.) */
function drawCar(x,cx,cy,ang,s,col,dim){
  x.save();x.translate(cx,cy);x.rotate(ang);x.scale(s,s);
  if(dim)x.globalAlpha=.5;
  x.shadowColor=col;x.shadowBlur=dim?0:9;
  x.fillStyle='#0b0b0e';
  [[-4,-2.6,2,1.3],[-4,1.3,2,1.3],[2.1,-2.3,1.6,1],[2.1,1.3,1.6,1]].forEach(a=>x.fillRect(...a));
  x.fillRect(-5.2,-2.1,1,4.2);x.fillRect(4.4,-2.3,.9,4.6);
  x.fillStyle=dim?'#555':col;x.fillRect(-5.2,-.5,1,1);x.fillRect(4.6,-2.3,.5,4.6);
  x.beginPath();x.moveTo(5,0);x.lineTo(4.4,-.35);x.lineTo(2.2,-.6);x.lineTo(1,-1.25);x.lineTo(-1.2,-1.35);x.lineTo(-2.6,-.9);x.lineTo(-4.4,-.55);
  x.lineTo(-4.4,.55);x.lineTo(-2.6,.9);x.lineTo(-1.2,1.35);x.lineTo(1,1.25);x.lineTo(2.2,.6);x.lineTo(4.4,.35);x.closePath();
  x.fillStyle=dim?'#666':col;x.fill();x.shadowBlur=0;x.lineWidth=.12;x.strokeStyle='rgba(255,255,255,.4)';x.stroke();
  x.fillStyle='#0a0a0a';x.beginPath();x.ellipse(-.2,0,.95,.55,0,0,7);x.fill();
  x.fillStyle='#fff';x.beginPath();x.arc(-.2,0,.38,0,7);x.fill();
  x.restore();
}

/* ================= маршрутизация ================= */
const SEC={};let cur=null,last=performance.now();
async function go(name){
  if(!SEC[name])name='home';
  if(cur&&SEC[cur].hide)SEC[cur].hide();
  cur=name;
  $$('.sec').forEach(s=>s.classList.toggle('on',s.id===name));
  $$('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.s===name));
  if(location.hash!=='#'+name)history.replaceState(null,'','#'+name);
  const S=SEC[name];
  if(!S._i){if(!S._p)S._p=S.init().then(()=>{S._i=1}).catch(e=>console.error(name,e));await S._p}
  if(cur===name&&S.show)S.show();
  scrollTo({top:0});
}
function loop(now){
  const dt=Math.min(64,now-last);last=now;
  try{if(cur&&SEC[cur]&&SEC[cur]._i&&SEC[cur].tick)SEC[cur].tick(now,dt)}catch(e){console.error(e)}
  requestAnimationFrame(loop);
}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(cur&&SEC[cur]&&SEC[cur]._i&&SEC[cur].resize)SEC[cur].resize()},120)});

/* ================= СТАРТ ================= */
SEC.home={
  async init(){
    const o=await api('/api/overview'),k=o.kpi;this.o=o;
    $('#heroSub').textContent=`${k.seasons} сезонов на скорости данных`;
    const earth=k.km/40075;
    const defs=[['Гран-при',k.races,1250,'#e10600','за всю историю'],['Пилотов',k.drivers,900,'#00e5ff','выходили на старт'],['Команд',k.teams,200,'#ffd24a','конструкторов'],
      ['Сезонов',k.seasons,80,'#27f4d2','с 1950 года'],['Километров',k.km,7e6,'#ff8000',`≈ ${Math.round(earth)} кругов вокруг Земли`]];
    $('#kpis').innerHTML=defs.map(d=>`<div class="kpi"><canvas></canvas><div class="v">0</div><div class="l">${d[0]}</div><div class="s">${d[4]}</div></div>`).join('');
    this.k=$$('.kpi').map((el,i)=>{const cv=$('canvas',el);cv.width=cv.height=220;return{cv,v:$('.v',el),d:defs[i]}});
    const bars=(el,arr,col)=>{const m=arr[0].wins;el.innerHTML=arr.map(a=>`<div class="r"><span>${esc(a.name)}</span><div class="t"><i data-w="${a.wins/m*100}" style="background:${col(a)};box-shadow:0 0 14px ${col(a)}"></i></div><b>${a.wins}</b></div>`).join('')};
    bars($('#topD'),o.top_drivers,()=>'linear-gradient(90deg,#e10600,#ff7a00)');
    bars($('#topT'),o.top_teams,a=>tc(a.id));
    $$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
    const cv=$('#warp');this.mx=.5;cv.parentElement.onmousemove=e=>{const r=cv.getBoundingClientRect();this.mx=(e.clientX-r.left)/r.width;this.boost=1};
    this.boost=0;this.resize();
  },
  resize(){const f=fit($('#warp'));this.W=f;this.p=Array.from({length:150},()=>({x:Math.random()*f.w,y:Math.random()*f.h,z:.15+Math.random()*.85,c:Math.random()<.2?'#e10600':Math.random()<.2?'#00e5ff':'#fff'}))},
  show(){this.t0=performance.now();setTimeout(()=>$$('.hbars i').forEach(i=>i.style.width=i.dataset.w+'%'),150)},
  tick(now,dt){
    const{x,w,h}=this.W;x.clearRect(0,0,w,h);
    this.boost*=.97;const sp=(.9+this.boost*2.2)*dt*.9;
    for(const p of this.p){p.x+=sp*p.z*2.4;if(p.x>w+80){p.x=-80;p.y=Math.random()*h}
      const L=30+p.z*160*(1+this.boost);const g=x.createLinearGradient(p.x-L,0,p.x,0);g.addColorStop(0,'transparent');g.addColorStop(1,p.c);
      x.globalAlpha=.15+p.z*.6;x.strokeStyle=g;x.lineWidth=p.z*2;x.beginPath();x.moveTo(p.x-L,p.y);x.lineTo(p.x,p.y);x.stroke()}
    x.globalAlpha=1;
    const t=now/1000,s=Math.min(w/52,h/16),px=(this.mx-.5)*40;
    [[.6,.74,'#27f4d2',.55,.0],[.68,.27,'#3671c6',.6,.7],[.8,.52,'#e8002d',1,.3]].forEach(([fx,fy,c,k,ph])=>{
      const cx=w*fx+px*k+Math.sin(t*1.3+ph)*6,cy=h*fy+Math.sin(t*2+ph)*4;
      x.save();x.globalAlpha=.4*k;const g=x.createLinearGradient(cx-s*13,0,cx,0);g.addColorStop(0,'transparent');g.addColorStop(1,c);x.fillStyle=g;x.fillRect(cx-s*13,cy-s*.6,s*13,s*1.2);x.restore();
      drawCar(x,cx,cy,0,s*k,c)});
    const e=clamp((now-(this.t0||0))/1700,0,1),ee=1-Math.pow(1-e,3);
    this.k.forEach((o,i)=>{const f=clamp(ee*(.15+.85*o.d[1]/o.d[2]),0,.98);ring(o.cv,f,o.d[3]);o.v.textContent=fmt(o.d[1]*ee)})
  }
};
function ring(cv,f,col){const x=cv.getContext('2d');x.setTransform(2,0,0,2,0,0);x.clearRect(0,0,110,110);x.lineCap='round';
  const a0=Math.PI*.75,a1=Math.PI*2.25;x.lineWidth=7;x.strokeStyle='rgba(255,255,255,.07)';x.beginPath();x.arc(55,55,44,a0,a1);x.stroke();
  for(let i=0;i<=20;i++){const a=lerp(a0,a1,i/20),m=i%5===0;x.strokeStyle=i/20<=f?col:'rgba(255,255,255,.16)';x.lineWidth=m?2:1;x.beginPath();x.moveTo(55+Math.cos(a)*50,55+Math.sin(a)*50);x.lineTo(55+Math.cos(a)*(m?57:54),55+Math.sin(a)*(m?57:54));x.stroke()}
  x.strokeStyle=col;x.lineWidth=7;x.shadowColor=col;x.shadowBlur=12;x.beginPath();x.arc(55,55,44,a0,lerp(a0,a1,f));x.stroke();x.shadowBlur=0;
  const a=lerp(a0,a1,f);x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.moveTo(55,55);x.lineTo(55+Math.cos(a)*35,55+Math.sin(a)*35);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(55,55,4,0,7);x.fill()}

/* ================= ГОНКА ================= */
function genTrack(seed,w,h){
  const r=rng(hs(seed)),K=10+Math.floor(r()*4),P=[],el=1.5+r()*.6;
  for(let i=0;i<K;i++){const a=i/K*Math.PI*2,q=.55+r()*.6;P.push([Math.cos(a)*q*el,Math.sin(a)*q])}
  const S=[];
  for(let i=0;i<K;i++){const p0=P[(i+K-1)%K],p1=P[i],p2=P[(i+1)%K],p3=P[(i+2)%K];
    for(let s=0;s<40;s++){const t=s/40,t2=t*t,t3=t2*t;
      S.push([0,1].map(k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)))}}
  let mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;S.forEach(([a,b])=>{mnx=Math.min(mnx,a);mxx=Math.max(mxx,a);mny=Math.min(mny,b);mxy=Math.max(mxy,b)});
  const m=48,sc=Math.min((w-2*m)/(mxx-mnx),(h-2*m)/(mxy-mny)),ox=(w-(mxx-mnx)*sc)/2-mnx*sc,oy=(h-(mxy-mny)*sc)/2-mny*sc;
  const Q=S.map(([a,b])=>[a*sc+ox,b*sc+oy]),cum=[0];
  for(let i=1;i<=Q.length;i++){const a=Q[i-1],b=Q[i%Q.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
  const len=cum[Q.length],N=900,pts=[];let j=0;
  for(let i=0;i<N;i++){const d=i/N*len;while(cum[j+1]<d)j++;const f=(d-cum[j])/(cum[j+1]-cum[j]),a=Q[j],b=Q[(j+1)%Q.length];pts.push([lerp(a[0],b[0],f),lerp(a[1],b[1],f)])}
  return{pts,len,N};
}
const RS={playing:true,speed:2,t:0,cars:[],focus:null};
function trackAt(p,lane){
  const T=RS.tr,u=(((p%1)+1)%1)*T.N,i=Math.floor(u)%T.N,f=u-Math.floor(u),a=T.pts[i],b=T.pts[(i+1)%T.N],c=T.pts[(i+2)%T.N];
  const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),x=lerp(a[0],b[0],f),y=lerp(a[1],b[1],f);
  const na=Math.atan2(c[1]-b[1],c[0]-b[0]);let d=na-ang;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  const an=ang+d*f;return[x-Math.sin(an)*(lane||0),y+Math.cos(an)*(lane||0),an];
}
const pf=(c,t)=>{let p=c.dnf?-c.g+c.v*t:-c.g+(c.dist+c.g)*t/c.f;return c.dnf?Math.min(p,c.stopP):p};
SEC.race={
  async init(){
    const yrs=await api('/api/years');
    $('#rYear').innerHTML=yrs.map(y=>`<option>${y}</option>`).join('');
    $('#rYear').onchange=()=>this.cal(+$('#rYear').value,'last');
    $('#rRace').onchange=()=>this.load(+$('#rRace').value);
    $('#rPlay').onclick=()=>{if(RS.t>=RS.tEnd)RS.t=0;RS.playing=!RS.playing;$('#rPlay').textContent=RS.playing?'❚❚':'▶'};
    $$('#rSpeed button').forEach(b=>b.onclick=()=>{RS.speed=+b.dataset.v;$$('#rSpeed button').forEach(x=>x.classList.toggle('on',x===b))});
    $('#rScrub').oninput=e=>{RS.t=e.target.value/1000*RS.tEnd};
    $('#rRand').onclick=async()=>{const y=yrs[Math.floor(Math.random()*yrs.length)];$('#rYear').value=y;await this.cal(y,'rand')};
    $('#rYear').value=2021;await this.cal(2021,'last');
  },
  async open(id,year){$('#rYear').value=year;await this.cal(year,id)},
  async cal(y,pick){
    const c=await api('/api/calendar/'+y);if(!c.length)return;
    $('#rRace').innerHTML=c.map(r=>`<option value="${r.id}">R${r.round} · ${esc(r.cname)}${r.winner?' — '+esc(sn(r.winner)):''}</option>`).join('');
    const id=pick==='last'?c[c.length-1].id:pick==='rand'?c[Math.floor(Math.random()*c.length)].id:pick;
    $('#rRace').value=id;await this.load(id);
  },
  async load(id){
    const d=await api('/api/race/'+id),res=d.results,inf=d.info;RS.info=inf;
    const win=res.find(r=>r.pos===1)||res[0];
    const L=inf.laps||win.laps||60;
    const T=win.timeMillis||Math.min(...res.filter(r=>r.timeMillis).map(r=>r.timeMillis))||L*95000;
    RS.L=L;RS.T=T;RS.tEnd=T*1.03;RS.win=win;
    const mg=Math.max(0,...res.map(r=>r.grid||0));let extra=0;
    this.resize(true);const per=RS.tr.len;
    RS.cars=res.map((r,i)=>{
      const rn=rng(hs(r.driverId+id)),grid=r.grid>0?r.grid:mg+(++extra),g=grid*21/per,dnf=r.pos==null,v=(L/T)*(.9+rn()*.07);
      const c={r,i,abbr:r.abbr,name:sn(r.driver),col:tc(r.team),g,grid,dnf,lane:(i%2?1:-1)*5,stopP:(r.laps||0)+.25+rn()*.5,v};
      if(!dnf){c.dist=r.laps||L-(r.gapLaps||0);c.f=r.timeMillis||T*(1+.012*((L-c.dist)||1))}
      else{c.stopT=(c.stopP+g)/v;c.f=T*2}
      return c});
    $('#rBoard').style.height=RS.cars.length*26+'px';
    $('#rBoard').innerHTML=RS.cars.map((c,i)=>`<div class="row" data-i="${i}" style="transform:translateY(${i*26}px)"><b class="ps">${i+1}</b><i class="cl" style="background:${c.col}"></i><span class="ab">${esc(c.abbr)}</span><span class="nm">${esc(c.name)}</span><span class="gp"></span></div>`).join('');
    RS.rows=$$('#rBoard .row');RS.rows.forEach((el,i)=>el.onclick=()=>{RS.focus=RS.focus===i?null:i;RS.rows.forEach((e,j)=>e.classList.toggle('foc',RS.focus===j))});
    $('#rName').textContent=`${inf.year} · ${inf.name} · ${inf.cname} · ${inf.courseLength} км × ${L} кр.`;
    $('#rBanner').classList.remove('on');RS.t=0;RS.playing=true;RS.frame=0;$('#rPlay').textContent='❚❚';
  },
  resize(keep){
    const f=fit($('#rCv'));RS.W=f;const inf=RS.info;if(!inf)return;
    RS.tr=genTrack(inf.circuit,f.w,f.h);
    const oc=document.createElement('canvas'),d=Math.min(devicePixelRatio||1,2);oc.width=f.w*d;oc.height=f.h*d;const x=oc.getContext('2d');x.scale(d,d);
    const path=()=>{x.beginPath();RS.tr.pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath()};
    x.lineJoin='round';path();x.lineWidth=38;x.strokeStyle='rgba(0,229,255,.18)';x.shadowColor='#00e5ff';x.shadowBlur=26;x.stroke();x.shadowBlur=0;
    path();x.lineWidth=34;x.strokeStyle='#fff';x.setLineDash([8,8]);x.stroke();x.strokeStyle='#e10600';x.lineDashOffset=8;x.stroke();x.setLineDash([]);
    path();x.lineWidth=28;x.strokeStyle='#15171f';x.stroke();path();x.lineWidth=1;x.strokeStyle='rgba(255,255,255,.18)';x.setLineDash([10,12]);x.stroke();x.setLineDash([]);
    const[a,b,an]=(()=>{const p=RS.tr.pts;return[p[0][0],p[0][1],Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0])]})();
    x.save();x.translate(a,b);x.rotate(an);for(let i=0;i<7;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#fff':'#000';x.fillRect(j*4-4,i*4-14,4,4)}x.restore();
    RS.off=oc;
  },
  tick(now,dt){
    if(!RS.cars.length||!RS.off)return;
    if(RS.playing){RS.t+=dt*RS.speed*(RS.tEnd/100000);if(RS.t>=RS.tEnd){RS.t=RS.tEnd;RS.playing=false;$('#rPlay').textContent='▶'}}
    const t=RS.t,{x,w,h}=RS.W,end=t>=RS.tEnd-1;
    x.clearRect(0,0,w,h);x.drawImage(RS.off,0,0,w,h);
    const arr=RS.cars.map(c=>{c.p=pf(c,t);const cap=c.dnf?c.p:Math.min(c.p,c.dist);c.key=cap-(c.f||0)*1e-11;c.out=c.dnf&&t>=c.stopT;return c});
    const ord=[...arr].sort((a,b)=>b.key-a.key),lead=ord[0].key;
    if(end)ord.sort((a,b)=>a.r.ord-b.r.ord);
    // трассировка + болиды (лидер сверху)
    [...ord].reverse().forEach(c=>{
      if(!c.out&&t<RS.tEnd*.999)for(let k=1;k<=9;k++){const A=trackAt(pf(c,t-(k-1)*.009*RS.T/RS.L),c.lane),B=trackAt(pf(c,t-k*.009*RS.T/RS.L),c.lane);x.strokeStyle=c.col;x.globalAlpha=.55*(1-k/10);x.lineWidth=3.5;x.beginPath();x.moveTo(A[0],A[1]);x.lineTo(B[0],B[1]);x.stroke()}
      x.globalAlpha=1;const[px,py,an]=trackAt(c.p,c.lane);drawCar(x,px,py,an,1.9,c.col,c.out);
      if(c.out){x.fillStyle='#ff3b30';x.font='700 11px sans-serif';x.fillText('✕',px-4,py-9)}
      c._x=px;c._y=py});
    ord.slice(0,3).forEach((c,i)=>{x.fillStyle=['#ffd24a','#cfd3e4','#d08a4a'][i];x.font='800 11px sans-serif';x.fillText(c.abbr,c._x+9,c._y-8)});
    if(RS.focus!=null){const c=RS.cars[RS.focus];x.strokeStyle='#00e5ff';x.lineWidth=2;x.beginPath();x.arc(c._x,c._y,15+Math.sin(now/120)*2,0,7);x.stroke();x.fillStyle='#00e5ff';x.font='800 12px sans-serif';x.fillText(c.abbr,c._x+17,c._y-14)}
    // центр: лидер
    x.fillStyle='rgba(255,255,255,.05)';x.font='900 italic 64px sans-serif';x.textAlign='center';x.fillText(RS.info.cname.toUpperCase(),w/2,h/2+12);x.textAlign='left';
    // табло
    const lap=clamp(Math.floor(Math.max(0,lead))+1,1,RS.L),lt=RS.T/RS.L/1000;
    $('#rLap').textContent=end?'ФИНИШ':`ЛАП ${lap}/${RS.L}`;
    ord.forEach((c,rank)=>{const el=RS.rows[c.i];if(c._rk!==rank){c._rk=rank;el.style.transform=`translateY(${rank*26}px)`;el.firstChild.textContent=rank+1}
      el.classList.toggle('out',c.out||(end&&c.dnf));
      if(RS.frame%5===0){let s;
        if(end)s=c.dnf?'DNF':rank===0?'ПОБЕДА':c.r.gapMillis?'+'+(c.r.gapMillis/1000).toFixed(1):c.r.gapLaps?`+${c.r.gapLaps} КР`:'';
        else if(c.out)s='DNF';else if(rank===0)s='ЛИДЕР';else{const d=(lead-c.key)*lt;s=lead-c.key>=1?`+${Math.floor(lead-c.key)} КР`:'+'+d.toFixed(1)}
        el.lastChild.textContent=s;el.lastChild.title=c.dnf?(c.r.reason||''):''}});
    RS.frame++;
    $('#rScrub').value=t/RS.tEnd*1000;
    const b=$('#rBanner');if(end){const w0=ord[0];b.style.color=w0.col;b.textContent=`🏁 ${w0.name} · ${w0.r.tname}`;b.classList.add('on')}else b.classList.remove('on');
  }
};

/* ================= ГЛОБУС ================= */
function landDots(geo){
  const polys=[];
  for(const f of geo.features){const g=f.geometry;if(!g)continue;const parts=g.type==='Polygon'?[g.coordinates]:g.coordinates;
    for(const p of parts){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[lo,la]of p[0]){a=Math.min(a,lo);c=Math.max(c,lo);b=Math.min(b,la);d=Math.max(d,la)}polys.push({r:p[0],b:[a,b,c,d]})}}
  const inside=(lo,la,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>la)!==(yj>la)&&lo<(xj-xi)*(la-yi)/(yj-yi)+xi)c=!c}return c};
  const out=[];
  for(let la=-58;la<=82;la+=2){const st=2.2/Math.max(.2,Math.cos(la*D));
    for(let lo=-180;lo<180;lo+=st){for(const p of polys){if(lo<p.b[0]||lo>p.b[2]||la<p.b[1]||la>p.b[3])continue;if(inside(lo,la,p.r)){out.push([Math.sin(la*D),Math.cos(la*D),lo*D]);break}}}}
  return out;
}
const nice=s=>String(s||'').split('-').map(w=>w[0]?w[0].toUpperCase()+w.slice(1):w).join(' ');
SEC.globe={
  lon:25,lat:28,vx:0,zoom:1,idle:0,target:null,sel:null,cal:[],arcs:[],hit:[],
  async init(){
    const[cs,yrs,geo]=await Promise.all([api('/api/circuits'),api('/api/years'),api('/static/world.json')]);
    this.cs=cs;this.dots=landDots(geo);
    $('#gYear').innerHTML=yrs.map(y=>`<option>${y}</option>`).join('');$('#gYear').value=2025;
    $('#gPick').innerHTML='<option value="">— выбрать трассу —</option>'+[...cs].sort((a,b)=>a.name.localeCompare(b.name)).map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
    $('#gYear').onchange=()=>this.setCal(+$('#gYear').value);$('#gPick').onchange=e=>e.target.value&&this.pick(e.target.value);
    const cv=$('#gCv');let dn=null,mv=0;
    cv.onpointerdown=e=>{dn=[e.clientX,e.clientY];mv=0;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';this.target=null};
    cv.onpointermove=e=>{
      if(dn){const dx=e.clientX-dn[0],dy=e.clientY-dn[1];mv+=Math.abs(dx)+Math.abs(dy);dn=[e.clientX,e.clientY];this.lon-=dx*.3/this.zoom;this.lat=clamp(this.lat+dy*.3/this.zoom,-80,80);this.vx=-dx*.3/this.zoom;this.idle=performance.now()}
      const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;
      const h=this.hit.find(o=>Math.hypot(o.x-mx,o.y-my)<o.r+5),tip=$('#gTip');
      if(h&&!dn){tip.style.display='block';tip.style.left=mx+14+'px';tip.style.top=my+14+'px';tip.innerHTML=`<b>${esc(h.c.name)}</b><br>${nice(h.c.country)}<br>Гран-при: ${h.c.n} · ${h.c.y0}–${h.c.y1}`;cv.style.cursor='pointer'}else{tip.style.display='none';if(!dn)cv.style.cursor='grab'}
    };
    cv.onpointerup=e=>{cv.style.cursor='grab';if(dn&&mv<5){const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,h=this.hit.find(o=>Math.hypot(o.x-mx,o.y-my)<o.r+6);if(h)this.pick(h.c.id)}dn=null};
    cv.onwheel=e=>{e.preventDefault();this.zoom=clamp(this.zoom*(e.deltaY<0?1.1:.9),.7,2.2)};
    this.resize();await this.setCal(2025);this.side();
  },
  resize(){this.W=fit($('#gCv'))},
  async setCal(y){
    this.cal=await api('/api/calendar/'+y);this.arcs=[];let km=0;
    const vec=(la,lo)=>[Math.cos(la*D)*Math.cos(lo*D),Math.cos(la*D)*Math.sin(lo*D),Math.sin(la*D)];
    for(let i=0;i+1<this.cal.length;i++){
      const A=this.cal[i],B=this.cal[i+1],a=vec(A.lat,A.lon),b=vec(B.lat,B.lon),om=Math.acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1));km+=om*6371;
      const pts=[];for(let k=0;k<=36;k++){const t=k/36,s=Math.sin(om)||1e-6,v=a.map((_,j)=>(Math.sin((1-t)*om)*a[j]+Math.sin(t*om)*b[j])/s);
        pts.push([Math.asin(clamp(v[2],-1,1))/D,Math.atan2(v[1],v[0])/D,1+Math.min(.13,om*.1)*Math.sin(Math.PI*t)])}
      this.arcs.push(pts)}
    $('#gInfo').textContent=`${this.cal.length} этапов · логистика ≈ ${fmt(km)} км`;this.calIds=new Set(this.cal.map(c=>c.circuit));
  },
  side(){
    const top=[...this.cs].sort((a,b)=>b.n-a.n).slice(0,12);
    $('#gSide').innerHTML=`<h3>Трассы мира</h3><p class="sub" style="color:var(--mut);font-size:13px;line-height:1.5;margin-bottom:12px">Вращайте глобус мышью, колесо — масштаб. Золотые точки — этапы выбранного сезона, по дугам «летит» маршрут команд. Нажмите на трассу — откроется её история.</p><h4>Самые частые Гран-при</h4>`+
      top.map(c=>`<div class="li" style="cursor:pointer" data-c="${c.id}"><span>${esc(c.name)}</span><b>${c.n}</b></div>`).join('');
    $$('#gSide [data-c]').forEach(e=>e.onclick=()=>this.pick(e.dataset.c));
  },
  async pick(id){
    const c=this.cs.find(o=>o.id===id);if(!c)return;this.sel=id;this.target=[c.lon,clamp(c.lat*.8,-60,60)];$('#gPick').value=id;
    const d=await api('/api/circuit/'+id),i=d.info,mx=d.win_drivers[0]?.wins||1;
    $('#gSide').innerHTML=`<h2>${esc(i.name)}</h2><div class="sub">${esc(i.fullName)} · ${nice(i.country)}</div>
      <div class="mini"><div><b>${d.n}</b><small>Гран-при</small></div><div><b>${i.length}</b><small>км круг</small></div><div><b>${i.turns}</b><small>поворотов</small></div></div>
      <h4>Лидеры по победам</h4>`+d.win_drivers.map(w=>`<div class="rk" style="grid-template-columns:120px 1fr 26px"><span>${esc(sn(w.name))}</span><div class="t"><i style="background:linear-gradient(90deg,#e10600,#ff7a00);width:${w.wins/mx*100}%"></i></div><b>${w.wins}</b></div>`).join('')+
      `<h4 style="margin-top:14px">Команды</h4>`+d.win_teams.map(w=>`<div class="li"><span><i style="background:${tc(w.id)}"></i>${esc(w.name)}</span><b>${w.wins}</b></div>`).join('')+
      `<h4 style="margin-top:14px">Последние победители</h4>`+d.last.map(w=>`<div class="li"><span>${w.year}</span><span><i style="background:${tc(w.team)}"></i>${esc(sn(w.winner||'—'))}</span></div>`).join('')+
      `<button id="gOpen" style="margin-top:14px;width:100%">▶ Реплей: гонка ${d.last[0].year}</button>`;
    $$('#gSide .t i').forEach(e=>{const w=e.style.width;e.style.width=0;requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.width=w}))});
    $('#gOpen').onclick=async()=>{await go('race');await SEC.race.open(d.last[0].id,d.last[0].year)};
  },
  tick(now,dt){
    if(this.target){const d=((this.target[0]-this.lon+540)%360)-180;this.lon+=d*.08;this.lat+=(this.target[1]-this.lat)*.08;if(Math.abs(d)<.2&&Math.abs(this.target[1]-this.lat)<.2)this.target=null}
    else if(Math.abs(this.vx)>.02){this.lon+=this.vx;this.vx*=.95}
    else if(now-this.idle>3500)this.lon+=dt*.011;
    this.lon=((this.lon+540)%360)-180;this.draw(now);
  },
  draw(now){
    const{x,w,h}=this.W,cx=w/2,cy=h/2,R=Math.min(w,h)*.42*this.zoom,l0=this.lon*D,f0=this.lat*D,s0=Math.sin(f0),c0=Math.cos(f0);
    const P=(la,lo,e=1)=>{const f=la*D,dl=lo*D-l0,cf=Math.cos(f),cd=Math.cos(dl);return[cx+R*e*cf*Math.sin(dl),cy-R*e*(c0*Math.sin(f)-s0*cf*cd),s0*Math.sin(f)+c0*cf*cd]};
    x.clearRect(0,0,w,h);
    let g=x.createRadialGradient(cx,cy,R*.92,cx,cy,R*1.28);g.addColorStop(0,'rgba(0,229,255,.28)');g.addColorStop(1,'rgba(0,229,255,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,R*1.28,0,7);x.fill();
    g=x.createRadialGradient(cx-R*.35,cy-R*.4,R*.1,cx,cy,R);g.addColorStop(0,'#17233f');g.addColorStop(1,'#04060c');x.fillStyle=g;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();
    x.strokeStyle='rgba(0,229,255,.55)';x.lineWidth=1.5;x.stroke();
    x.fillStyle='#69dcff';
    for(const[sp,cp,la]of this.dots){const dl=la-l0,cd=Math.cos(dl),z=s0*sp+c0*cp*cd;if(z<=0)continue;x.globalAlpha=.14+.7*z;x.fillRect(cx+R*cp*Math.sin(dl)-1.1,cy-R*(c0*sp-s0*cp*cd)-1.1,2.2,2.2)}
    x.globalAlpha=1;x.strokeStyle='rgba(0,229,255,.1)';x.lineWidth=1;
    const line=pts=>{x.beginPath();let on=false;for(const p of pts){if(p[2]>0.01){on?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]);on=true}else on=false}x.stroke()};
    for(let lo=-180;lo<180;lo+=30){const a=[];for(let la=-85;la<=85;la+=5)a.push(P(la,lo));line(a)}
    for(let la=-60;la<=60;la+=30){const a=[];for(let lo=-180;lo<=180;lo+=5)a.push(P(la,lo));line(a)}
    // маршрут сезона
    const A=this.arcs;
    if(A.length){const prog=(now/1000*.05)%1*A.length,ci=Math.floor(prog),cf=prog-ci;
      A.forEach((arc,i)=>{const pp=arc.map(q=>P(q[0],q[1],q[2]));x.lineWidth=1.2;x.strokeStyle='rgba(255,210,74,.18)';line(pp);
        const upto=i<ci?pp.length:i===ci?Math.floor(cf*pp.length):0;if(upto>1){x.lineWidth=2.2;x.strokeStyle='rgba(255,210,74,.9)';x.shadowColor='#ffd24a';x.shadowBlur=10;line(pp.slice(0,upto));x.shadowBlur=0}});
      const arc=A[ci],hp=arc&&arc[Math.min(arc.length-1,Math.floor(cf*arc.length))];
      if(hp){const p=P(hp[0],hp[1],hp[2]);if(p[2]>0){x.fillStyle='#fff';x.shadowColor='#ffd24a';x.shadowBlur=18;x.beginPath();x.arc(p[0],p[1],3.5,0,7);x.fill();x.shadowBlur=0}}}
    // трассы
    this.hit=[];
    for(const c of this.cs){const p=P(c.lat,c.lon);if(p[2]<.03)continue;const r=(2.6+Math.sqrt(c.n)*.75)*Math.min(1.4,this.zoom),inCal=this.calIds&&this.calIds.has(c.id),col=inCal?'#ffd24a':'#ff2a1f';
      x.fillStyle=col;x.shadowColor=col;x.shadowBlur=14;x.beginPath();x.arc(p[0],p[1],r,0,7);x.fill();x.shadowBlur=0;x.fillStyle='#fff';x.beginPath();x.arc(p[0],p[1],r*.35,0,7);x.fill();
      if(c.id===this.sel){const k=(now/900)%1;x.strokeStyle='#00e5ff';x.globalAlpha=1-k;x.lineWidth=2;x.beginPath();x.arc(p[0],p[1],r+4+k*22,0,7);x.stroke();x.globalAlpha=1}
      this.hit.push({x:p[0],y:p[1],r,c})}
  }
};

/* ================= ДИНАСТИИ ================= */
const smooth=(x,pts,rev)=>{const p=rev?[...pts].reverse():pts;p.forEach((q,i)=>{if(i===0)rev?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);else{const a=p[i-1];x.quadraticCurveTo(a[0],a[1],(a[0]+q[0])/2,(a[1]+q[1])/2)}});x.lineTo(p[p.length-1][0],p[p.length-1][1])};
SEC.dyn={
  rev:0,hl:null,hov:null,bPlay:true,yi:0,ypos:{},maxv:1,
  async init(){
    this.d=await api('/api/dynasty');
    $('#sLeg').innerHTML=this.d.teams.map(t=>`<span data-id="${t.id}"><i style="background:${tc(t.id)}"></i>${esc(t.name)}</span>`).join('');
    $$('#sLeg span').forEach(s=>s.onclick=()=>{this.hl=this.hl===s.dataset.id?null:s.dataset.id;$$('#sLeg span').forEach(o=>o.classList.toggle('off',this.hl&&o.dataset.id!==this.hl));this.rev=1;this.drawS()});
    const cv=$('#sCv');
    cv.onmousemove=e=>{const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,L=this.lay;if(!L)return;
      const n=this.d.years.length,i=clamp(Math.round((mx-this.pl)/this.pw*(n-1)),0,n-1),l=L.find(o=>my>=o.top[i][1]&&my<=o.bot[i][1]&&o.t.v[i]>0);
      this.hov=l?{i,id:l.t.id}:null;const tip=$('#sTip');
      if(l){tip.style.display='block';tip.style.left=Math.min(mx+14,r.width-240)+'px';tip.style.top=my+60+'px';tip.innerHTML=`<b>${this.d.years[i]}</b> · ${esc(l.t.name)}<br>${l.t.v[i]} побед(ы) из ${this.tot[i]} гонок`}else tip.style.display='none';this.drawS()};
    cv.onmouseleave=()=>{this.hov=null;$('#sTip').style.display='none';this.drawS()};
    $('#bMetric').onchange=()=>this.loadBar();$('#bPlay').onclick=()=>{if(this.yi>=this.ys.length-1)this.yi=0;this.bPlay=!this.bPlay;$('#bPlay').textContent=this.bPlay?'❚❚':'▶'};
    $('#bYear').oninput=e=>{this.yi=+e.target.value;this.bPlay=false;$('#bPlay').textContent='▶'};
    this.resize();await this.loadBar();
  },
  async loadBar(){this.cum=await api('/api/cumulative?metric='+$('#bMetric').value);this.ys=Object.keys(this.cum).map(Number).sort((a,b)=>a-b);$('#bYear').max=this.ys.length-1;this.yi=0;this.ypos={};this.bPlay=true;$('#bPlay').textContent='❚❚'},
  resize(){this.SW=fit($('#sCv'));this.BW=fit($('#bCv'));this.drawS()},
  show(){this.rev=0},
  drawS(){
    if(!this.SW||!this.d)return;const{x,w,h}=this.SW,d=this.d,n=d.years.length;
    const pl=this.pl=38,pr=14,pt=10,pb=26,W=this.pw=w-pl-pr,H=h-pt-pb;
    const tot=this.tot=d.years.map((_,i)=>d.teams.reduce((s,t)=>s+t.v[i],0)),mx=Math.max(...tot),sc=H/mx*.97,cy=pt+H/2,X=i=>pl+W*i/(n-1);
    const acc=tot.map(t=>-t/2);this.lay=d.teams.map(t=>{const top=[],bot=[];d.years.forEach((_,i)=>{const y0=acc[i],y1=y0+t.v[i];top.push([X(i),cy+y0*sc]);bot.push([X(i),cy+y1*sc]);acc[i]=y1});return{t,top,bot}});
    x.clearRect(0,0,w,h);x.save();x.beginPath();x.rect(0,0,w*ease(clamp(this.rev,0,1)),h);x.clip();
    const act=this.hl||(this.hov&&this.hov.id);
    this.lay.forEach(l=>{x.beginPath();smooth(x,l.top);smooth(x,l.bot,true);x.closePath();const c=tc(l.t.id),dim=act&&act!==l.t.id;
      x.globalAlpha=dim?.16:.92;x.fillStyle=c;x.fill();x.globalAlpha=dim?.1:.6;x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=.8;x.stroke()});
    x.globalAlpha=1;x.font='800 12px sans-serif';x.textAlign='center';
    this.lay.forEach(l=>{let bi=0,bt=0;l.t.v.forEach((v,i)=>{const t=l.bot[i][1]-l.top[i][1];if(t>bt){bt=t;bi=i}});
      if(bt>20&&(!act||act===l.t.id)){x.fillStyle='#fff';x.shadowColor='#000';x.shadowBlur=6;x.fillText(l.t.name,clamp(X(bi),50,w-50),(l.top[bi][1]+l.bot[bi][1])/2+4);x.shadowBlur=0}});
    x.restore();x.fillStyle='#8a90a6';x.font='11px sans-serif';
    d.years.forEach((y,i)=>{if(y%10===0){x.fillText(y,X(i),h-8);x.fillStyle='rgba(255,255,255,.06)';x.fillRect(X(i),pt,1,H);x.fillStyle='#8a90a6'}});
    if(this.hov){x.fillStyle='rgba(255,255,255,.5)';x.fillRect(X(this.hov.i)-.5,pt,1,H)}x.textAlign='left';
  },
  tick(now,dt){
    if(this.rev<1){this.rev+=dt/1700;this.drawS()}
    if(!this.ys)return;
    if(this.bPlay){this.yi=Math.min(this.ys.length-1,this.yi+dt/520);if(this.yi>=this.ys.length-1){this.bPlay=false;$('#bPlay').textContent='▶'}$('#bYear').value=this.yi}
    this.drawB();
  },
  drawB(){
    const{x,w,h}=this.BW,n=this.ys.length,i=Math.floor(this.yi),f=ease(this.yi-i),A=this.cum[this.ys[i]],B=this.cum[this.ys[Math.min(i+1,n-1)]];
    const mA=new Map(A.map(a=>[a.id,a])),mB=new Map(B.map(a=>[a.id,a])),minA=A[A.length-1].v*.9,minB=B[B.length-1].v*.9,rows=[];
    new Set([...mA.keys(),...mB.keys()]).forEach(id=>{const a=mA.get(id),b=mB.get(id);rows.push({id,name:(b||a).name,team:(b||a).team,v:lerp(a?a.v:minA,b?b.v:minB,f)})});
    rows.sort((p,q)=>q.v-p.v);
    this.maxv=lerp(this.maxv,rows[0].v*1.04,.12);
    const x0=175,x1=w-84,rh=(h-24)/12;x.clearRect(0,0,w,h);
    x.fillStyle='rgba(255,255,255,.07)';x.font='900 italic '+Math.min(150,h*.3)+'px sans-serif';x.textAlign='right';x.fillText(this.ys[Math.round(this.yi)],w-16,h-18);
    rows.forEach((r,k)=>{const cy=this.ypos[r.id]=this.ypos[r.id]==null?12.5:lerp(this.ypos[r.id],k,.16);if(cy>12.6)return;
      const y=8+cy*rh,bh=rh*.74,len=Math.max(6,r.v/this.maxv*(x1-x0)),c=tc(r.team);
      const gr=x.createLinearGradient(x0,0,x0+len,0);gr.addColorStop(0,c+'55');gr.addColorStop(1,c);
      x.fillStyle=gr;x.shadowColor=c;x.shadowBlur=k===0?18:6;x.beginPath();x.moveTo(x0+8,y);x.lineTo(x0+len+8,y);x.lineTo(x0+len,y+bh);x.lineTo(x0,y+bh);x.closePath();x.fill();x.shadowBlur=0;
      x.fillStyle='#fff';x.font='700 13px sans-serif';x.textAlign='right';x.fillText(sn(r.name),x0-10,y+bh*.66);
      x.textAlign='left';x.font='900 italic 15px sans-serif';x.fillText(Math.round(r.v),x0+len+16,y+bh*.68)});
    x.textAlign='left';
  }
};

/* ================= ДУЭЛЬ ================= */
const AX=[['win','Победы'],['pod','Подиумы'],['pole','Поулы'],['fl','Быстр. круги'],['fin','Финиши'],['exp','Опыт']];
SEC.duel={
  async init(){
    const ds=await api('/api/drivers');this.nm=new Map(ds.map(d=>[d.name.toLowerCase(),d]));this.byId=new Map(ds.map(d=>[d.id,d]));
    $('#dl').innerHTML=ds.map(d=>`<option value="${esc(d.name)}">${d.wins} поб. · ${d.y0}–${d.y1}</option>`).join('');
    const pre=[['Хэмилтон — Ферстаппен','lewis-hamilton','max-verstappen'],['Сенна — Прост','ayrton-senna','alain-prost'],['Шумахер — Хэмилтон','michael-schumacher','lewis-hamilton'],['Алонсо — Феттель','fernando-alonso','sebastian-vettel'],['Фанхио — Мосс','juan-manuel-fangio','stirling-moss']];
    $('#chips').innerHTML=pre.map((p,i)=>`<button data-i="${i}">${p[0]}</button>`).join('');
    $$('#chips button').forEach(b=>b.onclick=()=>{const p=pre[b.dataset.i];this.set(p[1],p[2])});
    const ch=()=>{const a=this.nm.get($('#dA').value.toLowerCase()),b=this.nm.get($('#dB').value.toLowerCase());if(a&&b&&a.id!==b.id)this.run(a.id,b.id)};
    $('#dA').onchange=ch;$('#dB').onchange=ch;this.resize(true);this.set('lewis-hamilton','max-verstappen');
  },
  set(a,b){const A=this.byId.get(a),B=this.byId.get(b);if(!A||!B)return;$('#dA').value=A.name;$('#dB').value=B.name;this.run(a,b)},
  async run(a,b){
    const r=await api(`/api/compare?a=${a}&b=${b}`);this.r=r;
    this.ca=tc(r.a.team);this.cb=r.a.team===r.b.team?'#00e5ff':tc(r.b.team);this.t0=performance.now();
    const sa=r.a.stats,sb=r.b.stats;
    const rows=[['Старты',sa.starts,sb.starts],['Победы',sa.wins,sb.wins],['Подиумы',sa.podiums,sb.podiums],['Поулы',sa.poles,sb.poles],['Быстрые круги',sa.fl,sb.fl],['Очки',sa.pts,sb.pts],['Титулы',r.a.info.titles||0,r.b.info.titles||0],['Ср. старт (меньше лучше)',sa.avg_grid,sb.avg_grid,1],['Ср. финиш (меньше лучше)',sa.avg_pos,sb.avg_pos,1]];
    $('#dStats').innerHTML=`<h3>${esc(sn(r.a.info.name))} <span style="color:var(--red)">vs</span> ${esc(sn(r.b.info.name))}</h3>`+rows.map(([l,p,q,inv])=>{
      p=+p||0;q=+q||0;let pa=p+q?p/(p+q)*100:50;if(inv)pa=100-pa;const f=v=>inv?v.toFixed(1):fmt(v);
      return`<div class="srow"><span class="a" style="color:${this.ca}">${f(p)}</span><div><span class="m">${l}</span><div class="tr"><i style="width:${pa}%;background:${this.ca};box-shadow:0 0 10px ${this.ca}"></i><i style="width:${100-pa}%;background:${this.cb};box-shadow:0 0 10px ${this.cb}"></i></div></div><span class="b" style="color:${this.cb}">${f(q)}</span></div>`}).join('');
    const h=r.h2h,tt=(h.a_ahead||0)+(h.b_ahead||0)||1;
    $('#dH2H').innerHTML=`<h3>Очные дуэли</h3><div class="h2h"><div class="big"><span style="color:${this.ca}">${h.a_ahead||0}</span> : <span style="color:${this.cb}">${h.b_ahead||0}</span></div><div class="bt"><i style="width:${(h.a_ahead||0)/tt*100}%;background:${this.ca}"></i><i style="width:${(h.b_ahead||0)/tt*100}%;background:${this.cb}"></i></div><p>Кто финишировал выше в общих гонках (${h.together||0} совместных стартов).</p>${h.together?'':'<p>Эти пилоты никогда не стартовали в одной гонке — сравнение по эпохам.</p>'}</div>`;
    $('#dLeg').innerHTML=`<span><i style="background:${this.ca}"></i>${esc(sn(r.a.info.name))}</span><span><i style="background:${this.cb}"></i>${esc(sn(r.b.info.name))}</span>`;
    this.line();
  },
  resize(first){this.RW=fit($('#dRadar'));this.t0=performance.now();if(!first)this.line()},
  tick(now){if(!this.r)return;const p=clamp((now-this.t0)/1100,0,1);if(p<1||this._lp!==1){this._lp=p;this.radar(ease(p))}},
  radar(k){
    const{x,w,h}=this.RW,r=this.r,cx=w/2,cy=h/2+6,R=Math.min(w,h)*.34;x.clearRect(0,0,w,h);
    const pt=(i,v)=>{const a=-Math.PI/2+i*Math.PI*2/6;return[cx+Math.cos(a)*R*v,cy+Math.sin(a)*R*v]};
    x.strokeStyle='rgba(255,255,255,.1)';x.lineWidth=1;
    for(let s=1;s<=4;s++){x.beginPath();AX.forEach((_,i)=>{const p=pt(i,s/4);i?x.lineTo(...p):x.moveTo(...p)});x.closePath();x.stroke()}
    AX.forEach((a,i)=>{const p=pt(i,1),q=pt(i,1.17);x.beginPath();x.moveTo(cx,cy);x.lineTo(...p);x.stroke();x.fillStyle='#aab';x.font='700 12px sans-serif';x.textAlign='center';x.fillText(a[1],q[0],q[1]+4)});
    const sc=r.scale,val=o=>AX.map(([k])=>clamp(k==='fin'?(o.radar.fin-.5)/.5:o.radar[k]/sc[k],0,1));
    [[r.a,this.ca],[r.b,this.cb]].forEach(([o,c])=>{const v=val(o);x.beginPath();v.forEach((q,i)=>{const p=pt(i,Math.max(.03,q*k));i?x.lineTo(...p):x.moveTo(...p)});x.closePath();
      x.fillStyle=c+'33';x.fill();x.strokeStyle=c;x.lineWidth=2.5;x.shadowColor=c;x.shadowBlur=14;x.stroke();x.shadowBlur=0;
      v.forEach((q,i)=>{const p=pt(i,Math.max(.03,q*k));x.fillStyle=c;x.beginPath();x.arc(p[0],p[1],3.5,0,7);x.fill()})});
    x.textAlign='left';
  },
  line(){
    if(!this.r)return;const{x,w,h}=fit($('#dLine')),r=this.r,pl=40,pb=24,pt=10,pr=14;
    const all=[...r.a.years,...r.b.years],y0=Math.min(...all.map(o=>o.year)),y1=Math.max(...all.map(o=>o.year)),my=Math.max(10,...all.map(o=>o.pts));
    const X=y=>pl+(y-y0)/Math.max(1,y1-y0)*(w-pl-pr),Y=v=>pt+(1-v/my)*(h-pt-pb);
    x.clearRect(0,0,w,h);x.font='11px sans-serif';x.fillStyle='#8a90a6';x.strokeStyle='rgba(255,255,255,.07)';
    for(let i=0;i<=4;i++){const v=my*i/4;x.beginPath();x.moveTo(pl,Y(v));x.lineTo(w-pr,Y(v));x.stroke();x.fillText(Math.round(v),4,Y(v)+4)}
    for(let y=Math.ceil(y0/5)*5;y<=y1;y+=5)x.fillText(y,X(y)-12,h-6);
    [[r.a,this.ca],[r.b,this.cb]].forEach(([o,c])=>{const pts=o.years.map(q=>[X(q.year),Y(q.pts)]);if(!pts.length)return;
      const g=x.createLinearGradient(0,pt,0,h);g.addColorStop(0,c+'55');g.addColorStop(1,c+'00');
      x.beginPath();x.moveTo(pts[0][0],h-pb);pts.forEach(p=>x.lineTo(...p));x.lineTo(pts[pts.length-1][0],h-pb);x.fillStyle=g;x.fill();
      x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.strokeStyle=c;x.lineWidth=2.5;x.shadowColor=c;x.shadowBlur=10;x.stroke();x.shadowBlur=0;
      o.years.forEach(q=>{if(q.wins>0){x.beginPath();x.arc(X(q.year),Y(q.pts),3+Math.sqrt(q.wins)*2.2,0,7);x.strokeStyle='#fff';x.lineWidth=1.5;x.fillStyle=c;x.fill();x.stroke()}})});
  }
};

/* ================= ИИ-2026 ================= */
const CL={'Үздік жүргізушілер':['Лидеры','#00e5ff'],'Орта деңгей':['Середина пелотона','#ffd24a'],'Төменгі нәтиже':['Аутсайдеры','#ff4d4d']};
const MN={MAE:'MAE · средняя ошибка, позиций',MSE:'MSE',RMSE:'RMSE',Accuracy:'Accuracy · попадание в топ-10'};
SEC.ai={
  async init(){
    const[rk,rounds,ml]=await Promise.all([api('/api/pred/ranking'),api('/api/pred/rounds'),api('/api/ml')]);
    const m=rk[0].points;
    $('#aRank').innerHTML=rk.map(r=>`<div class="rk"><span class="n">${r.rank}</span><span>${r.rank===1?'👑 ':''}${esc(sn(r.driver))}</span><div class="t"><i data-w="${r.points/m*100}" style="background:${tc(r.team)};box-shadow:0 0 12px ${tc(r.team)}"></i></div><b>${r.points}</b></div>`).join('');
    $('#aRound').innerHTML=rounds.map(r=>`<option value="${r.round}">R${r.round} · ${esc(r.circuit)}</option>`).join('');
    $('#aRound').onchange=()=>this.round(+$('#aRound').value);await this.round(rounds[0].round);
    this.ml=ml;this.lab(ml);
  },
  show(){setTimeout(()=>{$$('#aRank i').forEach(i=>i.style.width=i.dataset.w+'%');$$('#aPodium .c div').forEach(d=>d.style.height=d.dataset.h+'px')},120)},
  async round(n){
    const d=await api('/api/pred/round/'+n),p=[d[1],d[0],d[2]].filter(Boolean),H=[130,180,100],pl=['2','1','3'];
    $('#aPodium').innerHTML=`<div class="pod">`+p.map((r,i)=>`<div class="c"><div data-h="${H[i]}" style="border-color:${tc(r.team)};height:0"><b style="color:${tc(r.team)}">P${pl[i]}</b><span>${esc(sn(r.driver))}</span><small>${esc(r.team)} · ${r.pred_points} оч.</small></div></div>`).join('')+`</div>`;
    $('#aGrid').innerHTML=d.map(r=>{const dl=r.qual-r.pred_pos,c=tc(r.team);return`<div class="gr"><b>${r.pred_pos}</b><i class="k" style="background:${c}"></i><span>${esc(sn(r.driver))}<small style="color:var(--mut)"> · ${esc(r.team)}</small></span><span class="${dl>0?'up':dl<0?'dn':'eq'}">кв. ${r.qual} ${dl>0?'▲'+dl:dl<0?'▼'+-dl:'•'}</span><span>${r.pred_points} оч.</span><div class="ringp" style="--p:${r.top10_prob.toFixed(0)}" data-t="${Math.round(r.top10_prob)}" title="Вероятность топ-10"></div></div>`}).join('');
    setTimeout(()=>$$('#aPodium .c div').forEach(e=>e.style.height=e.dataset.h+'px'),60);
  },
  lab(ml){
    $('#mTiles').innerHTML=ml.metrics.map(m=>`<div><b>${m.metric==='Accuracy'?(m.value*100).toFixed(1)+'%':m.value.toFixed(3)}</b><small>${MN[m.metric]||m.metric}</small></div>`).join('')+ml.params.map(p=>`<div style="border-color:var(--red)"><b style="font-size:22px">${p.value}</b><small>${esc(p.param)}</small></div>`).join('');
    const c=ml.confusion,mx=Math.max(c[0].pred0,c[0].pred1,c[1].pred0,c[1].pred1),cell=(v,ok)=>`<div class="c" style="background:${ok?'rgba(0,229,255,':'rgba(225,6,0,'}${.12+.6*v/mx})">${v}<small>${ok?'верно':'ошибка'}</small></div>`;
    $('#mConf').innerHTML=`<div class="cm"><div></div><div class="h">прогноз: вне топ-10</div><div class="h">прогноз: топ-10</div><div class="h">факт: вне топ-10</div>${cell(c[0].pred0,1)}${cell(c[0].pred1,0)}<div class="h">факт: топ-10</div>${cell(c[1].pred0,0)}${cell(c[1].pred1,1)}</div><p style="color:var(--mut);font-size:12px;margin-top:12px;line-height:1.5">Модель правильно определила ${c[0].pred0+c[1].pred1} из ${c[0].pred0+c[0].pred1+c[1].pred0+c[1].pred1} результатов.</p>`;
    this.draw();
    $('#mLeg').innerHTML=ml.cluster_counts.map(k=>`<span><i style="background:${(CL[k.cname]||[0,'#888'])[1]}"></i>${(CL[k.cname]||[k.cname])[0]} · ${k.records}</span>`).join('');
  },
  resize(){this.draw()},
  draw(){
    if(!this.ml)return;const ml=this.ml;
    let{x,w,h}=fit($('#mReg')),pl=30,pb=22,Xs=v=>pl+(v-.5)/21.5*(w-pl-8),Ys=v=>h-pb-(v-.5)/21.5*(h-pb-8);
    x.clearRect(0,0,w,h);x.strokeStyle='rgba(255,255,255,.08)';x.fillStyle='#8a90a6';x.font='10px sans-serif';
    for(let v=2;v<=22;v+=4){x.beginPath();x.moveTo(pl,Ys(v));x.lineTo(w-8,Ys(v));x.stroke();x.fillText(v,4,Ys(v)+3);x.fillText(v,Xs(v)-4,h-8)}
    x.setLineDash([5,5]);x.strokeStyle='#00e5ff';x.beginPath();x.moveTo(Xs(1),Ys(1));x.lineTo(Xs(22),Ys(22));x.stroke();x.setLineDash([]);
    const r=rng(7);ml.reg.forEach(o=>{x.fillStyle=`hsla(${clamp(130-o.error*16,0,130)} 90% 58% / .7)`;x.beginPath();x.arc(Xs(o.actual+(r()-.5)*.5),Ys(o.predicted),3,0,7);x.fill()});
    x.fillStyle='#8a90a6';x.fillText('факт →',w-48,h-8);x.fillText('прогноз ↑',4,10);
    ({x,w,h}=fit($('#mCl')));pl=30;x.clearRect(0,0,w,h);x.strokeStyle='rgba(255,255,255,.08)';x.fillStyle='#8a90a6';x.font='10px sans-serif';
    for(let v=2;v<=22;v+=4){x.beginPath();x.moveTo(pl,Ys(v));x.lineTo(w-8,Ys(v));x.stroke();x.fillText(v,4,Ys(v)+3);x.fillText(v,Xs(v)-4,h-8)}
    const r2=rng(11);ml.clusters.forEach(o=>{const c=(CL[o.cname]||[0,'#888'])[1];x.fillStyle=c+'bb';x.shadowColor=c;x.shadowBlur=5;x.beginPath();x.arc(Xs((o.grid||0)+(r2()-.5)*.7),Ys((o.pos||0)+(r2()-.5)*.7),2.6,0,7);x.fill()});
    x.shadowBlur=0;x.fillStyle='#8a90a6';x.fillText('старт (решётка) →',w-110,h-8);x.fillText('финиш ↑',4,10);
  }
};

/* ================= запуск ================= */
function intro(){
  const el=$('#intro'),L=$$('#intro i');let n=0,done=false;
  const end=()=>{if(done)return;done=true;clearInterval(iv);L.forEach(l=>l.classList.remove('on'));$('#introTxt').textContent='GO! GO! GO!';setTimeout(()=>{el.classList.add('off');setTimeout(()=>el.remove(),800)},350)};
  const iv=setInterval(()=>{if(n<10)L[n++].classList.add('on');else{clearInterval(iv);setTimeout(end,650)}},260);
  el.onclick=end;
}
$$('#nav a').forEach(a=>a.onclick=()=>go(a.dataset.s));
setInterval(()=>{$('#clock').textContent='LIVE · '+new Date().toLocaleTimeString('ru-RU')},1000);
intro();go(location.hash.slice(1)||'home');requestAnimationFrame(loop);
