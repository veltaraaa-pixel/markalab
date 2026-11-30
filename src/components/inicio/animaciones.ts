// @ts-nocheck
/* eslint-disable */
// Animaciones del inicio cinemático (v9.0), adaptadas de la plantilla C v4.4.
// Devuelven una función de limpieza para cuando el visitante sale del inicio.
import { crearMotor } from './motor'

export function iniciarCinematica(raiz, gsap, ScrollTrigger, Lenis) {
  var vivo = true, lenis = null, tick = null, ctx = null, rafId = 0;
  var intervalos = [], tiempos = [], observadores = [], alRedimensionar = [], alLimpiar = [];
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
    alLimpiar.forEach(function (f) { try { f() } catch (e) {} });
  };
  (function(){
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // v9.4 · los fondos animados se dibujan en un hilo aparte (Web Worker + OffscreenCanvas): el hilo principal
  // queda libre para el scroll y las animaciones. Si el navegador no lo soporta, se dibujan aquí mismo.
  var DPR = Math.min(devicePixelRatio || 1, 1.25), DPR2 = Math.min(devicePixelRatio || 1, 2);
  var polvo = document.getElementById('polvo'), gal = document.getElementById('galaxia'), onda = document.getElementById('ondaVoz');
  var lista = [{id:'polvo', c:polvo, d:DPR}, {id:'gal', c:gal, d:DPR}, {id:'onda', c:onda, d:DPR2}]
    .concat([].map.call(document.querySelectorAll('.mundo > canvas'), function(c, i){ return {id:'m'+i, c:c, d:DPR, m:c.dataset.m} }));
  function medir(l){ var r=l.c.getBoundingClientRect(); return [Math.max(1,Math.round(r.width*l.d)), Math.max(1,Math.round(r.height*l.d))] }
  var enviar, trabajador = null;
  var puedeHilo = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && HTMLCanvasElement.prototype.transferControlToOffscreen;
  if (puedeHilo){
    try {
      trabajador = new Worker(new URL('./fondos.worker.js', import.meta.url));
      var fuera = lista.map(function(l){ var t=medir(l), o=l.c.transferControlToOffscreen(); o.width=t[0]; o.height=t[1]; return {id:l.id, c:o, m:l.m, dpr:l.d} });
      trabajador.postMessage({tipo:'inicio', lienzos:fuera, dpr:DPR, quieto:quieto}, fuera.map(function(o){ return o.c }));
      enviar = function(m){ trabajador.postMessage(m) };
      alLimpiar.push(function(){ trabajador.terminate() });
    } catch (err) { trabajador = null; puedeHilo = false }
  }
  if (!puedeHilo){
    lista.forEach(function(l){ var t=medir(l); l.c.width=t[0]; l.c.height=t[1] });
    var motor = crearMotor(lista.map(function(l){ return {id:l.id, c:l.c, m:l.m} }), DPR, function(w,h){ var c=document.createElement('canvas'); c.width=w; c.height=h; return c });
    lista.forEach(function(l){ motor.mensaje({tipo:'tam', id:l.id, w:l.c.width, h:l.c.height, dpr:l.d}) });
    enviar = function(m){ motor.mensaje(m); if (quieto && m.tipo==='ver' && m.v) motor.cuadro(0) };
    var t0 = performance.now();
    var cuadro = function(ahora){ motor.cuadro((ahora - t0)/1000); if (!quieto) requestAnimationFrame(cuadro) };
    requestAnimationFrame(cuadro);
  }
  onResize(function(){ lista.forEach(function(l){ var t=medir(l); enviar({tipo:'tam', id:l.id, w:t[0], h:t[1], dpr:l.d}) }) });
  // visibilidad por observador: solo se dibuja lo que está en pantalla
  var vigia = IO(function(es){ es.forEach(function(e){ var l=lista.find(function(x){ return x.c===e.target }); if (l) enviar({tipo:'ver', id:l.id, v:e.isIntersecting}) }) }, {rootMargin:'60px 0px'});
  lista.forEach(function(l){ vigia.observe(l.c) });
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

  // v9.4 · scroll nativo del navegador (sin capa de suavizado): es el que responde más rápido y no se traba
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* acto 1 */
  gsap.from('#pal1', {xPercent:-30, opacity:0, duration:1.4, ease:'expo.out', delay:.1});
  gsap.from('#pal2', {xPercent:30, opacity:0, duration:1.4, ease:'expo.out', delay:.1});
  gsap.from('#k1', {y:90, opacity:0, duration:1.5, ease:'expo.out', delay:.25});
  var flotaK1 = gsap.to('#k1 .pose', {y:-12, duration:3, ease:'sine.inOut', repeat:-1, yoyo:true});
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
    m.__flota = gsap.to(kg, {y:-12, duration:3.2, ease:'sine.inOut', repeat:-1, yoyo:true});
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
    document.querySelector('.medimos').__flota = gsap.fromTo('.punto', {opacity:.2}, {opacity:1, duration:.4, stagger:.2, repeat:-1, yoyo:true});
    gsap.to('.palomita', {strokeDashoffset:0, duration:.9, delay:.6, ease:'power2.out'});
  }});
  gsap.from('.fono', {y:110, rotate:12, opacity:0, ease:'power3.out', scrollTrigger:{trigger:'.demo', start:'top 70%', end:'top 20%', scrub:.35}});
  gsap.from('.tarjeta', {x:-60, opacity:0, ease:'power3.out', scrollTrigger:{trigger:'.demo', start:'top 70%', end:'top 25%', scrub:.35}});
  gsap.from('.marca', {yPercent:40, ease:'none', scrollTrigger:{trigger:'footer', start:'top bottom', end:'bottom bottom', scrub:true}});

  // v9.4 · lo que está fuera de pantalla se pausa (animaciones CSS y GSAP en bucle): el navegador no recalcula
  // estilos ni repinta cosas que nadie está viendo.
  document.getElementById('acto1').__flota = flotaK1;
  var secciones = [].slice.call(raiz.querySelectorAll('.acto1, .mundo, .mani, .medimos, .demo, footer'));
  var pausador = IO(function(es){ es.forEach(function(e){
    var s = e.target; s.classList.toggle('fuera', !e.isIntersecting);
    if (s.__flota) { if (e.isIntersecting) s.__flota.resume(); else s.__flota.pause() }
  }) }, {rootMargin:'120px 0px'});
  secciones.forEach(function(s){ pausador.observe(s) });
  }, raiz);
})();
  return limpiar;
}
