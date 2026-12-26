'use strict';
const byId=id=>document.getElementById(id);
const canvas=byId('forest');
const phone=matchMedia('(pointer: coarse)').matches;
const statusLine=byId('status');
const qa=location.hostname!=='komly.github.io'||new URLSearchParams(location.search).has('qa');
let analytics=false;
let playerId,sessionId;
let latest={};
function startSession() {
    const key='quiet-harvest.player';
    playerId=localStorage.getItem(key);
    if(playerId===null) {
        playerId=crypto.randomUUID();
        localStorage.setItem(key,playerId);
    }
    sessionId=crypto.randomUUID();
    window.forestEvent('game_launch',{page:'loading',lang:russian?'ru':'en'});
    document.addEventListener('visibilitychange',()=>window.forestEvent(document.hidden?'game_hidden':'game_visible',latest));
    window.addEventListener('pagehide',()=>window.forestEvent('game_exit',latest));
}
window.forestEvent=async(name,properties)=>{
    if(!analytics) return;
    latest=properties;
    const body={
        api_key:'phc_Feasz6Riqh1A1LJaHC4La9ctgWH8ZMICR2YWYEmc2p7',
        event:name,
        timestamp:new Date().toISOString(),
        distinct_id:playerId,
        properties:{
            ...properties,distinct_id:playerId,session_id:sessionId,game:'tihaya-ohota',qa,
            device:phone?'phone':'desktop',version:'1.4.0',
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
byId('start').onclick=()=>launch(true);
byId('private').onclick=()=>launch(false);
async function launch(share) {
    analytics=share;
    if(share) startSession();
    byId('menu').hidden=true;
    byId('lang').hidden=true;
    byId('loading').hidden=false;
    canvas.focus();
    loading(0);
    try {
        await createUnityInstance(canvas,{
            dataUrl:'Build/Forest.data?v=83fdcb4eae57',
            frameworkUrl:'Build/Forest.framework.js?v=83fdcb4eae57',
            codeUrl:'Build/Forest.wasm?v=83fdcb4eae57',
            streamingAssetsUrl:'StreamingAssets',
            companyName:'Rowan',
            productName:'Tihaya Ohota',
            productVersion:'1.4.0',
            autoSyncPersistentDataPath:true,
            devicePixelRatio:Math.min(window.devicePixelRatio,(phone?1220:1770)/Math.max(innerWidth,innerHeight),phone?1.6:1.25),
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
