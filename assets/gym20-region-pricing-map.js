(function(){
'use strict';
const TEHRAN=[
{id:'tehran_1',name:'منطقه ۱',zone:'شمال',hoods:'تجریش، نیاوران، زعفرانیه، ولنجک، الهیه، فرمانیه',path:'M510 55 L610 32 L735 48 L835 78 L815 125 L710 120 L655 142 L580 128 L535 105',x:655,y:82},
{id:'tehran_2',name:'منطقه ۲',zone:'غرب',hoods:'سعادت‌آباد، شهرک غرب، طرشت، گیشا، مرزداران، ستارخان',path:'M425 112 L510 55 L535 105 L525 215 L495 295 L420 285 L405 195',x:462,y:205},
{id:'tehran_3',name:'منطقه ۳',zone:'شمال',hoods:'ونک، میرداماد، جردن، ظفر، پاسداران، دروس',path:'M535 105 L580 128 L655 142 L668 215 L525 215',x:602,y:172},
{id:'tehran_4',name:'منطقه ۴',zone:'شرق',hoods:'تهرانپارس، نارمک، هروی، حکیمیه، لویزان، قنات کوثر',path:'M655 142 L710 120 L815 125 L895 185 L865 248 L745 245 L668 215',x:765,y:185},
{id:'tehran_5',name:'منطقه ۵',zone:'غرب',hoods:'پونک، جنت‌آباد، شهران، اکباتان، باغ فیض، کن',path:'M280 135 L425 112 L405 195 L420 285 L335 295 L305 215',x:355,y:205},
{id:'tehran_6',name:'منطقه ۶',zone:'مرکز',hoods:'یوسف‌آباد، امیرآباد، فاطمی، کریم‌خان، ولیعصر، مطهری',path:'M495 215 L575 215 L575 305 L495 305',x:535,y:262},
{id:'tehran_7',name:'منطقه ۷',zone:'مرکز',hoods:'سهروردی، سیدخندان، عباس‌آباد، بهار، نظام‌آباد، ارامنه',path:'M575 215 L655 215 L655 305 L575 305',x:615,y:262},
{id:'tehran_8',name:'منطقه ۸',zone:'شرق',hoods:'نارمک، هفت‌حوض، مدنی، وحیدیه، تسلیحات، فدک',path:'M655 215 L745 245 L745 298 L655 298',x:698,y:262},
{id:'tehran_9',name:'منطقه ۹',zone:'غرب',hoods:'مهرآباد، استاد معین، جی، شمشیری، سی‌متری جی، امامزاده عبدالله',path:'M315 295 L435 295 L442 368 L305 365',x:372,y:332},
{id:'tehran_10',name:'منطقه ۱۰',zone:'مرکز',hoods:'سلسبیل، کارون، جیحون، هاشمی، بریانک، سلسبیل شمالی',path:'M435 295 L495 295 L495 375 L442 368',x:468,y:336},
{id:'tehran_11',name:'منطقه ۱۱',zone:'مرکز',hoods:'منیریه، جمهوری، انقلاب، پاستور، حر، رازی',path:'M495 305 L552 305 L552 388 L495 388',x:524,y:348},
{id:'tehran_12',name:'منطقه ۱۲',zone:'مرکز',hoods:'بازار تهران، بهارستان، فردوسی، سنگلج، عودلاجان، امامزاده یحیی',path:'M552 305 L625 305 L625 392 L552 388',x:588,y:350},
{id:'tehran_13',name:'منطقه ۱۳',zone:'شرق',hoods:'پیروزی، نیروی هوایی، تهران‌نو، سرخه‌حصار، دهقان، زاهد گیلانی',path:'M625 298 L765 298 L755 352 L625 345',x:688,y:324},
{id:'tehran_14',name:'منطقه ۱۴',zone:'شرق',hoods:'آهنگ، پرستار، شکوفه، چهارصد دستگاه، دولاب، ابوذر',path:'M625 345 L745 352 L732 408 L625 395',x:680,y:376},
{id:'tehran_15',name:'منطقه ۱۵',zone:'جنوب',hoods:'افسریه، مشیریه، کیانشهر، خاوران، مسعودیه، مینابی',path:'M625 395 L745 408 L765 525 L695 525 L635 475',x:695,y:455},
{id:'tehran_16',name:'منطقه ۱۶',zone:'جنوب',hoods:'نازی‌آباد، خزانه، یاخچی‌آباد، جوادیه، باغ‌آذری، علی‌آباد جنوبی',path:'M522 388 L625 392 L635 475 L522 475',x:576,y:435},
{id:'tehran_17',name:'منطقه ۱۷',zone:'جنوب',hoods:'ابوذر، فلاح، یافت‌آباد شرقی، زمزم، آذری، وصفنارد',path:'M442 368 L522 388 L522 438 L442 425',x:482,y:402},
{id:'tehran_18',name:'منطقه ۱۸',zone:'جنوب',hoods:'یافت‌آباد، شادآباد، خلیج فارس، شهرک ولیعصر، صاحب‌الزمان، تولید دارو',path:'M225 355 L442 368 L442 455 L255 442',x:335,y:405},
{id:'tehran_19',name:'منطقه ۱۹',zone:'جنوب',hoods:'عبدل‌آباد، خانی‌آباد نو، نعمت‌آباد، دولتخواه، اسماعیل‌آباد، شکوفه',path:'M425 425 L522 438 L522 522 L415 508',x:468,y:472},
{id:'tehran_20',name:'منطقه ۲۰',zone:'جنوب',hoods:'شهرری، دولت‌آباد، جوانمرد قصاب، صفائیه، سیزده آبان، دیلمان',path:'M522 475 L635 475 L655 568 L522 568',x:582,y:522},
{id:'tehran_21',name:'منطقه ۲۱',zone:'غرب',hoods:'تهرانسر، شهرک استقلال، شهرک آزادی، وردآورد، شهرک دانشگاه، شهرک پاسداران',path:'M45 255 L305 275 L305 365 L75 335',x:185,y:312},
{id:'tehran_22',name:'منطقه ۲۲',zone:'غرب',hoods:'دریاچه چیتگر، شهرک راه‌آهن، دهکده المپیک، شهرک گلستان، زیبادشت، چیتگر',path:'M35 175 L185 125 L280 135 L305 275 L45 255',x:175,y:205}
];
const ANDISHEH=[
{id:'andisheh_1',name:'فاز ۱ اندیشه',zone:'فاز ۱',hoods:'شهرک اندیشه؛ محدوده مستقل در جنوب',path:'M300 510 L420 492 L545 505 L585 555 L520 580 L365 578 L280 550',x:430,y:540},
{id:'andisheh_2',name:'فاز ۲ اندیشه',zone:'فاز ۲',hoods:'فاز دو، محدوده غربی و جنوب‌غربی شهر جدید',path:'M125 175 L185 225 L275 265 L330 330 L300 405 L205 438 L105 375 L75 270',x:205,y:330},
{id:'andisheh_3',name:'فاز ۳ اندیشه',zone:'فاز ۳',hoods:'فاز سه، محدوده جنوبی و جنوب‌شرقی شهر جدید',path:'M300 405 L330 330 L410 300 L500 315 L585 360 L655 405 L625 465 L520 490 L420 475 L330 455 L205 438',x:465,y:410},
{id:'andisheh_4',name:'فاز ۴ اندیشه',zone:'فاز ۴',hoods:'فاز چهار، محدوده مرکزی و شرقی شهر جدید',path:'M410 300 L475 245 L565 220 L650 235 L735 275 L760 350 L655 405 L585 360 L500 315',x:610,y:315},
{id:'andisheh_5',name:'فاز ۵ اندیشه',zone:'فاز ۵',hoods:'فاز پنج، محدوده کوچک شمالی و شمال‌شرقی',path:'M600 82 L730 105 L810 170 L790 245 L735 275 L650 235 L565 220 L575 145',x:700,y:185},
{id:'andisheh_6',name:'فاز ۶ اندیشه',zone:'فاز ۶',hoods:'فاز شش، محدوده شمالی و شمال‌غربی شهر جدید',path:'M150 95 L300 58 L455 62 L600 82 L575 145 L565 220 L475 245 L410 300 L330 330 L275 265 L185 225 L125 175',x:365,y:165}
];
/* Parand phase boundaries follow the supplied map without mirroring its geometry.
   Phase 0 is the rightmost polygon; numbering proceeds right-to-left through phase 6.
   Existing IDs parand_1…parand_6 remain the tariff keys; phase 0 has no tariff. */
const PARAND=[
{id:'parand_0',name:'فاز ۰ پرند',zone:'فاز ۰',hoods:'محدوده شرقی پرند',path:'M817 345 L869 313 L889 365 L882 410 L843 410 L720 443 L720 358',x:850,y:380},
{id:'parand_1',name:'فاز ۱ پرند',zone:'فاز ۱',hoods:'محدوده شرقی پرند',path:'M720 358 L817 345 L843 410 L720 443',x:775,y:395},
{id:'parand_2',name:'فاز ۲ پرند',zone:'فاز ۲',hoods:'محدوده شرقی-میانی پرند',path:'M603 352 L720 358 L720 443 L597 469',x:660,y:405},
{id:'parand_3',name:'فاز ۳ پرند',zone:'فاز ۳',hoods:'محدوده میانی-شرقی پرند',path:'M513 326 L603 352 L597 469 L519 475',x:555,y:405},
{id:'parand_4',name:'فاز ۴ پرند',zone:'فاز ۴',hoods:'محدوده میانی پرند',path:'M467 306 L513 326 L519 475 L402 475',x:465,y:390},
{id:'parand_5',name:'فاز ۵ پرند',zone:'فاز ۵',hoods:'محدوده غربی-میانی پرند',path:'M324 128 L467 190 L493 281 L467 306 L402 475 L247 449 L247 345 L285 242 L266 190',x:370,y:315},
{id:'parand_6',name:'فاز ۶ پرند',zone:'فاز ۶',hoods:'محدوده غربی پرند',path:'M23 235 L62 170 L149 105 L214 86 L295 109 L324 128 L266 190 L285 242 L247 345 L247 449 L195 439 L107 404 L58 345 L23 281',x:155,y:270}
];
const DEFAULT_ASSIGNMENTS={
reg_north:['tehran_1'],
reg_northwest:['tehran_2'],
reg_west:['tehran_5','tehran_22'],
reg_center:['tehran_6','tehran_7'],
reg_east:['tehran_4','tehran_8']
};
let city='tehran',activeAreaId='',activeZone='همه',mapSearch='',scrollFrame=0,areaFlowTimer=null,areaFlowToken=0,searchAutoTimer=null,searchAutoToken=0;
const allAreas=()=>city==='tehran'?TEHRAN:city==='andisheh'?ANDISHEH:PARAND;
const cityLabel=()=>city==='tehran'?'تهران':city==='andisheh'?'اندیشه':'پرند';
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const normalize=s=>String(s||'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[\u200c\u200f\u200e]/g,' ').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ').trim().toLowerCase();
function ensureAreaPricing(){
 if(!Array.isArray(appData.regions))return;
 const firstMigration=!appData.regions.some(r=>Array.isArray(r.areas));
 let north=appData.regions.find(r=>r.id==='reg_north');
 let region2=appData.regions.find(r=>r.id==='reg_northwest');
 if(north&&!region2){
  region2={id:'reg_northwest',name:'منطقه ۲ (غرب: سعادت‌آباد، شهرک غرب، طرشت، گیشا، مرزداران، ستارخان)',kidsBase:north.kidsBase,adultBase:north.adultBase,extraStylePrice:north.extraStylePrice,areas:[]};
  appData.regions.splice(appData.regions.indexOf(north)+1,0,region2);
 }
 appData.regions.forEach(r=>{
  if(!Array.isArray(r.areas))r.areas=firstMigration?(DEFAULT_ASSIGNMENTS[r.id]||[]).slice():[];
 });
 north=appData.regions.find(r=>r.id==='reg_north');
 region2=appData.regions.find(r=>r.id==='reg_northwest');
 if(north&&region2){
  north.areas=north.areas.filter(id=>id!=='tehran_2');
  const existingOwner=appData.regions.find(r=>r.areas.includes('tehran_2'));
  if(!existingOwner)region2.areas.push('tehran_2');
 }
}
const GYM20_SPECIAL_TARIFF_AREA_IDS=new Set(['tehran_2','tehran_3','tehran_4','tehran_5','tehran_6','tehran_7','tehran_8','tehran_9','tehran_10','tehran_11','tehran_12','tehran_13','tehran_14','tehran_15','tehran_16','tehran_17','tehran_18','tehran_19','tehran_20','tehran_21','tehran_22','andisheh_1','andisheh_2','andisheh_3','andisheh_4','andisheh_5','andisheh_6','parand_1','parand_2','parand_3','parand_4','parand_5','parand_6']);
function ownerOf(areaId){
 const assigned=(appData.regions||[]).find(r=>Array.isArray(r.areas)&&r.areas.includes(areaId));
 if(assigned)return assigned;
 if(GYM20_SPECIAL_TARIFF_AREA_IDS.has(String(areaId)))return {id:'reg_tariff_special',name:'تعرفه ویژه مناطق منتخب',kidsBase:0,adultBase:0,extraStylePrice:0,areas:[areaId]};
 return null;
}
function updateSelectedTitle(area){
 const el=document.getElementById('customRegionSelectedText');
 if(el)el.textContent=area?('📍 '+area.name+' · '+(cityLabel())):((appData.regions||[]).find(r=>r.id===currentRegionId)?.name||'📍 انتخاب شهر و محدوده');
}
function updatePricingStatus(area){
 const status=document.getElementById('gym20AreaPricingStatus');
 if(!status)return;
 const group=area?ownerOf(area.id):null;
 if(!area){status.textContent='برای انتخاب محدوده، فقط روی نقشه بزنید.';status.className='gym20-area-status';}
 else if(group){status.textContent='تعرفه فعال این محدوده: '+area.name+' ('+area.hoods+')';status.className='gym20-area-status is-ready';}
 else{status.textContent='برای '+area.name+' هنوز تعرفه‌ای تعریف نشده است. لطفاً محدوده دیگری انتخاب کنید یا با مدیریت تماس بگیرید.';status.className='gym20-area-status is-missing';}
}
function paintSelection(){
 const areas=allAreas();
 document.querySelectorAll('#gym20AreaPickerHost .gym20-map-node').forEach(n=>n.classList.toggle('active',n.dataset.areaId===activeAreaId));
 document.querySelectorAll('#gym20AreaPickerHost .gym20-area-item').forEach(n=>n.classList.toggle('active',n.dataset.areaId===activeAreaId));
 const area=areas.find(a=>a.id===activeAreaId)||null;
 updateSelectedTitle(area);updatePricingStatus(area);
 const root=document.querySelector('#gym20AreaPickerHost .gym20-area-picker');if(root)updateAreaChrome(root);
}
function applyAreaSelection(area,fromScroll){
 if(!area)return;
 activeAreaId=area.id;
 window.gym20SelectedAreaInfo={id:area.id,city:cityLabel(),name:area.name,hoods:area.hoods};
 const group=ownerOf(area.id);
 currentRegionId=group?group.id:'';
 const dependent=document.getElementById('regionDependentContent');
 if(dependent)dependent.style.display=group?'':'none';
 if(typeof updateRegionDependentVisibility==='function')updateRegionDependentVisibility();
 if(group&&typeof updateClassStatusAndStylesFlow==='function'){updateClassStatusAndStylesFlow();if(typeof calculatePrice==='function')calculatePrice();}
 else if(typeof calculatePrice==='function')calculatePrice();
 paintSelection();
 if(!fromScroll&&group){
  const menu=document.getElementById('customRegionMenu'),trigger=document.getElementById('customRegionTrigger');
  if(menu){menu.classList.remove('open');menu.style.display='none';menu.style.visibility='hidden';menu.style.pointerEvents='none';}
  if(trigger){trigger.classList.remove('open');trigger.setAttribute('aria-expanded','false');}
  const content=document.getElementById('regionDependentContent');
  if(content)content.scrollIntoView({behavior:'smooth',block:'start'});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(typeof window.gym20GuidedFlowStart==='function')window.gym20GuidedFlowStart();
   else window.dispatchEvent(new CustomEvent('gym20:region-selected',{detail:{regionId:currentRegionId,areaId:area.id}}));
  }));
 }
}
window.gym20StartAreaSelectionById=function(id){
 const key=String(id==null?'':id).trim();
 const area=allAreas().find(a=>String(a.id)===key||String(a.id).split('_').pop()===key||String(a.name)===key);
 if(!area)return false;
 startAreaSelectionFlow(area);
 return true;
};
function startAreaSelectionFlow(target){
 if(!target)return;
 const token=++areaFlowToken;
 window.__gym20AreaFlowActive=true;
 if(areaFlowTimer)clearTimeout(areaFlowTimer);
 areaFlowTimer=null;
 const areas=allAreas();
 const targetIndex=areas.findIndex(a=>a.id===target.id);
 let startIndex=0; // Every explicit map/list tap animates visibly from area 1 to the chosen area.
 const direction=targetIndex>=startIndex?1:-1;
 const steps=[];
 for(let i=startIndex;i!==targetIndex;i+=direction)steps.push(i);
 steps.push(targetIndex);
 let step=0;
 const paintNext=()=>{
  if(token!==areaFlowToken)return;
  const area=areas[steps[step]];
  if(area){activeAreaId=area.id;paintSelection();}
  step++;
  if(step<steps.length){
   areaFlowTimer=setTimeout(paintNext,85);
   return;
  }
  applyAreaSelection(target,true);
  // محدوده بدون تعرفه انتخاب می‌شود اما وارد مرحله قیمت‌گذاری نمی‌شویم.
  if(!ownerOf(target.id)){window.__gym20AreaFlowActive=false;return;}
  // مکث ۲.۵ ثانیه‌ای پس از رسیدن نشانگر به محدوده لمس‌شده
  areaFlowTimer=setTimeout(()=>{
   if(token!==areaFlowToken)return;
   const content=document.getElementById('regionDependentContent');
   if(content)content.scrollIntoView({behavior:'smooth',block:'start'});
   const started=Date.now();
   const waitForArrival=()=>{
    if(token!==areaFlowToken)return;
    const reached=!content||content.getBoundingClientRect().top<=140||Date.now()-started>=2600;
    if(!reached){requestAnimationFrame(waitForArrival);return;}
    if(typeof window.gym20GuidedFlowStart==='function')window.gym20GuidedFlowStart();
    else window.dispatchEvent(new CustomEvent('gym20:region-selected',{detail:{regionId:currentRegionId,areaId:target.id}}));
    // ده ثانیه پس از رسیدن اسکرول به بخش بزرگسالان، کشو بسته می‌شود
    areaFlowTimer=setTimeout(()=>{
     if(token!==areaFlowToken)return;
     const menu=document.getElementById('customRegionMenu');
     const trigger=document.getElementById('customRegionTrigger');
     if(menu){menu.classList.remove('open');menu.style.display='none';menu.style.visibility='hidden';menu.style.pointerEvents='none';}
     if(trigger){trigger.classList.remove('open');trigger.setAttribute('aria-expanded','false');}
     window.__gym20AreaFlowActive=false;
    },10000);
   };
   requestAnimationFrame(waitForArrival);
  },2500);
 };
 paintNext();
}
function renderZones(root){
 const bar=root.querySelector('.gym20-area-zones');if(!bar)return;
 const zones=city==='tehran'?['همه','شمال','غرب','مرکز','شرق','جنوب']:['همه',...(city==='parand'?['فاز ۰']:[]),'فاز ۱','فاز ۲','فاز ۳','فاز ۴','فاز ۵','فاز ۶'];
 bar.innerHTML='';
 zones.forEach(z=>{
  const b=document.createElement('button');b.type='button';b.className='gym20-area-zone'+(activeZone===z?' active':'');b.textContent=z;b.dataset.zone=z;bar.appendChild(b);
 });
}
function renderMap(root){
 const svg=root.querySelector('.gym20-area-map');if(!svg)return;
 svg.innerHTML='';
 allAreas().forEach(a=>{
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');
  g.setAttribute('class','gym20-map-node'+(a.id===activeAreaId?' active':'')+(city==='parand'?' parand-phase-'+a.id.split('_').pop():''));
  g.dataset.areaId=a.id;
  (city==='parand'?[[24,'gym20-map-under'],[13,'gym20-map-wall'],[0,'gym20-map-top']]:[[17,'gym20-map-under'],[9,'gym20-map-wall'],[0,'gym20-map-top']]).forEach(pair=>{
   const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',a.path);p.setAttribute('transform','translate(0 '+pair[0]+')');p.setAttribute('class',pair[1]);g.appendChild(p);
  });
  const t=document.createElementNS(svg.namespaceURI,'text');t.setAttribute('x',a.x);t.setAttribute('y',a.y);t.setAttribute('class','gym20-map-label');t.textContent=city==='tehran'?a.id.split('_')[1]:a.zone.replace('فاز ','');g.appendChild(t);
  g.addEventListener('click',()=>startAreaSelectionFlow(a));
  svg.appendChild(g);
 });
 applyMapEmphasis(root);
}
function applyMapEmphasis(root){
 const q=normalize(mapSearch);
 root.querySelectorAll('.gym20-map-node').forEach(n=>{
  const a=allAreas().find(x=>x.id===n.dataset.areaId);if(!a)return;
  const zoneHit=activeZone==='همه'||a.zone===activeZone;
  const searchHit=!q||normalize(a.name+' '+a.zone+' '+a.hoods).includes(q);
  n.classList.toggle('dim',!zoneHit||!searchHit);
  n.classList.toggle('search-hit',!!q&&searchHit);
 });
}
function renderAreaList(root){
 const list=root.querySelector('.gym20-area-list');if(!list)return;
 const q=normalize(mapSearch);
 const matches=allAreas().filter(a=>(activeZone==='همه'||a.zone===activeZone)&&(!q||normalize(a.name+' '+a.zone+' '+a.hoods).includes(q)));
 list.innerHTML='';
 matches.forEach(a=>{
  const b=document.createElement('button');b.type='button';b.className='gym20-area-item'+(a.id===activeAreaId?' active':'');b.dataset.areaId=a.id;
  const top=document.createElement('span');top.className='gym20-area-item-top';top.textContent=a.name;
  const sub=document.createElement('span');sub.className='gym20-area-item-sub';sub.textContent=a.zone+' · '+a.hoods;
  const mark=document.createElement('span');mark.className='gym20-area-item-check';mark.textContent='✓';
  b.append(top,sub,mark);b.addEventListener('click',()=>startAreaSelectionFlow(a));list.appendChild(b);
 });
 applyMapEmphasis(root);
}
function renderAreaPicker(){
 const menu=document.getElementById('customRegionMenu');if(!menu)return;
 const regionCard=document.getElementById('regionSelectionCard');if(!regionCard)return;
 let host=document.getElementById('gym20AreaPickerHost');
 if(!host){host=document.createElement('div');host.id='gym20AreaPickerHost';host.className='gym20-area-picker-host';}
 /* Keep the map as a true sibling of the whole region card, not inside the card or dropdown. */
 if(host.parentElement!==regionCard.parentElement||host.previousElementSibling!==regionCard)regionCard.insertAdjacentElement('afterend',host);
 const old=host.querySelector('.gym20-area-picker');if(old)old.remove();
 const wheel=menu.querySelector('#customRegionWheelList');if(wheel)wheel.style.display='none';
 const dependent=document.getElementById('regionDependentContent');if(dependent){const initial=allAreas().find(a=>a.id===activeAreaId);dependent.style.display=initial&&ownerOf(initial.id)?'':'none';}
 const root=document.createElement('section');root.className='gym20-area-picker';
 root.innerHTML='<div class="gym20-area-head"><div class="gym20-city-switch" role="group" aria-label="انتخاب شهر"><button type="button" data-city="tehran" class="gym20-city-btn">تهران</button><button type="button" data-city="andisheh" class="gym20-city-btn">اندیشه</button><button type="button" data-city="parand" class="gym20-city-btn">پرند</button></div><span class="gym20-area-counter"></span></div><div class="gym20-area-map-side"><div class="gym20-area-viewport"><div class="gym20-area-compass"></div><div class="gym20-area-hud"><b></b><span></span></div><svg class="gym20-area-map" viewBox="0 0 920 600" role="img" aria-label="نقشه شماتیک مناطق تهران، فازهای اندیشه و فازهای پرند؛ برای انتخاب، محدوده را لمس کنید"></svg><div class="gym20-area-legend"><span>نقشه شماتیک نمایشی</span><span>انتخاب محدوده فقط از روی نقشه</span></div></div></div><input class="gym20-area-search" type="search" placeholder="جستجوی منطقه یا محله..." autocomplete="off"><div id="gym20AreaPricingStatus" class="gym20-area-status">برای انتخاب محدوده، روی نقشه بزنید.</div>';
 host.appendChild(root);
 /* The map picker is permanently visible outside the legacy dropdown. */
 host.style.display='block';
 const cityButtons=root.querySelectorAll('[data-city]');
 cityButtons.forEach(b=>{b.classList.toggle('active',b.dataset.city===city);b.addEventListener('click',()=>{
  if(city===b.dataset.city)return;
  city=b.dataset.city;activeAreaId='';activeZone='همه';mapSearch='';window.gym20SelectedAreaInfo=null;currentRegionId='';
  const dependent=document.getElementById('regionDependentContent');if(dependent)dependent.style.display='none';
  if(typeof updateRegionDependentVisibility==='function')updateRegionDependentVisibility();
  root.querySelector('.gym20-area-search').value='';
  cityButtons.forEach(x=>x.classList.toggle('active',x===b));
  updateAreaChrome(root);renderMap(root);paintSelection();
 });});
 const search=root.querySelector('.gym20-area-search');
 search.value=mapSearch;
 search.addEventListener('input',()=>{
  mapSearch=search.value;
  applyMapEmphasis(root);
  if(searchAutoTimer)clearTimeout(searchAutoTimer);
  const token=++searchAutoToken;
  const query=normalize(mapSearch);
  if(!query)return;
  const matches=allAreas().filter(a=>(activeZone==='همه'||a.zone===activeZone)&&normalize(a.name+' '+a.zone+' '+a.hoods).includes(query));
  if(matches.length!==1||!ownerOf(matches[0].id))return;
  const match=matches[0];
  searchAutoTimer=setTimeout(()=>{
   if(token!==searchAutoToken||normalize(search.value)!==query)return;
   const stillMatches=allAreas().filter(a=>(activeZone==='همه'||a.zone===activeZone)&&normalize(a.name+' '+a.zone+' '+a.hoods).includes(query));
   if(stillMatches.length!==1||stillMatches[0].id!==match.id||!ownerOf(match.id))return;
   if(areaFlowTimer)clearTimeout(areaFlowTimer);
   areaFlowTimer=null;areaFlowToken++;window.__gym20AreaFlowActive=false;
   applyAreaSelection(match,false);
  },4000);
 });
 updateAreaChrome(root);renderMap(root);paintSelection();
}
function updateAreaChrome(root){
 root.classList.toggle('is-parand',city==='parand');
 const count=root.querySelector('.gym20-area-counter');if(count)count.textContent=city==='tehran'?'۲۲ منطقه':city==='parand'?'۷ فاز':'۶ فاز';
 const compass=root.querySelector('.gym20-area-compass');if(compass)compass.textContent=city==='tehran'?'N · شمال':cityLabel()+' · فازها';
 const hud=root.querySelector('.gym20-area-hud');const a=allAreas().find(x=>x.id===activeAreaId);
 if(hud){hud.querySelector('b').textContent=a?a.name:(city==='tehran'?'نقشه مناطق تهران':'نقشه فازهای '+cityLabel());hud.querySelector('span').textContent=a?a.hoods:'برای انتخاب، روی یکی از محدوده‌ها بزنید';}
 const search=root.querySelector('.gym20-area-search');if(search)search.placeholder=city==='tehran'?'جستجوی منطقه یا محله در تهران...':'جستجوی فاز یا محدوده '+cityLabel()+'...';
}
function renderAdminAreaAssignments(){
 const container=document.getElementById('adminRegionAreasContainer');if(!container)return;
 const group=(appData.regions||[]).find(r=>String(r.id)===String(adminActiveRegionId));
 if(!group){container.style.display='none';container.innerHTML='';return;}
 if(!Array.isArray(group.areas))group.areas=[];
 container.style.display='block';container.innerHTML='';
 const title=document.createElement('div');title.className='gym20-admin-area-title';title.textContent='محدوده‌های مشمول این تعرفه';container.appendChild(title);
 const hint=document.createElement('div');hint.className='gym20-admin-area-hint';hint.textContent='چند منطقه یا فاز را تیک بزن. هر محدوده فقط به یک گروه تعرفه تعلق می‌گیرد؛ انتخاب آن در این گروه، از گروه قبلی منتقل می‌شود.';container.appendChild(hint);
 [['تهران',TEHRAN],['اندیشه',ANDISHEH],['پرند',PARAND]].forEach(([cityName,items])=>{
  const section=document.createElement('div');section.className='gym20-admin-area-city';
  const head=document.createElement('div');head.className='gym20-admin-area-city-title';head.textContent=cityName;section.appendChild(head);
  const grid=document.createElement('div');grid.className='gym20-admin-area-grid';
  items.forEach(a=>{
   const owner=ownerOf(a.id),checked=owner&&String(owner.id)===String(group.id);
   const label=document.createElement('label');label.className='gym20-admin-area-option'+(checked?' selected':'');
   const input=document.createElement('input');input.type='checkbox';input.checked=!!checked;
   input.addEventListener('change',()=>{
    (appData.regions||[]).forEach(r=>{if(!Array.isArray(r.areas))r.areas=[];r.areas=r.areas.filter(id=>id!==a.id);});
    if(input.checked)group.areas.push(a.id);
    renderAdminAreaAssignments();
    if(activeAreaId===a.id){applyAreaSelection(a,true);}
   });
   const name=document.createElement('span');name.textContent=a.name;
   const detail=document.createElement('small');detail.textContent=owner&&!checked?'در تعرفه: '+owner.name:a.zone;
   label.append(input,name,detail);grid.appendChild(label);
  });
  section.appendChild(grid);container.appendChild(section);
 });
 const total=(group.areas||[]).length;
 const count=document.createElement('div');count.className='gym20-admin-area-count';count.textContent=fa(total)+' محدوده به این تعرفه متصل است.';container.appendChild(count);
}
window.gym20EnsureAreaPricing=ensureAreaPricing;
window.gym20RenderAreaPicker=renderAreaPicker;
window.gym20RenderAdminAreaAssignments=renderAdminAreaAssignments;
window.gym20SelectedAreaInfo=null;
ensureAreaPricing();
if(typeof loadActiveRegionDataIntoForm==='function'){
 const oldLoadActiveRegionDataIntoForm=loadActiveRegionDataIntoForm;
 loadActiveRegionDataIntoForm=function(){oldLoadActiveRegionDataIntoForm();renderAdminAreaAssignments();};
}
if(typeof onActiveRegionFieldInput==='function'){
 const oldOnActiveRegionFieldInput=onActiveRegionFieldInput;
 onActiveRegionFieldInput=function(){oldOnActiveRegionFieldInput();renderAdminAreaAssignments();};
}
const renderInitialAreaPicker=()=>{
 if(typeof renderCustomRegionDropdown==='function')renderCustomRegionDropdown();
 renderAreaPicker();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderInitialAreaPicker,{once:true});
else renderInitialAreaPicker();
})();