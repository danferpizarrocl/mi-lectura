/* Prueba en un Android emulado: programa los avisos, adelanta el reloj y comprueba que llegan. */
import {execSync,spawn} from 'node:child_process';import fs from 'node:fs';
const P='cl.milectura.app',F='fotos';fs.mkdirSync(F,{recursive:true});
/* Si la conexión con el emulador se corta un momento, espera y repite. */
const sh=c=>{for(let i=0;;i++){try{return execSync(c,{encoding:'utf8',maxBuffer:5e7})}catch(e){if(i>7||!/offline|closed|not found|unable to connect/.test(e.stderr||''))throw e;execSync('sleep 5')}}},adb=c=>sh(`adb shell "${c}"`),esp=s=>new Promise(r=>setTimeout(r,s*1e3));
let mal=0;const ok=(n,c,x='')=>{console.log(c?'ok ':'MAL',n,c?'':x);if(!c)mal++};
const foto=n=>{try{sh(`adb exec-out screencap -p > ${F}/${n}.png`);const b=sh(`convert ${F}/${n}.png -resize 300x -quality 55 jpg:- | base64 -w 3000`);b.trim().split('\n').forEach(l=>console.log('FOTO '+n+' '+l))}catch(e){console.log('sin foto',e.message.slice(0,200))}};
const ver=async n=>{try{console.log('ESTADO',n,await ev(`(async()=>{const L=Capacitor.Plugins.LocalNotifications;return JSON.stringify({h1:(document.querySelector('h1')||{}).innerText,fecha:String(new Date()),perm:await L.checkPermissions(),pend:(await L.getPending()).notifications.length,datos:(localStorage['mi-lectura.v1']||'').length,plug:Object.keys(Capacitor.Plugins),dlg:!!document.querySelector('dialog')})})()`))}catch(e){console.log('ESTADO',n,'error',e.message)}};
const registro=()=>{try{console.log(fs.readFileSync('registro.txt','utf8').split('\n').filter(l=>/Capacitor|chromium|AndroidRuntime|DEBUG|FATAL|ActivityManager: (Process|Kill|Force|ANR)|am_(kill|proc_died|crash|anr)|WebViewUpdate/.test(l)&&!/StrictMode|Cronet|nativeloader|boot image|lock profiling/.test(l)).slice(-90).map(l=>'LOG '+l.slice(0,300)).join('\n'))}catch{}};
process.on('uncaughtException',e=>{console.log('FALLO',e.message.slice(0,500));foto('fallo');registro();process.exit(1)});
const ev=async(js,gesto)=>{let t;for(let i=0;i<20&&!t;i++){try{const pid=adb(`pidof ${P}`).trim();sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);t=(await(await fetch('http://localhost:9222/json')).json()).find(x=>/localhost/.test(x.url))}catch{}if(!t)await esp(1)}
  const w=new WebSocket(t.webSocketDebuggerUrl);await new Promise((a,b)=>{w.onopen=a;w.onerror=b});
  const r=await new Promise((a,b)=>{w.onmessage=m=>{const d=JSON.parse(m.data);if(d.id===1)a(d)};setTimeout(()=>b(new Error('sin respuesta')),20000);w.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:js,awaitPromise:true,returnByValue:true,userGesture:!!gesto}}))});w.close();
  if(r.result.exceptionDetails)throw Error(JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result.result.value};
const tocar=async txt=>{for(let i=0;i<12;i++){let x='';try{adb('rm -f /sdcard/v.xml; uiautomator dump /sdcard/v.xml');x=adb('cat /sdcard/v.xml')}catch{}if(/isn.{1,6}t responding/.test(x)&&!/Mi Lectura isn/.test(x)){const c=/text=.Close app.[^>]*?bounds=.\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(x);if(c){console.log('mensaje del emulador cerrado');adb(`input tap ${(+c[1]+ +c[3])/2|0} ${(+c[2]+ +c[4])/2|0}`);await esp(2);continue}}const m=new RegExp(`text=["']${txt}["'][^>]*?bounds=.\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]`,'i').exec(x);if(m){adb(`input tap ${(+m[1]+ +m[3])/2|0} ${(+m[2]+ +m[4])/2|0}`);return true}await esp(1)}return false};
const avisos=()=>adb('dumpsys notification --noredact').split('NotificationRecord(').filter(x=>x.includes(`pkg=${P}`));
const hora=h=>adb(`date ${h}`);
const ini={casas:[{id:'a',nombre:'Casa 1',luz:{hist:[],base:{act:1598,cons:105,fAct:'2026-12-10',prox:'2027-01-08',total:25900,unit:271.8,fijo:1077}},agua:{hist:[],base:{act:211,cons:9,fAct:'2026-12-22',prox:'2027-01-21',total:20360}}}]};

await esp(15);sh('adb root');await esp(3);sh('adb wait-for-device');adb('settings put global hide_error_dialogs 1');for(let i=0,b=0;i<30&&b<3;i++){await esp(4);const c=+adb('cat /proc/loadavg').split(' ')[0];b=c<4?b+1:0;if(i%5===0)console.log('carga',c)}{const f=fs.openSync('registro.txt','w');spawn('adb',['logcat'],{stdio:['ignore',f,'ignore'],detached:true}).unref()}adb('settings put global auto_time 0');adb('settings put global auto_time_zone 0');adb('setprop persist.sys.timezone America/Santiago');hora('010108002027.00');
sh('adb install -r android/app/build/outputs/apk/debug/app-debug.apk');adb(`am start -W -n ${P}/.MainActivity`);await esp(1);foto('1-carga');await esp(7);
await ev(`localStorage.setItem('mi-lectura.v1',${JSON.stringify(JSON.stringify(ini))});location.reload()`);await esp(6);foto('2-permiso');
ok('pide permiso de avisos',await tocar('(?:Allow|Permitir)'));await esp(3);foto('3-inicio');await ver('tras permiso');
ok('corre como app del celular',await ev(`Capacitor.getPlatform()`)==='android');
const al=adb('dumpsys alarm').split('\n').filter(l=>/RTC_WAKEUP/.test(l)&&l.includes(P)).length;ok('42 alarmas programadas ('+al+')',al>=42);
await ev(`document.getElementById('datos').click()`);await esp(1);await ev(`document.getElementById('avisos').click()`);await esp(1);foto('4-avisos');
await ver('en avisos');adb('input keyevent 4');await esp(2);await ver("tras atras");ok('atrás físico vuelve a Mis datos',await ev(`document.querySelector('h1').innerText`)==='Mis datos');
await ev(`document.getElementById('copia').click()`);await esp(2);const ar=adb('ls /sdcard/Download');ok('copia en Descargas',/mi-lectura-copia-2027-01-01/.test(ar),ar);
adb('input keyevent 4');await esp(1);adb('input keyevent 4');await esp(1);ok('atrás en el inicio sale',!adb('dumpsys activity activities').split('\n').some(l=>/ResumedActivity/.test(l)&&l.includes(P)));
await esp(3);adb(`kill -9 ${adb(`pidof ${P}`).trim()}`);await esp(3);let vivo='';try{vivo=adb(`pidof ${P}`).trim()}catch{}ok('app cerrada',!vivo);
hora('010108592027.52');await esp(20);let n=avisos();ok('a las 09:00 llega el aviso con la app cerrada',n.some(x=>x.includes('Toma la lectura de la luz')),n.length);ok('con la fecha de la compañía',n.some(x=>x.includes('8 de enero')));
adb('cmd statusbar expand-notifications');await esp(2);foto('5-aviso');
ok('botón Más tarde',await tocar('Más tarde'));await esp(6);ok('tras Más tarde se va el aviso',!avisos().length);hora('010110032027.00');await esp(15);ok('vuelve en una hora',avisos().length>0);
adb('cmd statusbar expand-notifications');await esp(2);ok('botón Tomar lectura',await tocar('Tomar lectura'));let h='';for(let i=0;i<12&&!/Luz/.test(h);i++){await esp(1);h=await ev(`(document.querySelector('h1')||{}).innerText||''`)}ok('abre Luz',/Luz/.test(h),h);foto('6-tomar');
await ev(`(function(){var e=document.getElementById('lect');e.value='1700';document.getElementById('gl').click()})()`);await esp(2);await ev(`var q=document.getElementById('ps');q&&q.click()`);await esp(3);foto('7-lectura');
ok('tomada la lectura, no quedan avisos de luz',await ev(`Capacitor.Plugins.LocalNotifications.getPending().then(function(r){return r.notifications.filter(function(n){return n.extra.s==='luz'}).length})`)===0);
try{await ev(`document.getElementById('cam').click()`,true);await esp(5);const top=adb('dumpsys activity activities').split('\n').filter(l=>/ResumedActivity/.test(l)).join();foto('8-camara');ok('Sacar foto abre la cámara',/camera/i.test(top),top)}catch(e){ok('cámara',false,e.message)}
if(mal)registro();console.log(mal?mal+' fallas':'TODO BIEN');process.exit(mal?1:0);
