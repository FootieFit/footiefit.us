/* The page around the training panel: sign-in window, View as menu and the connection to the server.
   Passwords go only to the Footie Fit App. The training server gets that app's sign-in token once, checks it, and gives back a training-only session. */
(function(){
var API='https://footie-fit-training-practice.tiny-star-b26b.workers.dev',APP='https://script.google.com/macros/s/AKfycbwghWGew2Mji2GwRFoDnXaTgbJrudFevzYrbg-BaHummQo-bqG4FK6cl8SWUf5hAPM/exec',HOME='https://footiefit.us/app/';
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
// Some private windows block storage. Then the sign-in just lasts until the page closes.
function get(k){try{return localStorage.getItem(k)||''}catch(e){return''}}
function put(k,v){try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}
var sel=$('as'),st=$('st'),app=$('app'),door=$('door'),B=document.body,me='coach',panel=null,list='',sess=get('fftrain'),name=get('fftrain-name'),side='coach',film=document.querySelector('#hero video'),still=(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)||(navigator.connection||{}).saveData;

// ---- server
function post(url,b){return fetch(url,{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify(b)}).then(function(r){return r.text().then(function(t){var j;try{j=JSON.parse(t)}catch(e){}return{s:r.status,ok:r.ok&&!!j,j:j||{}}})},function(){return{s:0,ok:false,j:{}}})}
var LOST='Could not reach Footie Fit. Check your connection and try again.';
function fapp(n,a,t){return post(APP,{name:n,args:a,token:t||''}).then(function(r){if(r.j.value)return r.j.value;throw new Error(r.j.error||LOST)})}
function trade(t){return post(API+'/signin',{token:t}).then(function(r){if(!r.ok)throw Object.assign(new Error(r.j.error||LOST),{s:r.s});sess=r.j.s;name=r.j.name;put('fftrain',sess);put('fftrain-name',name);put('fftrain-out','')})}
function call(as){return function(n,args){return post(API+'/'+n,{s:sess,as:as,a:args}).then(function(r){if(r.ok)return r.j;
 // Signed out while working: show the window on top and keep anything unsaved, so it saves after signing in.
 if(r.s===401)renew();
 throw Object.assign(new Error(r.j.error||'No connection to the training server.'),{offline:r.s===401||!r.j.error})})}}

// ---- sign-in window
function play(){if(still)return film.pause();film.muted=true;var p=film.play();if(p&&p.catch)p.catch(function(){})}
function icon(){var on=!film.paused;$('hv').setAttribute('aria-label',on?'Pause background video':'Play background video');$('hv').innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="'+(on?'M7 5h4v14H7zM13 5h4v14h-4z':'M8 5v14l11-7z')+'"/></svg>'}
film.onplaying=film.onpause=icon;icon();$('hv').onclick=function(){still=!film.paused;if(still)film.pause();else play()};
$('hl').innerHTML=document.querySelector('.top .logo').outerHTML;
function ask(msg,em){
 if(!film.poster){var k='hero-app'+(innerWidth>639&&innerWidth<900?'-wide':'');film.poster=k+'.webp';film.src=k+'.mp4'}
 B.classList.remove('wait');B.classList.add('door');door.hidden=false;play();
 var fam=side==='family';
 $('si').innerHTML='<h1>Training sign in</h1><div class="seg" role="group" aria-label="Who is signing in"><button type="button" data-d="family" aria-pressed="'+fam+'">Family</button><button type="button" data-d="coach" aria-pressed="'+!fam+'">Coach</button></div>'+(fam?'<p>Family sign-in for Training is not open yet.</p><p>Bookings and packages are in the Footie Fit app.</p><p><a class="bt" href="'+HOME+'" target="_blank" rel="noopener">Open the Footie Fit app</a></p>':
 '<p>For Footie Fit coaches. Use your Footie Fit app email and password.</p><form id="f"><label>Email<input name="email" type="email" autocomplete="username" required value="'+esc(em||'')+'"></label><div class="pw"><label>Password<input name="password" type="password" autocomplete="current-password" maxlength="200" autocapitalize="none" spellcheck="false" required></label><button type="button" id="eye" aria-label="Show password">Show</button></div><div id="msg" role="alert">'+esc(msg||'')+'</div><p><button class="p" id="go">Sign in</button></p><p><a class="bt" href="'+HOME+'#coach" target="_blank" rel="noopener">First time or forgot password</a></p></form>');
 [].forEach.call(document.querySelectorAll('[data-d]'),function(b){b.onclick=function(){if($('go')&&$('go').disabled)return;var e=$('f')?$('f').elements.email.value:em;side=b.dataset.d;ask('',e);document.querySelector('[data-d='+side+']').focus()}});
 if(fam)return;var f=$('f'),pw=f.elements.password;
 $('eye').onclick=function(){var on=pw.type==='password';pw.type=on?'text':'password';this.textContent=on?'Hide':'Show';this.setAttribute('aria-label',on?'Hide password':'Show password')};
 f.onsubmit=function(e){e.preventDefault();if($('go').disabled)return;pw.type='password';$('eye').textContent='Show';$('msg').textContent='';$('go').disabled=true;$('go').textContent='Signing in…';
  fapp('signIn',{email:f.elements.email.value,password:pw.value,door:'coach'}).then(function(v){
   // This app sign-in was only needed to prove who it is, so close it again once the training session exists.
   var end=function(){fapp('signout',{},v.token).catch(function(){})};
   return trade(v.token).then(end,function(x){end();throw x})
  }).then(enter,function(x){$('msg').textContent=x.message;$('go').disabled=false;$('go').textContent='Sign in';$('msg').scrollIntoView({block:'nearest'})})}}
function enter(){B.classList.remove('wait','door');door.hidden=true;$('si').innerHTML='';film.pause();$('me').textContent=name;if(!panel)show()}
// Already signed in to the Footie Fit app on this device? Use that. Otherwise show the window.
var trying=null;
function renew(msg){if(trying||B.classList.contains('door'))return;var t=get('fftrain-out')?'':get('ffapp');sess='';put('fftrain','');
 if(!t)return ask(msg);if(!panel)B.classList.add('wait');
 trying=trade(t).then(enter,function(x){ask(x.s===401?msg:x.message)}).then(function(){trying=null})}

// ---- training
function fill(A){var h='<option value="coach">Coach</option>'+A.map(function(a){var o=document.createElement('option');o.value=a.id;o.textContent=a.n+' (athlete)';return o.outerHTML}).join('');if(h!==list){list=h;sel.innerHTML=h;sel.value=me}}
function show(){B.classList.add('co');B.classList.toggle('ath',me!=='coach');panel=FFTraining.mount(app,{who:me,call:call(me),demo:true,brand:document.querySelector('.top .logo').outerHTML.replace('class="logo"',''),data:me==='coach'?fill:null,status:function(t,bad){st.textContent=bad?'Not saved':t;st.className=bad?'bad':''}})}
sel.onchange=function(){var v=sel.value;sel.disabled=true;panel.stop().then(function(){me=v;sel.disabled=false;show()})};
var sure=0;
$('out').onclick=function(){var b=this;if(st.className==='bad'&&Date.now()-sure>8000){sure=Date.now();st.textContent='Not saved. Tap Sign out again to leave anyway';return}
 b.disabled=true;panel.stop().then(function(){var s=sess;sess='';name='';put('fftrain','');put('fftrain-name','');put('fftrain-out','1');post(API+'/signout',{s:s});
 panel=null;app.innerHTML='';me='coach';list='';sel.innerHTML='<option value="coach">Coach</option>';b.disabled=false;st.textContent='';st.className='';side='coach';ask()})};
sel.innerHTML='<option value="coach">Coach</option>';
if(sess)enter();else renew();
})();
