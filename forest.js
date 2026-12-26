'use strict';
const byId=id=>document.getElementById(id);
const canvas=byId('forest');
const phone=matchMedia('(pointer: coarse)').matches;
const longEdge=()=>Math.max(canvas.clientWidth,canvas.clientHeight);
window.forestScale=()=>{
    const size=longEdge()*window.devicePixelRatio;
    if(phone && size>1600) return 50;
    return size>(phone?1280:2048)?80:100;
};
window.forestRatio=percent=>Math.min(window.devicePixelRatio,2560/longEdge())*percent/100;
const mouse=window.forestMouse={x:0,y:0,u:.5,v:.5,playing:false,menu:false,released:false};
const mouseHint=byId('mouse-hint');
const pointer=byId('menu-pointer');
function showPointer() {
    pointer.hidden=!mouse.menu || document.pointerLockElement!==canvas;
    pointer.style.left=mouse.u*100+'%';
    pointer.style.top=mouse.v*100+'%';
}
window.forestLookMode=(playing,ru,menu)=>{
    if(menu && !mouse.menu) mouse.u=mouse.v=.5;
    mouse.menu=menu;
    mouse.playing=playing;
    mouse.released=false;
    mouse.x=mouse.y=0;
    showPointer();
    mouseHint.lang=ru?'ru':'en';
    mouseHint.textContent=ru?'Кликни по игре для обзора':'Click the game to look around';
    mouseHint.hidden=!playing || document.pointerLockElement===canvas;
    if(!playing && !menu && document.pointerLockElement===canvas) document.exitPointerLock();
};
document.addEventListener('pointerdown',async event=>{
    if(!mouse.playing || event.target!==canvas || event.pointerType!=='mouse' || event.button!==0) return;
    if(document.hidden || !document.hasFocus() || document.pointerLockElement || !event.isTrusted) return;
    canvas.focus();
    try {
        await canvas.requestPointerLock();
    } catch(error) {
        if(error.name!=='WrongDocumentError' && error.name!=='NotAllowedError') throw error;
        const ru=mouseHint.lang==='ru';
        mouseHint.hidden=false;
        mouseHint.textContent=error.name==='WrongDocumentError'
            ? (ru?'Окно игры не в фокусе. Перейди в него и кликни по игре.':'Focus the game window, then click the game to capture the mouse.')
            : (ru?'Браузер запретил захват мыши. Разреши его для этой страницы.':'Mouse capture blocked. Allow pointer lock for this page.');
    }
});
document.addEventListener('pointerlockchange',()=>{
    mouse.x=mouse.y=0;
    mouse.released=mouse.playing && document.pointerLockElement!==canvas;
    mouseHint.hidden=true;
    showPointer();
    if(!mouse.playing && !mouse.menu && document.pointerLockElement===canvas) document.exitPointerLock();
});
document.addEventListener('mousemove',event=>{
    if(document.pointerLockElement!==canvas) return;
    if(mouse.menu) {
        mouse.u=Math.max(0,Math.min(1,mouse.u+event.movementX/canvas.clientWidth));
        mouse.v=Math.max(0,Math.min(1,mouse.v+event.movementY/canvas.clientHeight));
        showPointer();
        return;
    }
    if(!mouse.playing) return;
    mouse.x+=event.movementX;
    mouse.y-=event.movementY;
});
const statusLine=byId('status');
const qa=location.hostname!=='komly.github.io'||new URLSearchParams(location.search).has('qa');
let playerId,sessionId;
let latest={};
function newSessionId() {
    // PostHog sessions require UUIDv7, including the start time in the first 48 bits.
    const time=Date.now().toString(16).padStart(12,'0');
    return time.slice(0,8)+'-'+time.slice(8)+'-7'+crypto.randomUUID().slice(15);
}
function startSession() {
    const key='quiet-harvest.player';
    playerId=localStorage.getItem(key);
    if(playerId===null) {
        playerId=crypto.randomUUID();
        localStorage.setItem(key,playerId);
    }
    sessionId=newSessionId();
    const start={page:'loading',lang:russian?'ru':'en'};
    if(!qa) window.forestEvent('$pageview',start);
    window.forestEvent('game_launch',start);
    document.addEventListener('visibilitychange',()=>window.forestEvent(document.hidden?'game_hidden':'game_visible',latest));
    window.addEventListener('pagehide',()=>{
        if(!qa) window.forestEvent('$pageleave',latest);
        window.forestEvent('game_exit',latest);
    });
}
window.forestEvent=async(name,properties)=>{
    latest=properties;
    const body={
        api_key:'phc_Feasz6Riqh1A1LJaHC4La9ctgWH8ZMICR2YWYEmc2p7',
        event:name,
        timestamp:new Date().toISOString(),
        distinct_id:playerId,
        properties:{
            ...properties,distinct_id:playerId,session_id:sessionId,game:'tihaya-ohota',qa,
            ...(!qa && {$session_id:sessionId,$current_url:location.origin+location.pathname,
                $pathname:location.pathname,$host:location.hostname}),
            device:phone?'phone':'desktop',version:'1.5.0',
            $process_person_profile:false,$geoip_disable:true,$ip:null
        }
    };
    const response=await fetch('https://eu.i.posthog.com/i/v0/e/',{
        method:'POST',body:JSON.stringify(body),keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'
    });
    if(!response.ok) throw new Error('PostHog '+response.status+' '+name);
};
const labels=Array.from(document.querySelectorAll('[data-ru]'),el=>[el,el.textContent]);
let russian=false;
byId('lang').onclick=()=>{
    russian=!russian;
    document.documentElement.dataset.selected='true';
    document.documentElement.lang=russian?'ru':'en';
    for(const [el,en] of labels) el.textContent=russian?el.dataset.ru:en;
};
function loading(progress) {
    byId('bar').style.width=(100*progress)+'%';
    statusLine.textContent=progress<1?
        (russian?'Загрузка леса   ':'Loading the forest   ')+Math.floor(100*progress)+'%':
        (russian?'Расставляем грибы…':'Planting the mushrooms…');
}
function fail(message) {
    byId('cover').hidden=false;
    byId('cover').classList.remove('hidden');
    statusLine.textContent=String(message);
}
byId('start').onclick=async()=>{
    startSession();
    byId('menu').hidden=true;
    byId('lang').hidden=true;
    byId('loading').hidden=false;
    canvas.focus();
    loading(0);
    try {
        await createUnityInstance(canvas,{
            dataUrl:'Build/Forest.data?v=b7720786bcc1',
            frameworkUrl:'Build/Forest.framework.js?v=b7720786bcc1',
            codeUrl:'Build/Forest.wasm?v=b7720786bcc1',
            streamingAssetsUrl:'StreamingAssets',
            companyName:'Rowan',
            productName:'Tihaya Ohota',
            productVersion:'1.5.0',
            autoSyncPersistentDataPath:true,
            devicePixelRatio:window.forestRatio(window.forestScale()),
            showBanner:(message,type)=>{
                if(type==='error') { fail(message); window.forestEvent('game_load_failed',{stage:'engine'}); console.error(message); return; }
                console.warn(message);
            }
        },loading);
        byId('cover').classList.add('hidden');
        canvas.focus();
    } catch(error) {
        window.forestEvent('game_load_failed',{stage:'download'});
        fail(error);
        throw error;
    }
};
