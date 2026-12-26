'use strict';
const byId=id=>document.getElementById(id);
const canvas=byId('forest');
const phone=matchMedia('(pointer: coarse)').matches;
const statusLine=byId('status');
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
    byId('menu').hidden=true;
    byId('lang').hidden=true;
    byId('loading').hidden=false;
    canvas.focus();
    loading(0);
    try {
        await createUnityInstance(canvas,{
            dataUrl:'Build/Forest.data?v=71444373cabf',
            frameworkUrl:'Build/Forest.framework.js?v=71444373cabf',
            codeUrl:'Build/Forest.wasm?v=71444373cabf',
            streamingAssetsUrl:'StreamingAssets',
            companyName:'Rowan',
            productName:'Tihaya Ohota',
            productVersion:'1.4.0',
            autoSyncPersistentDataPath:true,
            devicePixelRatio:Math.min(window.devicePixelRatio,(phone?1220:1770)/Math.max(innerWidth,innerHeight),phone?1.6:1.25),
            showBanner:(message,type)=>{
                if(type==='error') { fail(message); console.error(message); return; }
                console.warn(message);
            }
        },loading);
        byId('cover').classList.add('hidden');
        canvas.focus();
    } catch(error) {
        fail(error);
        throw error;
    }
};
