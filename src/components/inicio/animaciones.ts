// @ts-nocheck
/* eslint-disable */
// Animaciones del inicio cinemático (v9.0), adaptadas de la plantilla C v4.4.
// Devuelven una función de limpieza para cuando el visitante sale del inicio.
export function iniciarCinematica(raiz, gsap, ScrollTrigger, Lenis) {
  var vivo = true, lenis = null, tick = null, ctx = null, rafId = 0;
  var intervalos = [], tiempos = [], observadores = [], alRedimensionar = [];
  var setInterval = function (f, ms) { var id = window.setInterval(f, ms); intervalos.push(id); return id };
  var setTimeout = function (f, ms) { var id = window.setTimeout(function () { if (vivo) f() }, ms); tiempos.push(id); return id };
  var clearTimeout = function (id) { window.clearTimeout(id) };
  var requestAnimationFrame = function (f) { if (!vivo) return 0; rafId = window.requestAnimationFrame(f); return rafId };
  var IO = function (cb, op) { var o = new window.IntersectionObserver(cb, op); observadores.push(o); return o };
  var onResize = function (f) { alRedimensionar.push(f); window.addEventListener('resize', f) };
  var limpiar = function () {
    vivo = false; window.cancelAnimationFrame(rafId);
    intervalos.forEach(window.clearInterval); tiempos.forEach(window.clearTimeout);
    observadores.forEach(function (o) { o.disconnect() });
    alRedimensionar.forEach(function (f) { window.removeEventListener('resize', f) });
    if (tick) gsap.ticker.remove(tick);
    if (lenis) lenis.destroy();
    if (ctx) ctx.revert();
  };
  (function(){
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(devicePixelRatio || 1, 1.25);
  function lienzoNitido(c){ var d=Math.min(devicePixelRatio||1,2), r=c.getBoundingClientRect(); c.width=Math.max(1,Math.round(r.width*d)); c.height=Math.max(1,Math.round(r.height*d)); return c.getContext('2d') }
  function lienzo(c){ var r = c.getBoundingClientRect(); c.width = Math.max(1,Math.round(r.width*DPR)); c.height = Math.max(1,Math.round(r.height*DPR)); return c.getContext('2d') }
  var CABEZA = document.querySelector('.wa-cab img').getAttribute('src');

  /* ---------- espacio del acto 1: estrellas que brillan y se mueven + cometas ---------- */
  var polvo = document.getElementById('polvo'), px = lienzo(polvo), motas = [], cometas = [], proxCometa = 1.2;
  var TINTES = ['255,255,255','255,244,228','200,222,255','255,214,180'];
  // un punto y un halo por color, dibujados una sola vez
  function hacerSprite(rgb, halo){ var c=document.createElement('canvas'); c.width=c.height=32; var x=c.getContext('2d'), g=x.createRadialGradient(16,16,0,16,16,16);
    if (halo){ g.addColorStop(0,'rgba('+rgb+',1)'); g.addColorStop(1,'rgba('+rgb+',0)') } else { g.addColorStop(0,'rgba('+rgb+',1)'); g.addColorStop(.45,'rgba('+rgb+',1)'); g.addColorStop(.6,'rgba('+rgb+',0)') }
    x.fillStyle=g; x.fillRect(0,0,32,32); return c }
  var PUNTO={}, HALO={}; TINTES.forEach(function(c){ PUNTO[c]=hacerSprite(c,false); HALO[c]=hacerSprite(c,true) });
  for (var i=0;i<220;i++){ var capa = Math.random(); motas.push({x:Math.random(), y:Math.random(), z:capa,
    r:.45+capa*capa*1.7, v:.004+capa*.022, f:Math.random()*6, tw:.6+Math.random()*2.2, c:TINTES[(Math.random()*TINTES.length)|0]}) }
  function nuevoCometa(W,H){
    var izq = Math.random()<.5, ang = (izq ? .35 : Math.PI-.35) + (Math.random()-.5)*.35, vel = (520+Math.random()*520)*DPR;
    cometas.push({x: izq ? -.05*W + Math.random()*W*.5 : W*.55 + Math.random()*W*.5, y: -.05*H + Math.random()*H*.35,
      vx: Math.cos(ang)*vel, vy: Math.sin(ang)*vel, larga:(200+Math.random()*220)*DPR, vida:0, dur:1.6+Math.random()*1.2, g:(1.1+Math.random()*.8)*DPR});
  }
  var tPrev = 0;
  function pintarPolvo(t){
    var W=polvo.width, H=polvo.height, dt=Math.min(.05, t-tPrev); tPrev=t; px.clearRect(0,0,W,H);
    motas.forEach(function(m){
      var x=((m.x - t*m.v*.25)%1+1)%1*W, y=((m.y + Math.sin(t*.05+m.f)*.004*m.z + t*m.v*.06)%1+1)%1*H;
      var b=.6+.4*Math.pow(.5+.5*Math.sin(t*m.tw*.6+m.f),2), r=m.r*DPR;
      px.globalAlpha=.18+.5*b*(.35+.65*m.z); var d=r*2.2; px.drawImage(PUNTO[m.c],x-d,y-d,d*2,d*2);
      if (m.z>.85){                                  // las más cercanas: halo y destello en cruz
        px.globalAlpha=.22*b; px.drawImage(HALO[m.c],x-r*4,y-r*4,r*8,r*8);
        if (m.z>.97){ px.globalAlpha=.2*b; px.fillStyle='rgb('+m.c+')'; var l=r*5*b, g=.3*DPR; px.fillRect(x-l,y-g,l*2,g*2); px.fillRect(x-g,y-l,g*2,l*2) }
      }
    });
    px.globalAlpha=1;
    if (t>proxCometa){ nuevoCometa(W,H); proxCometa = t + 4 + Math.random()*5 }
    cometas = cometas.filter(function(c){
      c.vida+=dt; c.x+=c.vx*dt; c.y+=c.vy*dt; var a=Math.sin(Math.min(1,c.vida/c.dur)*Math.PI);
      var n=Math.hypot(c.vx,c.vy), tx=c.x-c.vx/n*c.larga, ty=c.y-c.vy/n*c.larga;
      a*=.55; var g=px.createLinearGradient(c.x,c.y,tx,ty); g.addColorStop(0,'rgba(255,255,255,'+a+')'); g.addColorStop(.15,'rgba(170,205,255,'+(.45*a)+')'); g.addColorStop(1,'rgba(120,150,255,0)');
      px.strokeStyle=g; px.lineWidth=c.g; px.lineCap='round'; px.beginPath(); px.moveTo(c.x,c.y); px.lineTo(tx,ty); px.stroke();
      var h=px.createRadialGradient(c.x,c.y,0,c.x,c.y,c.g*4); h.addColorStop(0,'rgba(255,255,255,'+a+')'); h.addColorStop(.3,'rgba(190,215,255,'+(.35*a)+')'); h.addColorStop(1,'rgba(150,180,255,0)');
      px.fillStyle=h; px.beginPath(); px.arc(c.x,c.y,c.g*4,0,7); px.fill();
      return c.vida<c.dur;
    });
  }

  /* ---------- galaxia del pie: disco inclinado tipo Andrómeda, giro muy lento ---------- */
  var gal = document.getElementById('galaxia'), gx = lienzo(gal), galVer = false, estrellasG = [], polvoG = [], fondoG = [];
  function sprite(rgb){ var c=document.createElement('canvas'); c.width=c.height=64; var x=c.getContext('2d'), g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba('+rgb+',1)'); g.addColorStop(.3,'rgba('+rgb+',.3)'); g.addColorStop(1,'rgba('+rgb+',0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return c }
  var SPR = {nucleo:sprite('255,226,170'), disco:sprite('150,175,230'), brazo:sprite('175,200,245'), sat:sprite('240,200,130')};
  (function(){
    var anillos=[.3,.5,.68,.86];                       // la estructura en anillos que se ve en Andrómeda
    for (var i=0;i<5200;i++){
      var u=Math.random(), d;
      if (u<.16) d=Math.pow(Math.random(),2.2)*.22;                                   // bulbo
      else if (u<.78){ var k=anillos[(Math.random()*anillos.length)|0]; d=k+(Math.random()+Math.random()-1)*.07 } // anillos
      else d=.1+Math.random()*.95;                                                      // disco difuso
      var a=Math.random()*Math.PI*2 + d*1.3;            // leve espiral
      var bulbo=d<.22, rgb= bulbo ? (Math.random()<.7?'255,232,190':'255,215,160') : (Math.random()<.82?'190,208,245':'235,240,255');
      estrellasG.push({d:d, a:a, r:bulbo ? .6+Math.random()*.9 : .5+Math.random()*1.1, c:rgb, al: bulbo ? .28+Math.random()*.35 : .2+Math.random()*.5, f:Math.random()*6});
    }
    for (var k2=0;k2<360;k2++){ var d2=.12+Math.random()*.85; polvoG.push({d:d2, a:Math.random()*Math.PI*2, s:20+Math.random()*40, al:.035+Math.random()*.05}) }
    for (var m=0;m<170;m++) fondoG.push({x:Math.random(), y:Math.random(), r:.4+Math.random()*1.1, f:Math.random()*6, c: Math.random()<.45 ? '255,214,140' : '225,232,255'});
  })();
  // v9.1 · rendimiento: el polvo luminoso se dibuja una vez (de frente) en tres anillos que solo se rotan e inclinan;
  // las estrellas siguen siendo puntos nítidos, agrupadas por color para pintarlas rápido.
  var capasG = null, tamG = '', grupos = null;
  function prepararGalaxia(W,H,R){
    var S=Math.ceil(R*2.3), m=S/2; tamG=W+'x'+H;
    var cortes=[[0,.34],[.34,.62],[.62,2]];
    capasG = cortes.map(function(cr){
      var c=document.createElement('canvas'); c.width=c.height=S; var x=c.getContext('2d'); x.globalCompositeOperation='lighter';
      polvoG.forEach(function(p){ if (p.d<cr[0]||p.d>=cr[1]) return; var z=p.s*DPR*(R/700), px2=m+Math.cos(p.a)*p.d*R, py2=m+Math.sin(p.a)*p.d*R;
        x.globalAlpha=p.al; x.drawImage(SPR.disco,px2-z,py2-z*1.6,z*2,z*3.2) });
      return c });
    if (!grupos){ grupos={}; estrellasG.forEach(function(s){ (grupos[s.c]=grupos[s.c]||[]).push(s) }) }
  }
  function pintarGalaxia(t){
    var W=gal.width, H=gal.height; gx.clearRect(0,0,W,H);
    var ancho = W<700*DPR, cx=W*.5, cy=H*(ancho?.62:.6), R=ancho ? W*.62 : Math.min(W*.4, H*1.1), incl=.27, rot=ancho?.5:.42, cr=Math.cos(rot), sr=Math.sin(rot);
    if (!capasG || tamG!==W+'x'+H) prepararGalaxia(W,H,R);
    fondoG.forEach(function(s){ gx.globalAlpha=.22+.18*Math.sin(t*.5+s.f); gx.fillStyle='rgb('+s.c+')'; var r=s.r*DPR; gx.fillRect(s.x*W-r/2,s.y*H-r/2,r,r) });
    var giro = t*.012, vel=[1/.55, 1/.88, 1/1.15];          // giro muy lento
    gx.globalCompositeOperation='lighter'; gx.globalAlpha=1;
    capasG.forEach(function(c,i){ var S=c.width; gx.save(); gx.translate(cx,cy); gx.rotate(rot); gx.scale(1,incl); gx.rotate(giro*vel[i]); gx.drawImage(c,-S/2,-S/2); gx.restore() });
    for (var col in grupos){ gx.fillStyle='rgb('+col+')'; var g=grupos[col];
      for (var n=0;n<g.length;n++){ var s=g[n], a=s.a+giro/(.4+s.d), rr=s.d*R, x=Math.cos(a)*rr, y=Math.sin(a)*rr*incl, r=s.r*DPR;
        gx.globalAlpha=s.al*(.85+.15*Math.sin(t*.8+s.f)); gx.fillRect(cx+x*cr-y*sr-r/2, cy+x*sr+y*cr-r/2, r, r) } }
    gx.globalAlpha=.55; var nz=R*.2; gx.save(); gx.translate(cx,cy); gx.rotate(rot); gx.drawImage(SPR.nucleo,-nz,-nz*.55,nz*2,nz*1.1); gx.restore();
    gx.globalAlpha=.8; var bz=R*.035; gx.drawImage(SPR.nucleo,cx-bz,cy-bz,bz*2,bz*2);
    var sx=cx+R*.55*Math.cos(rot-1.25), sy=cy+R*.55*Math.sin(rot-1.25), sz=R*.045; gx.globalAlpha=.45; gx.drawImage(SPR.sat,sx-sz,sy-sz*.7,sz*2,sz*1.4);
    gx.globalAlpha=1; gx.globalCompositeOperation='source-over';
    gx.save(); gx.translate(cx,cy); gx.rotate(rot); gx.scale(1,incl);
    [.41,.6,.77].forEach(function(k,i){ gx.beginPath(); gx.arc(0,0,R*k,0,7); gx.strokeStyle='rgba(5,6,12,'+(.28-.05*i)+')'; gx.lineWidth=R*.035; gx.stroke() });
    gx.restore();
  }
  if ('IntersectionObserver' in window) new IO(function(e){ galVer=e[0].isIntersecting }).observe(gal); else galVer=true;

  /* ---------- fondos de los mundos ---------- */
  var escenas = {
    voz: function(x,W,H,t){
      for (var c=0;c<6;c++){ var base=H*(.56+c*.085), amp=H*(.05+c*.012);
        x.beginPath(); x.moveTo(0,H);
        for (var p=0;p<=W;p+=14){ var u=p/W; x.lineTo(p, base - Math.abs(Math.sin(u*(5+c*1.7)+t*(.5+c*.12)+c))*amp*(.5+.5*Math.sin(u*2.3+t*.3+c*2)) - Math.sin(u*40+t*3+c)*amp*.06) }
        x.lineTo(W,H); x.closePath();
        x.fillStyle='rgba('+(120-c*18)+','+(34-c*4)+','+(18+c*2)+','+(.55+c*.08)+')'; x.fill();
        x.strokeStyle='rgba(255,150,90,'+(.35-c*.045)+')'; x.lineWidth=DPR; x.stroke() }
    },
    chat: function(x,W,H,t,s){
      s.b = s.b || Array.apply(0,Array(26)).map(function(_,i){ return {x:Math.random(), y:Math.random(), w:.05+Math.random()*.09, v:.012+Math.random()*.03, l:i%3===0} });
      s.b.forEach(function(b){ var y=((b.y - t*b.v)%1.2+1.2)%1.2 - .1, w=b.w*W, h=w*.42, X=b.x*W + Math.sin(t*.5+b.w*90)*12*DPR, Y=y*H, r=h/2;
        x.beginPath(); x.roundRect ? x.roundRect(X,Y,w,h,r) : x.rect(X,Y,w,h);
        x.fillStyle = b.l ? 'rgba(63,182,201,.22)' : 'rgba(237,232,224,.07)'; x.fill();
        x.strokeStyle = b.l ? 'rgba(120,225,240,.5)' : 'rgba(237,232,224,.16)'; x.lineWidth=DPR; x.stroke();
        x.fillStyle='rgba(237,232,224,.35)'; for (var d=0;d<3;d++){ x.beginPath(); x.arc(X+w*.3+d*w*.2, Y+h/2, h*.07, 0, 7); x.fill() } });
    },
    sis: function(x,W,H,t,s){
      s.n = s.n || Array.apply(0,Array(46)).map(function(){ return {x:Math.random(), y:Math.random(), a:Math.random()*6, v:.25+Math.random()*.5} });
      var P = s.n.map(function(n){ return [ (n.x+Math.cos(t*.12*n.v+n.a)*.03)*W, (n.y+Math.sin(t*.1*n.v+n.a)*.04)*H ] });
      var lim = Math.min(W,H)*.2;
      for (var i=0;i<P.length;i++) for (var j=i+1;j<P.length;j++){ var d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1]);
        if (d<lim){ x.beginPath(); x.moveTo(P[i][0],P[i][1]); x.lineTo(P[j][0],P[j][1]); x.strokeStyle='rgba(157,189,240,'+(.32*(1-d/lim))+')'; x.lineWidth=DPR; x.stroke() } }
      P.forEach(function(p,i){ x.beginPath(); x.arc(p[0],p[1],(i%7===0?3.2:1.6)*DPR,0,7); x.fillStyle=i%7===0?'#E8621A':'rgba(220,231,251,.8)'; x.fill() });
    },
    dat: function(x,W,H,t){               // columnas de datos que suben y una curva que las une
      var n=Math.ceil(W/(34*DPR)), bw=W/n;
      for (var i=0;i<n;i++){ var h=H*(.12+.22*(.5+.5*Math.sin(i*.55+t*.6))*(.6+.4*Math.sin(i*.17+t*.23)));
        x.fillStyle='rgba(140,110,255,'+(.07+.06*Math.sin(i+t))+')'; x.fillRect(i*bw+bw*.18, H-h, bw*.64, h) }
      x.beginPath();
      for (var p=0;p<=W;p+=8){ var u=p/W, y=H*(.72-.25*u-.05*Math.sin(u*9+t*.8)); p?x.lineTo(p,y):x.moveTo(p,y) }
      x.strokeStyle='rgba(123,227,224,.45)'; x.lineWidth=2*DPR; x.stroke();
    }
  };
  var lienzos = [].map.call(document.querySelectorAll('.mundo > canvas'), function(c){ return {c:c, x:lienzo(c), m:c.dataset.m, s:{}, ver:true} });
  if ('IntersectionObserver' in window){
    var io = new IO(function(es){ es.forEach(function(e){ lienzos.forEach(function(l){ if (l.c===e.target) l.ver=e.isIntersecting }) }) });
    lienzos.forEach(function(l){ io.observe(l.c) });
  }

  /* ---------- onda de la llamada (panel LLAMA) ---------- */
  var onda = document.getElementById('ondaVoz'), ox = lienzoNitido(onda);
  function pintarOnda(t){
    var W=onda.width, H=onda.height; ox.clearRect(0,0,W,H);
    [[1,'rgba(237,232,224,.22)',1],[1.7,'rgba(237,232,224,.45)',1],[2.6,'#E8621A',1.8]].forEach(function(o,i){
      ox.beginPath(); ox.lineWidth=o[2]*DPR; ox.strokeStyle=o[1];
      for (var p=0;p<=W;p+=4){ var u=p/W, env=Math.sin(u*Math.PI);
        var y=H/2 + Math.sin(u*9*o[0] + t*(1+i*.4)*2) * Math.sin(u*3 + t*1.4) * H*.4 * env; p?ox.lineTo(p,y):ox.moveTo(p,y) }
      ox.stroke() });
  }
  onResize(function(){ px = lienzo(polvo); gx = lienzo(gal); ox = lienzoNitido(onda); lienzos.forEach(function(l){ l.x = lienzo(l.c) }) });

  // visibilidad por observador (no obliga al navegador a recalcular el diseño en cada cuadro)
  var visto = new WeakMap(), vigia = IO(function(es){ es.forEach(function(e){ visto.set(e.target, e.isIntersecting) }) }, {rootMargin:'60px 0px'});
  [polvo, onda, gal].concat(lienzos.map(function(l){ return l.c })).forEach(function(c){ visto.set(c, false); vigia.observe(c) });
  function enPantalla(el){ return visto.get(el) === true }
  var t0 = performance.now();
  function cuadro(ahora){
    var t = (ahora - t0)/1000;
    if (enPantalla(polvo)) pintarPolvo(t);
    if (enPantalla(onda) && onda.parentNode.style.visibility!=='hidden') pintarOnda(t);
    if (enPantalla(gal)) pintarGalaxia(t);
    lienzos.forEach(function(l){ if (!enPantalla(l.c)) return; l.x.clearRect(0,0,l.c.width,l.c.height); escenas[l.m](l.x, l.c.width, l.c.height, t, l.s) });
    if (!quieto) requestAnimationFrame(cuadro);
  }
  cuadro(t0);
  var seg = 41, relojVoz = document.getElementById('relojVoz');
  if (!quieto) setInterval(function(){ seg++; relojVoz.textContent = ('0'+Math.floor(seg/60)).slice(-2)+':'+('0'+seg%60).slice(-2) }, 1000);

  /* ---------- chat de WhatsApp (demo con respuestas rápidas) ---------- */
  var hilo = document.getElementById('waHilo'), rap = document.getElementById('waRap'), estado = document.getElementById('waEstado');
  var met = ['wm1','wm2','wm3'].map(function(id){ return document.getElementById(id) });
  var hora = 21, minuto = 47;   // 9:47 p.m.: fuera de horario, a propósito
  function hhmm(){ minuto++; if (minuto>59){ minuto=0; hora++ } var h=hora%12||12; return h+':'+('0'+minuto).slice(-2)+(hora<12?' a. m.':' p. m.') }
  function burbuja(quien, html){
    var d=document.createElement('div'); d.className='wa-m '+quien; d.innerHTML=html+'<small>'+hhmm()+'</small>'; hilo.appendChild(d); hilo.scrollTop=hilo.scrollHeight; return d }
  var GUION = {
    inicio:{ k:'¡Hola! Soy Kala, de Clínica Sonrisa 😊 Sí tenemos citas mañana: <b>11:00</b> o <b>16:30</b>. ¿Cuál te acomoda?', op:['A las 11:00','¿Cuánto cuesta la limpieza?','¿Dónde están?'] },
    'A las 11:00':{ k:'Listo ✅ Quedó tu cita <b>mañana a las 11:00</b>. Te mando un recordatorio un día antes.', op:['Gracias','Reiniciar demo'], m:2 },
    'A las 16:30':{ k:'Listo ✅ Quedó tu cita <b>mañana a las 16:30</b>. Te mando un recordatorio un día antes.', op:['Gracias','Reiniciar demo'], m:2 },
    '¿Cuánto cuesta la limpieza?':{ k:'La limpieza dental cuesta <b>$650</b> e incluye revisión. ¿Te aparto un horario?', op:['A las 11:00','A las 16:30'] },
    '¿Dónde están?':{ k:'<span class="wa-mapa"></span>Estamos en la colonia Del Valle. Te dejo la ubicación 📍 ¿Te aparto un horario?', op:['A las 11:00','A las 16:30'] },
    'Gracias':{ k:'¡Con gusto! Aquí estoy a cualquier hora 🙌', op:['Reiniciar demo'], m:3 }
  };
  var ocupado=false, auto=null, iniciado=false;
  function opciones(lista){
    rap.innerHTML = '<span class="ayuda">Elige una respuesta rápida</span>';
    lista.forEach(function(t){ var b=document.createElement('button'); b.type='button'; b.textContent=t; b.addEventListener('click', function(){ elegir(t, true) }); rap.appendChild(b) });
  }
  function responde(clave){
    var g=GUION[clave]; ocupado=true; estado.textContent='escribiendo…';
    var esc=burbuja('ka esc','<i></i><i></i><i></i>'); esc.querySelector('small').remove();
    setTimeout(function(){
      esc.remove(); burbuja('ka', g.k); estado.textContent='en línea'; ocupado=false;
      met[0].classList.add('on'); if (g.m>=2) met[1].classList.add('on'); if (g.m>=3) met[2].classList.add('on');
      opciones(g.op); programarAuto(g.op);
    }, 1300);
  }
  function elegir(t, persona){
    if (ocupado) return; clearTimeout(auto);
    if (t==='Reiniciar demo'){ reiniciar(); return }
    rap.innerHTML=''; burbuja('cl', t); setTimeout(function(){ responde(t) }, 450);
  }
  function programarAuto(op){            // si nadie elige, el chat avanza solo
    clearTimeout(auto); auto=setTimeout(function(){ var t=op[0]; if (t) elegir(t, false) }, 5200);
  }
  function reiniciar(){
    clearTimeout(auto); hilo.innerHTML=''; rap.innerHTML=''; met.forEach(function(m){ m.classList.remove('on') }); hora=21; minuto=47;
    burbuja('cl','Hola, ¿tienen cita para mañana?'); setTimeout(function(){ responde('inicio') }, 500);
  }
  function iniciarChat(){ if (iniciado) return; iniciado=true; reiniciar() }

  /* ---------- diagrama: Kala orquesta (adaptado de la landing de Soluciones IT) ---------- */
  var NS='http://www.w3.org/2000/svg', diag=document.getElementById('diag');
  var nodos=[
    {id:'v',x:70,y:210,l:'Visitante',s:'web · móvil'},
    {id:'s',x:235,y:210,l:'Sitio web',s:'TypeScript'},
    {id:'chat',x:410,y:85,l:'Kala Chat',s:'agente IA'},
    {id:'voz',x:410,y:210,l:'Kala Voz',s:'llamadas'},
    {id:'g',x:410,y:335,l:'Google',s:'SEO técnico'},
    {id:'core',x:580,y:85,l:'Kala Core',s:'orquestadora'},
    {id:'wa',x:580,y:250,l:'WhatsApp',s:'mensajes'},
    {id:'cal',x:580,y:365,l:'Agenda',s:'citas'}];
  var aristas={vs:'M 118 210 L 187 210', schat:'M 283 200 C 330 170, 340 95, 362 88', chatcore:'M 458 85 L 532 85',
    svoz:'M 283 210 L 362 210', vozcore:'M 458 200 C 500 170, 520 120, 548 109', sg:'M 283 220 C 330 250, 340 325, 362 332',
    corewa:'M 580 109 L 580 226', wacal:'M 580 274 L 580 341'};
  var funciones=[
    {t:'Kala Chat responde en el sitio y Kala Core guarda cada conversación.', a:['vs','schat','chatcore'], n:['v','s','chat','core']},
    {t:'Kala Voz contesta la llamada y le pasa el resumen a Kala Core.', a:['vs','svoz','vozcore'], n:['v','s','voz','core']},
    {t:'Kala Core confirma por WhatsApp y aparta la cita en la agenda.', a:['chatcore','corewa','wacal'], n:['chat','core','wa','cal']},
    {t:'El sitio aparece en Google y cada visita entra al mismo flujo.', a:['sg','vs'], n:['g','s','v']},
    {t:'Kala Core manda recordatorios y reportes sin que nadie los pida.', a:['corewa','wacal','vozcore'], n:['core','wa','cal','voz']}];
  function el(tag, at, padre){ var e=document.createElementNS(NS,tag); for (var k in at) e.setAttribute(k, at[k]); (padre||diag).appendChild(e); return e }
  var defs=el('defs',{}); var lg=el('linearGradient',{id:'gr',gradientUnits:'userSpaceOnUse',x1:60,y1:0,x2:600,y2:0},defs);
  el('stop',{offset:'0%','stop-color':'#E8621A'},lg); el('stop',{offset:'100%','stop-color':'#7FA8E8'},lg);
  var gA=el('g',{}), gN=el('g',{}), capas={};
  Object.keys(aristas).forEach(function(k){
    el('path',{d:aristas[k],fill:'none',stroke:'rgba(255,255,255,.1)','stroke-width':2,'stroke-dasharray':'4 6'},gA);
    var luz=el('path',{d:aristas[k],fill:'none',stroke:'url(#gr)','stroke-width':2.6,opacity:0},gA);
    var largo=luz.getTotalLength(); luz.style.strokeDasharray=largo; luz.style.strokeDashoffset=largo;
    var p=el('circle',{r:4,fill:'#FF9A5C',opacity:0},gA); var am=el('animateMotion',{dur:'1.6s',repeatCount:'indefinite',path:aristas[k]},p);
    capas[k]={luz:luz,largo:largo,p:p};
  });
  var cajas={};
  nodos.forEach(function(n){
    var g=el('g',{transform:'translate('+n.x+' '+n.y+')'},gN);
    var r=el('rect',{x:-50,y:-24,width:100,height:48,rx:12,fill:'rgba(255,255,255,.03)',stroke:'rgba(255,255,255,.16)','stroke-width':1.5},g);
    var t1=el('text',{'text-anchor':'middle',y:-2,'font-size':13,'font-weight':700,fill:'rgba(240,235,227,.55)','font-family':'Archivo, sans-serif'},g); t1.textContent=n.l;
    var t2=el('text',{'text-anchor':'middle',y:14,'font-size':10,fill:'rgba(240,235,227,.3)','font-family':'JetBrains Mono, monospace'},g); t2.textContent=n.s;
    cajas[n.id]={r:r,t1:t1,t2:t2,core:n.id==='core'};
  });
  var fi=0, funN=document.getElementById('funN'), funT=document.getElementById('funT');
  function mostrarFuncion(i){
    var f=funciones[i]; funN.textContent=('0'+(i+1))+' / 0'+funciones.length; funT.textContent=f.t;
    Object.keys(capas).forEach(function(k){ var c=capas[k], on=f.a.indexOf(k)>=0;
      c.luz.style.transition='none'; c.luz.style.strokeDashoffset=c.largo; c.luz.setAttribute('opacity', on?1:0); c.p.setAttribute('opacity', on?1:0);
      if (on){ c.luz.getBoundingClientRect(); c.luz.style.transition='stroke-dashoffset .8s ease'; c.luz.style.strokeDashoffset=0 } });
    Object.keys(cajas).forEach(function(k){ var c=cajas[k], on=f.n.indexOf(k)>=0;
      c.r.setAttribute('fill', on?(c.core?'rgba(232,98,26,.32)':'rgba(232,98,26,.16)'):'rgba(255,255,255,.03)');
      c.r.setAttribute('stroke', on?'#E8621A':'rgba(255,255,255,.16)');
      c.t1.setAttribute('fill', on?'#fff':'rgba(240,235,227,.55)'); c.t2.setAttribute('fill', on?'#FF9A5C':'rgba(240,235,227,.3)') });
  }
  mostrarFuncion(0);
  if (!quieto) setInterval(function(){ fi=(fi+1)%funciones.length; mostrarFuncion(fi) }, 3600);


  /* ---------- Kala orquestando: reparte tareas una por una ---------- */
  (function(){
    var orq=document.getElementById('orq'); if(!orq) return;
    var tareas=orq.querySelectorAll('.tarea'), hilos=[0,1,2,3,4,5].map(function(i){ return document.getElementById('h'+i) });
    var NSo='http://www.w3.org/2000/svg', gp=orq.querySelector('.puntos');
    hilos.forEach(function(h){ var c=document.createElementNS(NSo,'circle'); c.setAttribute('r',6); c.setAttribute('fill','#FFD2A8'); c.setAttribute('opacity',0);
      var a=document.createElementNS(NSo,'animateMotion'); a.setAttribute('dur','1.3s'); a.setAttribute('repeatCount','indefinite'); a.setAttribute('path',h.getAttribute('d')); c.appendChild(a); gp.appendChild(c); h._p=c });
    var mapa=[[0,4],[1],[2,5],[3]], t=0;
    function paso(){
      var i=t%4, est=tareas[i].querySelector('u');
      tareas.forEach(function(x){ x.classList.remove('act') }); hilos.forEach(function(h){ h.classList.remove('on'); h._p.setAttribute('opacity',0) });
      tareas[i].classList.add('act'); est.textContent='en curso…';
      mapa[i].forEach(function(k){ hilos[k].classList.add('on'); hilos[k]._p.setAttribute('opacity',1) });
      setTimeout(function(){ est.textContent='✓ listo' }, 1500);
      t++;
    }
    paso(); if (!quieto) setInterval(paso, 2300);
  })();
  /* ---------- demo: frases de la llamada ---------- */
  var frases=['“Hola, te llamo de tu negocio. ¿Tienes un minuto?”','“Claro, te explico cómo funciona.”','“¿Te agendo mañana a las 11?”'], fr=0, dice=document.getElementById('dice');
  if (!quieto) setInterval(function(){ fr=(fr+1)%frases.length; dice.textContent=frases[fr] }, 2800);

  /* ---------- manifiesto ---------- */
  var mani = document.getElementById('mani');
  mani.innerHTML = mani.textContent.split(' ').map(function(p){ return '<span>'+p+'</span>' }).join(' ');
  var palabras = mani.querySelectorAll('span');

  if (quieto){
    [].forEach.call(palabras, function(p){ p.classList.add('on') });
    [].forEach.call(document.querySelectorAll('.panel'), function(p){ p.style.opacity=1; p.style.visibility='visible' });
    iniciarChat(); return;
  }
  gsap.registerPlugin(ScrollTrigger);
  ctx = gsap.context(function(){

  if (matchMedia('(pointer:fine)').matches){
    lenis = new Lenis({lerp:.16, wheelMultiplier:1}); lenis.on('scroll', ScrollTrigger.update);
    tick = function(t){ lenis.raf(t*1000) }; gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
  }

  /* acto 1 */
  gsap.from('#pal1', {xPercent:-30, opacity:0, duration:1.4, ease:'expo.out', delay:.1});
  gsap.from('#pal2', {xPercent:30, opacity:0, duration:1.4, ease:'expo.out', delay:.1});
  gsap.from('#k1', {y:90, opacity:0, duration:1.5, ease:'expo.out', delay:.25});
  gsap.to('#k1 .pose', {y:-12, duration:3, ease:'sine.inOut', repeat:-1, yoyo:true});
  var estrecho = innerWidth < 760, medio = innerWidth <= 900;
  gsap.set(['#k2','#k3'], {opacity:0, scale:.7});
  if (estrecho) gsap.set('#k1', {'--ks':2.1});
  gsap.set('#k2', {xPercent:105}); gsap.set('#k3', {xPercent:-105});
  gsap.set('.k figcaption', {opacity:0, y:14});
  gsap.timeline({scrollTrigger:{trigger:'#acto1', start:'top top', end:'+=170%', pin:true, scrub:.35}})
    .to('#pal1', estrecho ? {yPercent:-80, opacity:0, ease:'none'} : {xPercent:-70, opacity:0, ease:'none'}, 0)
    .to('#pal2', estrecho ? {yPercent:80, opacity:0, ease:'none'} : {xPercent:70, opacity:0, ease:'none'}, 0)
    .to(['.nota','.baja'], {opacity:0, ease:'none', duration:.25}, 0)
    .to('#k1', estrecho ? {'--ks':1, ease:'power1.inOut'} : {scale:.9, ease:'power1.inOut'}, .1)
    .to('#k1a', {opacity:0, ease:'none', duration:.18}, .2)
    .to('#k1b', {opacity:1, ease:'none', duration:.18}, .2)
    .to('#k2', {xPercent:0, opacity:1, scale:.86, ease:'power2.out'}, .18)
    .to('#k3', {xPercent:0, opacity:1, scale:.86, ease:'power2.out'}, .18)
    .to('.k figcaption', {opacity:1, y:0, stagger:.06, ease:'power2.out', duration:.3}, .55)
    .to({}, {duration:.12});

  /* mundos: tiempo 1 (Kala al centro) → tiempo 2 (Kala a un lado + pieza que lo demuestra) */
  gsap.utils.toArray('.mundo').forEach(function(m){
    var kg=m.querySelector('.kg'), kc=m.querySelector('.kc'), panel=m.querySelector('.panel'), ficha=m.querySelector('.ficha p');
    gsap.to(kg, {y:-12, duration:3.2, ease:'sine.inOut', repeat:-1, yoyo:true});
    gsap.from(m.querySelector('h2'), {yPercent:55, opacity:0, ease:'power3.out', scrollTrigger:{trigger:m, start:'top 70%', end:'top 15%', scrub:.3}});
    gsap.from([m.querySelector('.dolor'), m.querySelector('.ficha')], {y:36, opacity:0, ease:'power2.out', scrollTrigger:{trigger:m, start:'top 55%', end:'top 5%', scrub:.3}});
    gsap.from(m.querySelector('.escena'), {scale:.8, opacity:0, ease:'power2.out', scrollTrigger:{trigger:m, start:'top 80%', end:'top 10%', scrub:.3}});
    var tl = gsap.timeline({scrollTrigger:{trigger:m, start:'top top', end:'+=130%', pin:true, scrub:.35,
      onUpdate:function(s){ if (m.dataset.m==='chat' && s.progress>.3) iniciarChat() }}});
    tl.to({}, {duration:.22});
    if (medio){
      tl.to(kg, {opacity:0, scale:.8, yPercent:-8, ease:'power2.in', duration:.3}, .22)
        .to(ficha, {opacity:0, height:0, marginBottom:0, ease:'none', duration:.2}, .22)
        .to([m.querySelector('.dolor'), m.querySelector('.sup')], {opacity:0, ease:'none', duration:.2}, .22);
    } else {
      tl.to(kg, {opacity:0, scale:.62, xPercent:-120, ease:'power2.inOut', duration:.34}, .22)
        .fromTo(kc, {opacity:0, x:80, scale:1.15}, {opacity:1, x:0, scale:1, ease:'power2.out', duration:.3}, .32);
    }
    tl.fromTo(panel, {autoAlpha:0, y:60, scale:.96}, {autoAlpha:1, y:0, scale:1, ease:'power3.out', duration:.32}, .34)
      .to({}, {duration:.32});
  });

  /* tablero (DECIDE) */
  ScrollTrigger.create({trigger:'.dat', start:'top -30%', once:true, onEnter:function(){
    gsap.from('.barras i', {scaleY:0, duration:.9, ease:'power3.out', stagger:.07});
    gsap.from('#anilloV', {attr:{'stroke-dashoffset':251}, duration:1.4, ease:'power2.out'});
    var lv=document.getElementById('lineaV'), L=lv.getTotalLength(); gsap.fromTo(lv, {strokeDasharray:L, strokeDashoffset:L}, {strokeDashoffset:0, duration:1.6, ease:'power2.out'});
  }});

  /* manifiesto, medidas, demo, pie */
  ScrollTrigger.create({trigger:mani, start:'top 80%', end:'bottom 45%', scrub:true, onUpdate:function(s){
    var n = Math.round(s.progress*palabras.length); palabras.forEach(function(p,i){ p.classList.toggle('on', i<n) }) }});
  gsap.from('.m', {y:70, opacity:0, stagger:.14, ease:'power3.out', scrollTrigger:{trigger:'.fila4', start:'top 88%', end:'top 45%', scrub:.35}});
  ScrollTrigger.create({trigger:'.fila4', start:'top 70%', once:true, onEnter:function(){
    gsap.to('.aguja', {rotation:300, svgOrigin:'50 50', duration:2.4, ease:'power2.inOut'});
    gsap.to('.llena', {attr:{width:function(i){ return [44,36,28][i] }}, duration:1.2, ease:'power2.out', stagger:.2});
    gsap.fromTo('.punto', {opacity:.2}, {opacity:1, duration:.4, stagger:.2, repeat:-1, yoyo:true});
    gsap.to('.palomita', {strokeDashoffset:0, duration:.9, delay:.6, ease:'power2.out'});
  }});
  gsap.from('.fono', {y:110, rotate:12, opacity:0, ease:'power3.out', scrollTrigger:{trigger:'.demo', start:'top 70%', end:'top 20%', scrub:.35}});
  gsap.from('.tarjeta', {x:-60, opacity:0, ease:'power3.out', scrollTrigger:{trigger:'.demo', start:'top 70%', end:'top 25%', scrub:.35}});
  gsap.from('.marca', {yPercent:40, ease:'none', scrollTrigger:{trigger:'footer', start:'top bottom', end:'bottom bottom', scrub:true}});

  }, raiz);
})();
  return limpiar;
}
