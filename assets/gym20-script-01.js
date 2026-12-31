
let appData = {}, selectedThemeKey = "stealth", currentRegionId = "", currentClassMode = "", currentAge = "adult", currentClassType = "normal", currentSessions = "8", selectedStyles = [], currentEditingRuleKey = "online", adminActiveEditingClassType = "normal", adminActiveRegionId = "", adminTgRecipients = [];
let classTypeWasChosen = false;

const regionDependentContentEl = document.getElementById('regionDependentContent'), stylesListEl = document.getElementById('stylesList'), finalPriceEl = document.getElementById('finalPrice'), priceBreakdownEl = document.getElementById('priceBreakdown'), acceptRulesEl = document.getElementById('acceptRules'), paymentSectionEl = document.getElementById('paymentSection'), toastEl = document.getElementById('toast'), classStatusNoticeBoxEl = document.getElementById('classStatusNoticeBox'), classNormalFlowContainerEl = document.getElementById('classNormalFlowContainer'), classRegistrationFlowEl = document.getElementById('classRegistrationFlow');
const customRegionDropdownEl = document.getElementById('customRegionDropdown'), customRegionTriggerEl = document.getElementById('customRegionTrigger'), customRegionMenuEl = document.getElementById('customRegionMenu'), customRegionSelectedTextEl = document.getElementById('customRegionSelectedText');

function safeSetText(id, val){
 const el=document.getElementById(id);if(!el||val===undefined||val===null)return;
 el.innerText=val;
}
function setAnimatedTuitionPrice(value){
 const el=document.getElementById('finalPrice');
 if(!el)return;
 const text=String(value??'');
 const hasCurrency=text.endsWith('تومان');
 const amount=hasCurrency?text.slice(0,-'تومان'.length).trimEnd():text;
 const currency=hasCurrency?'تومان':'';
 const digits=(amount.match(/[۰-۹]/g)||[]);
 const previous=el.dataset.g20AmountDigits||'';
 const previousDigits=previous.match(/[۰-۹]/g)||[];
 const isInitial=!previousDigits.length;
 const fastStep=30;
 const slowStep=85;
 const plans=digits.map((digit,index)=>{
  const target='۰۱۲۳۴۵۶۷۸۹'.indexOf(digit);
  const previousValue=previousDigits[index]?'۰۱۲۳۴۵۶۷۸۹'.indexOf(previousDigits[index]):0;
  const changed=previousDigits.length>0&&previousDigits[index]!==digit;
  // First amount: all digits roll up from zero. Later, only the changed
  // digit advances by its actual increment; zeroes to its right make a full loop.
  const animate=isInitial||changed||(!changed&&target===0&&index>0);
  if(!animate)return {animate:false,target,start:target,steps:0,duration:0,stepDuration:0};
  const start=isInitial?0:previousValue;
  const steps=isInitial?(target===0?10:target):(changed?(target-previousValue+10)%10:10);
  const stepDuration=target===0?fastStep:slowStep;
  return {animate:true,target,start,steps,duration:steps*stepDuration,stepDuration};
 });
 // Cascade right-to-left: the next digit starts when its right neighbor reaches 5.
 const delays=new Array(digits.length).fill(0);
 for(let i=digits.length-2;i>=0;i--){
  const right=plans[i+1];
  delays[i]=delays[i+1]+(right.animate?Math.min(5,right.steps)*right.stepDuration:0);
 }
 const fragment=document.createDocumentFragment();
 const amountEl=document.createElement('span');
 amountEl.className='g20-speed-counter-amount';
 amountEl.dir='ltr';
 amountEl.setAttribute('aria-label',amount);
 let digitIndex=0;
 for(const char of amount){
  if(/[۰-۹]/.test(char)){
   const plan=plans[digitIndex];
   if(!plan.animate){
    amountEl.appendChild(document.createTextNode(char));
   }else{
    const windowEl=document.createElement('span');
    windowEl.className='g20-speed-counter-window';
    windowEl.setAttribute('aria-label',char);
    const roller=document.createElement('span');
    roller.className='g20-speed-counter-roller';
    roller.setAttribute('aria-hidden','true');
    for(let n=0;n<=plan.steps;n++){
     const cell=document.createElement('span');
     cell.className='g20-speed-counter-digit';
     cell.textContent='۰۱۲۳۴۵۶۷۸۹'[(plan.start+n)%10];
     roller.appendChild(cell);
    }
    roller.style.setProperty('--g20-roll-steps',String(plan.steps));
    roller.style.setProperty('--g20-roll-duration',plan.duration+'ms');
    roller.style.setProperty('--g20-roll-delay',delays[digitIndex]+'ms');
    roller.style.setProperty('--g20-roll-distance',(-plan.steps*1.16)+'em');
    const finalDigit=char;
    const finishRoll=()=>{
     if(windowEl.firstChild===roller)windowEl.replaceChildren(document.createTextNode(finalDigit));
    };
    roller.addEventListener('animationend',finishRoll,{once:true});
    windowEl.appendChild(roller);
    amountEl.appendChild(windowEl);
    // Fallback also finalizes the DOM when reduced-motion disables CSS animation.
    setTimeout(finishRoll,plan.duration+delays[digitIndex]+100);
   }
   digitIndex++;
  }else{
   amountEl.appendChild(document.createTextNode(char));
  }
 }
 fragment.appendChild(amountEl);
 if(currency){
  fragment.appendChild(document.createTextNode(' '));
  const currencyEl=document.createElement('span');
  currencyEl.className='g20-speed-counter-currency';
  currencyEl.dir='rtl';
  currencyEl.textContent=currency;
  fragment.appendChild(currencyEl);
 }
 el.replaceChildren(fragment);
 el.dataset.g20Amount=amount;
 el.dataset.g20AmountDigits=digits.join('');
}
function safeSetValue(id, val){const el=document.getElementById(id);if(el&&val!==undefined&&val!==null)el.value=val;}

function toEnglishDigits(s){return (s||'').toString().replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));}
function formatTomanPersian(n){if(!n)return "۰ تومان";return Number(n).toLocaleString('en-US').replace(/\d/g,d=>['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'][d])+' تومان';}
function formatNumberEn(n){return n?Number(n.toString().replace(/\D/g,"")).toLocaleString('en-US'):"";}
function parsePureNumber(s){return Number(toEnglishDigits(s).replace(/\D/g,""))||0;}
function formatRegionDisplayName(r){if(!r)return {title:'',desc:''};const m=r.match(/^(.*?)\((.*?)\)$/);return m?{title:m[1].trim(),desc:m[2].trim()}:{title:r.trim(),desc:''};}

function cleanTelegramUsername(input) {
    if (!input) return '';
    return input.trim()
        .replace(/https?:\/\/t\.me\//i, '')
        .replace(/https?:\/\/telegram\.me\//i, '')
        .replace(/^@+/, '')
        .split('/')[0]
        .split('?')[0]
        .trim();
}

// Clipboard helper: keep the legacy copy command synchronous for iOS Safari.
function safeCopyToClipboard(text, onSuccess) {
    if (!text) return false;
    const value = String(text);
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent || '') ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    // Call the modern API directly inside the tap handler (no await or timer).
    if (navigator.clipboard && window.isSecureContext) {
        try {
            const pending = navigator.clipboard.writeText(value);
            pending.then(() => {
                if (onSuccess) onSuccess();
            }).catch(err => {
                console.warn('Clipboard API failed; trying selection fallback', err);
                fallbackCopy(value, onSuccess);
            });
            return true;
        } catch (err) {
            // Continue synchronously to the legacy path below.
        }
    }

    return fallbackCopy(value, onSuccess);
}

function fallbackCopy(text, onSuccess) {
    const field = document.createElement('textarea');
    field.value = String(text);
    field.setAttribute('aria-hidden', 'true');
    field.setAttribute('autocomplete', 'off');
    field.setAttribute('autocorrect', 'off');
    field.setAttribute('autocapitalize', 'off');
    field.spellcheck = false;
    field.tabIndex = -1;
    // iOS Safari requires a selectable, focusable element in the rendered
    // viewport. Keep it transparent but not display:none/off-screen.
    field.style.cssText = 'position:fixed;top:8px;left:8px;width:2px;height:2px;padding:0;border:0;opacity:0.02;font-size:16px;z-index:2147483647;background:transparent;color:transparent;pointer-events:none;';
    document.body.appendChild(field);

    let copied = false;
    try {
        field.focus();
        field.select();
        field.setSelectionRange(0, field.value.length);
        copied = document.execCommand('copy') === true;
    } catch (err) {
        console.error('Copy failed', err);
    } finally {
        field.blur();
        field.remove();
    }

    if (copied && onSuccess) onSuccess();
    return copied;
}

function selectTheme(t){selectedThemeKey=t;document.body.setAttribute('data-color-theme',t);document.querySelectorAll('.theme-card-option').forEach(e=>e.classList.remove('selected'));const c=document.getElementById('themeOpt_'+t);if(c)c.classList.add('selected');}
function switchSubTextTab(id){document.querySelectorAll('#textsTab .sub-text-panel').forEach(p=>p.classList.remove('active'));document.querySelectorAll('#textsTab .sub-tab-btn').forEach(b=>b.classList.remove('active'));const p=document.getElementById(id);if(p)p.classList.add('active');if(window.event)window.event.target.classList.add('active');}
function switchStylesSubTab(id){document.querySelectorAll('#stylesTab .sub-text-panel').forEach(p=>p.classList.remove('active'));document.querySelectorAll('#stylesTab > .sub-tab-group > .sub-tab-btn').forEach(b=>b.classList.remove('active'));const p=document.getElementById(id);if(p)p.classList.add('active');if(window.event)window.event.target.classList.add('active');}
function jalaliToGregorian(jy,jm,jd){jy=Number(jy);jm=Number(jm);jd=Number(jd);if(!jy||!jm||!jd||jm<1||jm>12||jd<1||jd>31)return null;var gy=(jy<=979)?621:1600;jy-=(jy<=979)?0:979;var days=(365*jy)+(Math.floor(jy/33)*8)+(Math.floor(((jy%33)+3)/4))+78+jd+((jm<7)?(jm-1)*31:((jm-7)*30)+186);gy+=400*Math.floor(days/146097);days%=146097;if(days>36524){gy+=100*Math.floor(--days/36524);days%=36524;if(days>=365)days++;}gy+=4*Math.floor(days/1461);days%=1461;gy+=Math.floor((days-1)/365);if(days>365)days=(days-1)%365;var gd=days+1;var sal_a=[0,31,((gy%4===0&&gy%100!==0)||(gy%400===0))?29:28,31,30,31,30,31,31,30,31,30,31];var gm;for(gm=0;gm<13;gm++){var v=sal_a[gm];if(gd<=v)break;gd -= v;}return gy+'-'+String(gm).padStart(2,'0')+'-'+String(gd).padStart(2,'0');}

const birthInput = document.getElementById('regBirthDateShamsi');
(function initJalaliBirthCalendar(){
    const input=birthInput, pop=document.getElementById('gym20BirthPopover'), open=document.getElementById('gym20BirthOpen');
    const daysEl=document.getElementById('gym20BirthDays'), monthEl=document.getElementById('gym20BirthMonth'), yearEl=document.getElementById('gym20BirthYear');
    const monthMenu=document.getElementById('gym20BirthMonthMenu'), yearMenu=document.getElementById('gym20BirthYearMenu');
    if(!input||!pop||!open||!daysEl||!monthEl||!yearEl||!monthMenu||!yearMenu)return;
    const monthNames=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
    const nowParts=new Intl.DateTimeFormat('en-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date());
    const part=k=>Number(nowParts.find(p=>p.type===k)?.value||0);
    const today={y:part('year'),m:part('month'),d:part('day')};
    let view={y:today.y,m:today.m};
    const parsed=()=>{const p=toEnglishDigits(input.value||'').split('/').map(Number);return p.length===3&&p.every(Boolean)?{y:p[0],m:p[1],d:p[2]}:null;};
    const selected=parsed();
    if(selected)view={y:selected.y,m:selected.m};
    const minYear=Math.max(1200,today.y-100), maxYear=today.y;
    function fillMenu(menu,items,selectedValue){
        menu.innerHTML=items.map(item=>'<button type="button" class="gym20-birth-select-option" role="option" style="font-family:Vazirmatn,sans-serif!important;font-size:8px!important;line-height:1.25!important;letter-spacing:normal!important;word-spacing:normal!important;margin:0!important;white-space:nowrap" data-value="'+item.value+'" aria-selected="'+(Number(item.value)===Number(selectedValue))+'">'+item.label+'</button>').join('');
    }
    function closeSelectMenus(except){
        [[monthEl,monthMenu],[yearEl,yearMenu]].forEach(([trigger,menu])=>{if(menu!==except){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}});
    }
    function toggleSelectMenu(trigger,menu){
        const willOpen=menu.hidden;
        closeSelectMenus(menu);
        menu.hidden=!willOpen;
        trigger.setAttribute('aria-expanded',String(willOpen));
        if(willOpen){
            const active=menu.querySelector('[aria-selected="true"]');
            if(active)active.scrollIntoView({block:'nearest'});
        }
    }
    function refreshSelectMenus(){
        fillMenu(monthMenu,monthNames.map((label,i)=>({value:i+1,label})),view.m);
        fillMenu(yearMenu,Array.from({length:maxYear-minYear+1},(_,i)=>{const y=maxYear-i;return {value:y,label:String(y)};}),view.y);
        monthEl.querySelector('span').textContent=monthNames[view.m-1];
        yearEl.querySelector('span').textContent=String(view.y);
    }
    refreshSelectMenus();
    const daysInMonth=(y,m)=>{if(m<=6)return 31;if(m<=11)return 30;const next=jalaliToGregorian(y+1,1,1),start=jalaliToGregorian(y,12,1);return Math.round((new Date(next+'T00:00:00Z')-new Date(start+'T00:00:00Z'))/86400000);};
    const toFa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
    function render(){
        refreshSelectMenus();daysEl.innerHTML='';
        const first=jalaliToGregorian(view.y,view.m,1), offset=(new Date(first+'T00:00:00Z').getUTCDay()+1)%7;
        for(let i=0;i<offset;i++){const blank=document.createElement('span');daysEl.appendChild(blank);}
        const count=daysInMonth(view.y,view.m),sel=parsed();
        for(let d=1;d<=count;d++){
            const b=document.createElement('button');b.type='button';b.textContent=toFa(d);
            const future=view.y>today.y||(view.y===today.y&&(view.m>today.m||(view.m===today.m&&d>today.d)));
            b.disabled=future;
            if(sel&&sel.y===view.y&&sel.m===view.m&&sel.d===d)b.classList.add('selected');
            b.addEventListener('click',()=>{input.value=String(view.y).padStart(4,'0')+'/'+String(view.m).padStart(2,'0')+'/'+String(d).padStart(2,'0');close();input.dispatchEvent(new Event('change',{bubbles:true}));});
            daysEl.appendChild(b);
        }
    }
    function positionPopover(){
        if(pop.hidden)return;
        const rect=input.getBoundingClientRect();
        const width=Math.min(280,Math.max(220,window.innerWidth-20));
        const left=Math.max(12,Math.min(rect.right-width,window.innerWidth-width-12));
        const estimatedHeight=pop.offsetHeight||330;
        let top=rect.bottom+7;
        if(top+estimatedHeight>window.innerHeight-12&&rect.top-estimatedHeight-7>=12)top=rect.top-estimatedHeight-7;
        pop.style.width=width+'px';
        pop.style.left=left+'px';
        pop.style.right='auto';
        pop.style.top=Math.max(12,top)+'px';
    }
    function show(){pop.hidden=false;input.setAttribute('aria-expanded','true');render();requestAnimationFrame(positionPopover);}
    function close(){closeSelectMenus();pop.hidden=true;input.setAttribute('aria-expanded','false');}
    function shift(delta){let m=view.m+delta;if(m<1){m=12;view.y--;}if(m>12){m=1;view.y++;}if(view.y>=minYear&&view.y<=maxYear){view.m=m;render();}}
    open.addEventListener('click',()=>pop.hidden?show():close());input.addEventListener('click',show);
    document.getElementById('gym20BirthPrev')?.addEventListener('click',()=>shift(-1));
    document.getElementById('gym20BirthNext')?.addEventListener('click',()=>shift(1));
    monthEl.addEventListener('click',()=>toggleSelectMenu(monthEl,monthMenu));
    yearEl.addEventListener('click',()=>toggleSelectMenu(yearEl,yearMenu));
    monthMenu.addEventListener('click',e=>{e.stopPropagation();const option=e.target.closest('[data-value]');if(!option)return;view.m=Number(option.dataset.value);closeSelectMenus();render();});
    yearMenu.addEventListener('click',e=>{e.stopPropagation();const option=e.target.closest('[data-value]');if(!option)return;view.y=Number(option.dataset.value);closeSelectMenus();render();});
    pop.addEventListener('click',e=>e.stopPropagation());
    document.addEventListener('click',e=>{if(!e.target.closest('.gym20-birth-select-wrap'))closeSelectMenus();});
    document.getElementById('gym20BirthClear')?.addEventListener('click',()=>{input.value='';close();});
    document.getElementById('gym20BirthToday')?.addEventListener('click',()=>{view={...today};input.value=String(today.y).padStart(4,'0')+'/'+String(today.m).padStart(2,'0')+'/'+String(today.d).padStart(2,'0');close();input.dispatchEvent(new Event('change',{bubbles:true}));});
    document.addEventListener('click',e=>{if(!e.target.closest('#gym20BirthPicker'))close();});
    window.addEventListener('resize',positionPopover,{passive:true});
    window.addEventListener('scroll',positionPopover,{passive:true,capture:true});
    render();
})();

function renderCustomRegionDropdown(){
    if(!customRegionMenuEl||!customRegionSelectedTextEl)return;
    customRegionMenuEl.innerHTML="";
    const regions=appData.regions||[];
    const act=regions.find(r=>r.id===currentRegionId);
    if(act){const p=formatRegionDisplayName(act.name);customRegionSelectedTextEl.innerHTML=`<span style="color:var(--neon-blue);font-weight:800;font-size:.75rem;">📍 ${p.title}</span>${p.desc?`<span style="font-size:.62rem;color:var(--text-secondary);margin-right:4px;">(${p.desc.split(':')[0]||p.desc})</span>`:''}`;}
    else customRegionSelectedTextEl.innerHTML=`<span>${(appData.titles&&appData.titles.regionSection)||'📍 انتخاب منطقه در تهران...'}</span>`;
    const wheel=document.createElement('div');
    wheel.id='customRegionWheelList';
    wheel.className='region-wheel-list';
    wheel.setAttribute('role','listbox');
    wheel.setAttribute('aria-label','انتخاب منطقه');
    // Three identical cycles create a seamless, practically endless wheel.
    // The middle cycle is the resting zone; edge cycles are silently recycled.
    wheel.dataset.regionCount=String(regions.length);
    [0,1,2].forEach(copyIndex=>regions.forEach(reg=>{
        const isSel=reg.id===currentRegionId;
        const p=formatRegionDisplayName(reg.name);
        const item=document.createElement('div');
        item.className=`custom-dropdown-item region-wheel-item ${isSel?'selected':''}`;
        item.dataset.regionId=reg.id;
        item.dataset.regionCopy=String(copyIndex);
        item.setAttribute('role','option');
        item.setAttribute('aria-selected',String(isSel));
        item.innerHTML=`<div class="region-item-text"><div class="region-item-title">${p.title}</div>${p.desc?`<div class="region-item-sub">${p.desc}</div>`:''}</div><span class="region-item-check">✓</span>`;
        wheel.appendChild(item);
    }));
    customRegionMenuEl.appendChild(wheel);
    updateRegionDependentVisibility();
    if(typeof window.gym20RenderAreaPicker==='function')window.gym20RenderAreaPicker();
}

function selectRegion(id){if(typeof window.gym20StartAreaSelectionById==='function'&&window.gym20StartAreaSelectionById(id))return;currentRegionId=id;document.body.classList.remove('region-sheet-open');customRegionMenuEl.classList.remove('open');customRegionMenuEl.style.display='none';customRegionMenuEl.style.visibility='hidden';customRegionMenuEl.style.pointerEvents='none';customRegionTriggerEl.classList.remove('open');customRegionTriggerEl.setAttribute('aria-expanded','false');renderCustomRegionDropdown();updateRegionDependentVisibility();if(currentRegionId){updateClassStatusAndStylesFlow();calculatePrice();regionDependentContentEl.scrollIntoView({behavior:'smooth'});requestAnimationFrame(()=>requestAnimationFrame(()=>{if(typeof window.gym20GuidedFlowStart==='function')window.gym20GuidedFlowStart();else window.dispatchEvent(new CustomEvent('gym20:region-selected',{detail:{regionId:currentRegionId}}));}));}}
function toggleCustomRegionMenu(e){if(e){e.preventDefault();e.stopPropagation();}if(!customRegionMenuEl||!customRegionTriggerEl)return;const o=!customRegionMenuEl.classList.contains('open');customRegionMenuEl.classList.toggle('open',o);customRegionTriggerEl.classList.toggle('open',o);}
window.gym20SelectRegion=selectRegion;
// Region dropdown interaction is handled by the independent fallback script below.
document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('#gym20AreaPickerHost'))return;if(window.__gym20AreaFlowActive)return;if(customRegionDropdownEl&&!customRegionDropdownEl.contains(e.target)){customRegionMenuEl.classList.remove('open');customRegionTriggerEl.classList.remove('open');}});
function updateRegionDependentVisibility(){regionDependentContentEl.style.display=currentRegionId?'block':'none';}

function getInPersonAreaClassPolicy(){
    // Read the active UI controls as a fallback as well as the app state.
    // The area picker and the registration script initialize independently.
    const activeModeButton=document.querySelector('#classMode .pill-btn.active');
    const activeMode=String(activeModeButton&&activeModeButton.getAttribute('data-val')||currentClassMode||'');
    if(activeMode!=='in_person')return null;
    const selectedArea=window.gym20SelectedAreaInfo;
    const activeAreaButton=document.querySelector('#gym20AreaPickerHost .gym20-area-item.active, #gym20AreaPickerHost .gym20-map-node.active');
    const areaId=String(selectedArea&&selectedArea.id||activeAreaButton&&activeAreaButton.getAttribute('data-area-id')||'');
    const groupA=new Set(['tehran_2','tehran_5','tehran_9','tehran_10','tehran_21','tehran_22','andisheh_1','andisheh_2','andisheh_3','andisheh_4','andisheh_5','andisheh_6','parand_1','parand_2','parand_3','parand_4','parand_5','parand_6']);
    const vipOnly=new Set(['tehran_4','tehran_8','tehran_13','tehran_14','tehran_15','tehran_16','tehran_17','tehran_18','tehran_19','tehran_20']);
    const region1Tariff=new Set(['tehran_3']);
    const privateVip=new Set(['tehran_6','tehran_7','tehran_11','tehran_12']);
    if(groupA.has(areaId))return {allowed:['normal','semi','private','vip'],notice:''};
    if(vipOnly.has(areaId))return {allowed:['vip'],notice:'در این محدوده فقط کلاس VIP ارائه می‌شود.'};
    if(region1Tariff.has(areaId))return {allowed:['private','vip'],notice:'در این محدوده کلاس‌های عمومی و نیمه‌خصوصی ارائه نمی‌شوند؛ فقط کلاس خصوصی و VIP فعال است.'};
    if(privateVip.has(areaId))return {allowed:['private','vip'],notice:'در این محدوده کلاس‌های عمومی و نیمه‌خصوصی ارائه نمی‌شوند؛ فقط کلاس خصوصی و VIP فعال است.'};
    if(currentRegionId==='reg_north')return {allowed:['private','vip'],notice:'در این محدوده کلاس‌های عمومی و نیمه‌خصوصی ارائه نمی‌شوند؛ فقط کلاس خصوصی و VIP فعال است.'};
    return null;
}
function syncInPersonAreaClassButtons(policy){
    const container=document.getElementById('classType');
    if(!container)return;
    // Every class type remains visible and clickable. Availability is validated
    // after the visitor selects a type, not by disabling or hiding its button.
    container.querySelectorAll('.pill-btn').forEach(button=>{
        button.disabled=false;
        button.setAttribute('aria-disabled','false');
        button.style.opacity='';
        button.style.cursor='';
        button.style.pointerEvents='';
    });
}
function renderAreaClassAvailabilityNotice(policy){
    if(!classStatusNoticeBoxEl)return;
    if(!policy||!policy.notice){
        classStatusNoticeBoxEl.style.display='none';
        classStatusNoticeBoxEl.textContent='';
        return;
    }
    // Keep the complete notice sentence intact; highlight only the available class names.
    const greenLabel='color:#36c879;font-weight:800;';
    classStatusNoticeBoxEl.innerHTML=String(policy.notice)
        .replace('خصوصی و VIP','<span style="'+greenLabel+'">خصوصی</span> و <span style="'+greenLabel+'">VIP</span>')
        .replace('کلاس VIP','کلاس <span style="'+greenLabel+'">VIP</span>');
}
function updateClassStatusAndStylesFlow(){
    if(!currentClassMode){
        syncInPersonAreaClassButtons(null);
        if(classStatusNoticeBoxEl)classStatusNoticeBoxEl.style.display='none';
        if(classNormalFlowContainerEl)classNormalFlowContainerEl.style.display='none';
        if(classRegistrationFlowEl)classRegistrationFlowEl.style.display='none';
        const ageGroup=document.getElementById('ageGroup');
        const classType=document.getElementById('classType');
        const classTypeLabel=document.getElementById('txt_classTypeLabel');
        if(ageGroup)ageGroup.style.display='none';
        if(classType)classType.style.display='none';
        if(classTypeLabel)classTypeLabel.style.display='none';
        return;
    }
    const areaPolicy=getInPersonAreaClassPolicy();
    syncInPersonAreaClassButtons(areaPolicy);
    if(!classTypeWasChosen){
        if(classStatusNoticeBoxEl){classStatusNoticeBoxEl.style.display='none';classStatusNoticeBoxEl.textContent='';}
        if(classNormalFlowContainerEl)classNormalFlowContainerEl.style.display='none';
        if(classRegistrationFlowEl)classRegistrationFlowEl.style.display='none';
        return;
    }
    if(areaPolicy&&!areaPolicy.allowed.includes(currentClassType)){
        renderAreaClassAvailabilityNotice(areaPolicy);
        if(classStatusNoticeBoxEl)classStatusNoticeBoxEl.style.display='block';
        if(classNormalFlowContainerEl)classNormalFlowContainerEl.style.display='none';
        if(classRegistrationFlowEl)classRegistrationFlowEl.style.display='none';
        return;
    }
    if(!appData.classTypesConfig)appData.classTypesConfig={};
    const cfg=appData.classTypesConfig[currentClassType]||{enabled:true,statusText:"",allowedStyles:[]};
    if(cfg.enabled===false){
        if(classStatusNoticeBoxEl){classStatusNoticeBoxEl.style.display='block';classStatusNoticeBoxEl.textContent=cfg.statusText||'ظرفیت ثبت‌نام تکمیل شده است.';}
        if(classNormalFlowContainerEl)classNormalFlowContainerEl.style.display='none';
        if(classRegistrationFlowEl)classRegistrationFlowEl.style.display='none';
    }else{
        if(classStatusNoticeBoxEl){classStatusNoticeBoxEl.style.display='none';classStatusNoticeBoxEl.textContent='';}
        if(classNormalFlowContainerEl)classNormalFlowContainerEl.style.display='block';
        if(classRegistrationFlowEl)classRegistrationFlowEl.style.display='block';
        renderStyles();calculatePrice();
    }
}

function renderStyles(){
    stylesListEl.innerHTML="";const cfg=(appData.classTypesConfig&&appData.classTypesConfig[currentClassType])||{};const allowed=cfg.allowedStyles&&cfg.allowedStyles.length>0?cfg.allowedStyles:null;
    const avail=(appData.styles||[]).filter(s=>!allowed||allowed.includes(s.id));
    selectedStyles=selectedStyles.filter(id=>avail.some(s=>s.id===id));
    if(!selectedStyles.length&&avail.length)selectedStyles=[avail[0].id];
    if(!avail.length){stylesListEl.innerHTML='<div style="font-size:.68rem;color:var(--text-secondary);grid-column:1/-1;">سبکی برای این کلاس تعریف نشده است.</div>';return;}
    avail.forEach(st=>{
        const isSel=selectedStyles.includes(st.id);const item=document.createElement('div');item.className=`style-item ${isSel?'selected':''}`;
        item.innerHTML=`<span>${st.name||''}</span><span class="check-dot">${isSel?'✓':''}</span>`;
        item.onclick=()=>toggleStyle(st.id);stylesListEl.appendChild(item);
    });
}
function toggleStyle(id){
    const wasSelected=selectedStyles.includes(id);
    if(wasSelected){if(selectedStyles.length>1)selectedStyles=selectedStyles.filter(s=>s!==id);}
    else selectedStyles.push(id);
    renderStyles();calculatePrice();
    // Only a real user action that adds a style may start/complete the 6-second timer.
    if(!wasSelected&&typeof window.gym20GuidedFlowStyleSelected==='function')window.gym20GuidedFlowStyleSelected();
}

function switchAdminClassType(t){adminActiveEditingClassType=t;document.querySelectorAll('#sub_class_status .sub-tab-btn').forEach(b=>b.classList.remove('active'));if(window.event)window.event.target.classList.add('active');loadAdminClassTypeConfig();}
function loadAdminClassTypeConfig(){
    if(!appData.classTypesConfig)appData.classTypesConfig={};if(!appData.classTypesConfig[adminActiveEditingClassType])appData.classTypesConfig[adminActiveEditingClassType]={enabled:true,statusText:"",allowedStyles:(appData.styles||[]).map(s=>s.id)};
    const cfg=appData.classTypesConfig[adminActiveEditingClassType];
    const chk=document.getElementById('adminClassEnabledCheckbox'),txtWrap=document.getElementById('adminClassStatusTextWrapper'),txtInput=document.getElementById('adminClassStatusTextInput'),lbl=document.getElementById('adminClassEnabledLabel');
    if(chk)chk.checked=cfg.enabled!==false;if(txtInput)txtInput.value=cfg.statusText||'';if(txtWrap)txtWrap.style.display=chk&&chk.checked?'none':'block';if(lbl)lbl.textContent=chk&&chk.checked?'ثبت‌نام این کلاس باز و فعال است':'ثبت‌نام متوقف است (تکمیل ظرفیت / پیام سفارشی)';
    renderClassStylesChips();
}
function renderClassStylesChips(){
    const c=document.getElementById('adminClassStylesChips');if(!c)return;c.innerHTML="";
    const cfg=(appData.classTypesConfig&&appData.classTypesConfig[adminActiveEditingClassType])||{};const allowed=cfg.allowedStyles||(appData.styles||[]).map(s=>s.id);
    (appData.styles||[]).forEach(st=>{
        const isA=allowed.includes(st.id);const chip=document.createElement('div');chip.className=`style-item ${isA?'selected':''}`;chip.style.cssText="padding:4px 6px;font-size:.67rem;cursor:pointer;";
        chip.innerHTML=`<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${st.name}</span><span class="check-dot">${isA?'✓':''}</span>`;
        chip.onclick=()=>toggleStyleForAdminClass(st.id,!isA);c.appendChild(chip);
    });
}
function toggleAdminClassEnabled(en){if(!appData.classTypesConfig[adminActiveEditingClassType])appData.classTypesConfig[adminActiveEditingClassType]={};appData.classTypesConfig[adminActiveEditingClassType].enabled=en;document.getElementById('adminClassStatusTextWrapper').style.display=en?'none':'block';document.getElementById('adminClassEnabledLabel').textContent=en?'ثبت‌نام این کلاس باز و فعال است':'ثبت‌نام متوقف است (تکمیل ظرفیت / پیام سفارشی)';updateClassStatusAndStylesFlow();}
function updateAdminClassStatusText(v){if(!appData.classTypesConfig[adminActiveEditingClassType])appData.classTypesConfig[adminActiveEditingClassType]={};appData.classTypesConfig[adminActiveEditingClassType].statusText=v.trim();updateClassStatusAndStylesFlow();}
function toggleStyleForAdminClass(id,chk){
    if(!appData.classTypesConfig[adminActiveEditingClassType])appData.classTypesConfig[adminActiveEditingClassType]={};
    let list=appData.classTypesConfig[adminActiveEditingClassType].allowedStyles||(appData.styles||[]).map(s=>s.id);
    if(chk){if(!list.includes(id))list.push(id);}else list=list.filter(i=>i!==id);
    appData.classTypesConfig[adminActiveEditingClassType].allowedStyles=list;renderClassStylesChips();updateClassStatusAndStylesFlow();
}

function renderAdminRegionsNav(){
    if(!Array.isArray(appData.regions))appData.regions=[];
    if(!adminActiveRegionId||(!appData.regions.some(r=>r.id===adminActiveRegionId)&&adminActiveRegionId!=='new'))adminActiveRegionId=appData.regions.length?appData.regions[0].id:'new';
    const menu=document.getElementById('adminRegionWheelMenu');
    if(menu){
        menu.innerHTML='';
        const options=appData.regions.map((r,index)=>({id:String(r.id),name:r.name||'منطقه بدون نام',number:String(index+1).replace(/\\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])}));
        const wheel=document.createElement('div');
        wheel.id='adminRegionWheelList';
        wheel.setAttribute('role','listbox');
        wheel.setAttribute('aria-label','انتخاب منطقه برای مدیریت');
        wheel.dataset.regionCount=String(options.length);
        [0,1,2].forEach(copyIndex=>options.forEach(reg=>{
            const item=document.createElement('div');
            item.className='admin-region-wheel-item';
            item.dataset.regionId=reg.id;
            item.dataset.regionCopy=String(copyIndex);
            item.setAttribute('role','option');
            item.setAttribute('aria-selected',String(reg.id===adminActiveRegionId));
            const title=document.createElement('span');
            title.textContent=reg.number+' ـ '+reg.name;
            item.append(title);
            wheel.appendChild(item);
        }));
        menu.appendChild(wheel);
        bindAdminRegionWheel(wheel);
    }
    updateAdminRegionWheelLabel();
    loadActiveRegionDataIntoForm();
}
function updateAdminRegionWheelLabel(){
    const label=document.getElementById('adminRegionWheelSelectedText');
    if(!label)return;
    const active=appData.regions&&appData.regions.find(r=>String(r.id)===String(adminActiveRegionId));
    const activeIndex=active?(appData.regions||[]).findIndex(r=>String(r.id)===String(adminActiveRegionId)):-1;
    const activeNumber=activeIndex>=0?String(activeIndex+1).replace(/\\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])+' ـ ':'';
    label.textContent=adminActiveRegionId==='new'?'تعریف منطقه جدید':active?activeNumber+(active.name||'منطقه بدون نام'):'انتخاب منطقه';
}
function switchAdminRegion(id){
    adminActiveRegionId=id;
    const menu=document.getElementById('adminRegionWheelMenu'),trigger=document.getElementById('adminRegionWheelTrigger');
    if(menu){menu.classList.remove('open');menu.style.display='none';}
    if(trigger){trigger.classList.remove('open');trigger.setAttribute('aria-expanded','false');}
    renderAdminRegionsNav();
}
function adminRegionWheel(){return document.getElementById('adminRegionWheelList');}
function updateAdminRegionWheelFocus(){
    const w=adminRegionWheel();if(!w)return null;
    const items=Array.from(w.querySelectorAll('.admin-region-wheel-item'));if(!items.length)return null;
    const center=w.getBoundingClientRect().top+w.clientHeight/2;
    let best=null,bestDistance=Infinity;
    for(const item of items){const r=item.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-center);if(d<bestDistance){best=item;bestDistance=d;}}
    items.forEach(item=>item.classList.toggle('wheel-focus',item===best));
    if(best)w._gym20PendingRegionId=best.dataset.regionId||'';
    return best;
}
function adminRegionCycleSize(w){
    const items=w.querySelectorAll('.admin-region-wheel-item'),count=Number(w.dataset.regionCount)||Math.floor(items.length/3);
    if(!count||items.length<count*3)return 0;
    return items[count].offsetTop-items[0].offsetTop;
}
function recycleAdminRegionWheel(w){
    const cycle=adminRegionCycleSize(w);if(!cycle)return;
    const y=w.scrollTop;
    if(y<cycle*.35)w.scrollTop=y+cycle;
    else if(y>cycle*1.65)w.scrollTop=y-cycle;
}
function centerAdminRegionWheel(id){
    const w=adminRegionWheel();if(!w)return;
    const item=Array.from(w.querySelectorAll('.admin-region-wheel-item')).find(x=>x.dataset.regionId===String(id)&&x.dataset.regionCopy==='1')||Array.from(w.querySelectorAll('.admin-region-wheel-item')).find(x=>x.dataset.regionId===String(id));
    if(!item)return;
    const top=item.offsetTop-(w.clientHeight-item.offsetHeight)/2;
    w.scrollTop=top;
    requestAnimationFrame(updateAdminRegionWheelFocus);
}
function bindAdminRegionWheel(w){
    if(w._gym20AdminRegionBound)return;
    w._gym20AdminRegionBound=true;
    w._gym20AdminRegionPointerDown=false;
    w._gym20AdminRegionGestureMoved=false;
    w._gym20AdminRegionDragged=false;
    w._gym20AdminRegionLastScrollTop=w.scrollTop;

    // Region management wheel also requires an explicit tap; never select on a timer.
    const settle=()=>{ updateAdminRegionWheelFocus(); };

    w.addEventListener('pointerdown',e=>{
        w._gym20AdminRegionPointerDown=true;
        w._gym20AdminRegionDragged=false;
        w._gym20AdminRegionGestureMoved=false;
        w._gym20AdminRegionStartX=e.clientX;
        w._gym20AdminRegionStartY=e.clientY;
        clearTimeout(w._gym20AdminRegionSettleTimer);
    },{passive:true});

    w.addEventListener('pointermove',e=>{
        if(!w._gym20AdminRegionPointerDown)return;
        const dx=Math.abs(e.clientX-w._gym20AdminRegionStartX);
        const dy=Math.abs(e.clientY-w._gym20AdminRegionStartY);
        if(dx>7||dy>7)w._gym20AdminRegionDragged=true;
        if(dy>7&&dy>dx*1.15)w._gym20AdminRegionGestureMoved=true;
    },{passive:true});

    const pointerEnd=()=>{
        if(!w._gym20AdminRegionPointerDown)return;
        w._gym20AdminRegionPointerDown=false;
        w._gym20AdminRegionStartX=null;
        w._gym20AdminRegionStartY=null;
        if(w._gym20AdminRegionGestureMoved)settle();
    };
    w.addEventListener('pointerup',pointerEnd,{passive:true});
    w.addEventListener('pointercancel',pointerEnd,{passive:true});

    w.addEventListener('wheel',()=>{
        w._gym20AdminRegionGestureMoved=true;
        settle();
    },{passive:true});

    w.addEventListener('scroll',()=>{
        const now=w.scrollTop,delta=Math.abs(now-w._gym20AdminRegionLastScrollTop);
        w._gym20AdminRegionLastScrollTop=now;
        if(delta>2&&w._gym20AdminRegionPointerDown)w._gym20AdminRegionGestureMoved=true;
        if(!w._gym20AdminRegionFrame){
            w._gym20AdminRegionFrame=requestAnimationFrame(()=>{
                w._gym20AdminRegionFrame=0;
                recycleAdminRegionWheel(w);
                updateAdminRegionWheelFocus();
            });
        }
        if(w._gym20AdminRegionGestureMoved&&!w._gym20AdminRegionPointerDown)settle();
    },{passive:true});
}
function toggleAdminRegionWheel(e){
    if(e){e.preventDefault();e.stopPropagation();}
    const menu=document.getElementById('adminRegionWheelMenu'),trigger=document.getElementById('adminRegionWheelTrigger'),w=adminRegionWheel();
    if(!menu||!trigger||!w)return;
    const open=!menu.classList.contains('open');
    menu.classList.toggle('open',open);trigger.classList.toggle('open',open);
    menu.style.display=open?'flex':'none';menu.style.visibility=open?'visible':'hidden';menu.style.pointerEvents=open?'auto':'none';
    trigger.setAttribute('aria-expanded',String(open));
    if(open){
        clearTimeout(w._gym20AdminRegionSettleTimer);
        w._gym20AdminRegionPointerDown=false;w._gym20AdminRegionGestureMoved=false;w._gym20AdminRegionDragged=false;
        w._gym20AdminRegionLastScrollTop=w.scrollTop;
        requestAnimationFrame(()=>{
            centerAdminRegionWheel(adminActiveRegionId);
            w._gym20AdminRegionLastScrollTop=w.scrollTop;
        });
    }
}
document.addEventListener('click',e=>{
    const wrap=document.getElementById('adminRegionWheelDropdown');
    if(!wrap||wrap.contains(e.target))return;
    const menu=document.getElementById('adminRegionWheelMenu'),trigger=document.getElementById('adminRegionWheelTrigger');
    const w=adminRegionWheel();if(w)clearTimeout(w._gym20AdminRegionSettleTimer);
    if(menu){menu.classList.remove('open');menu.style.display='none';menu.style.visibility='hidden';menu.style.pointerEvents='none';}
    if(trigger){trigger.classList.remove('open');trigger.setAttribute('aria-expanded','false');}
},true);
document.addEventListener('click',e=>{
    const item=e.target&&e.target.closest?e.target.closest('.admin-region-wheel-item'):null;
    const menu=document.getElementById('adminRegionWheelMenu');
    if(!item||!menu||!menu.contains(item))return;
    e.preventDefault();e.stopPropagation();
    const w=adminRegionWheel();if(!w)return;
    if(w._gym20AdminRegionDragged){w._gym20AdminRegionDragged=false;w._gym20AdminRegionGestureMoved=true;return;}
    clearTimeout(w._gym20AdminRegionSettleTimer);
    w._gym20AdminRegionGestureMoved=false;
    switchAdminRegion(item.dataset.regionId);
},true);
function loadActiveRegionDataIntoForm(){
    const eC=document.getElementById('adminRegionEditCard'),nC=document.getElementById('adminRegionNewCard');if(!eC||!nC)return;
    if(adminActiveRegionId==='new'){eC.style.display='none';nC.style.display='block';}
    else{
        eC.style.display='block';nC.style.display='none';const r=appData.regions.find(x=>x.id===adminActiveRegionId);
        if(r){safeSetValue('activeRegionNameInput',r.name||'');safeSetValue('activeRegionKidsInput',formatNumberEn(r.kidsBase));safeSetValue('activeRegionAdultInput',formatNumberEn(r.adultBase));safeSetValue('activeRegionExtraInput',formatNumberEn(r.extraStylePrice));}
    }
}
function onActiveRegionFieldInput(){
    if(adminActiveRegionId==='new')return;const r=appData.regions.find(x=>x.id===adminActiveRegionId);if(!r)return;
    r.name=document.getElementById('activeRegionNameInput').value.trim();updateAdminRegionWheelLabel();r.kidsBase=parsePureNumber(document.getElementById('activeRegionKidsInput').value);r.adultBase=parsePureNumber(document.getElementById('activeRegionAdultInput').value);r.extraStylePrice=parsePureNumber(document.getElementById('activeRegionExtraInput').value);
    renderCustomRegionDropdown();calculatePrice();
}
function deleteActiveRegion(){
    if(!appData.regions||appData.regions.length<=1){alert('حداقل ۱ منطقه باید فعال بماند!');return;}
    const r=appData.regions.find(x=>x.id===adminActiveRegionId);if(!r)return;
    if(confirm(`حذف «${r.name}»؟`)){appData.regions=appData.regions.filter(x=>x.id!==adminActiveRegionId);if(currentRegionId===adminActiveRegionId)currentRegionId="";adminActiveRegionId=appData.regions[0].id;renderAdminRegionsNav();renderCustomRegionDropdown();calculatePrice();}
}
function saveNewRegionFromCard(){
    const n=document.getElementById('newRegNameInput').value.trim(),k=parsePureNumber(document.getElementById('newRegKidsInput').value),a=parsePureNumber(document.getElementById('newRegAdultInput').value),e=parsePureNumber(document.getElementById('newRegExtraInput').value);
    if(!n||!k||!a){alert('مشخصات و قیمت‌های پایه را کامل وارد کنید.');return;}
    const id="reg_"+Date.now();if(!Array.isArray(appData.regions))appData.regions=[];appData.regions.push({id,name:n,kidsBase:k,adultBase:a,extraStylePrice:e||500000,areas:[]});
    document.getElementById('newRegNameInput').value="";document.getElementById('newRegKidsInput').value="";document.getElementById('newRegAdultInput').value="";document.getElementById('newRegExtraInput').value="";
    adminActiveRegionId=id;renderAdminRegionsNav();renderCustomRegionDropdown();calculatePrice();
}

function renderAdminStylesList(){
    const c=document.getElementById('adminStylesListContainer');c.innerHTML="";
    (appData.styles||[]).forEach(st=>{
        const row=document.createElement('div');row.className='admin-style-row';
        row.innerHTML=`<input type="text" value="${st.name||''}" oninput="updateStyleName('${st.id}',this.value)"><button type="button" class="delete-style-btn" onclick="deleteStyle('${st.id}')">🗑️</button>`;
        c.appendChild(row);
    });
}
function addNewStyle(){
    const inp=document.getElementById('newStyleNameInput');const n=inp.value.trim();if(!n)return;
    const id="style_"+Date.now();if(!Array.isArray(appData.styles))appData.styles=[];appData.styles.push({id,name:n});
    inp.value="";renderAdminStylesList();renderClassStylesChips();updateClassStatusAndStylesFlow();
}
function updateStyleName(id,n){const t=appData.styles.find(s=>s.id===id);if(t){t.name=n;renderStyles();renderClassStylesChips();}}
function deleteStyle(id){
    if(appData.styles.length<=1){alert('حداقل ۱ سبک باید باقی بماند!');return;}
    if(confirm('حذف سبک؟')){appData.styles=appData.styles.filter(s=>s!==id);renderAdminStylesList();renderClassStylesChips();updateClassStatusAndStylesFlow();}
}

function updateDynamicRules(){
    const cN={normal:'عمومی',semi:'نیمه‌خصوصی',private:'خصوصی',vip:'VIP 👑'};
    const modeName=currentClassMode==='online'?'آنلاین':'حضوری';
    const typeRules=(appData.rules&&appData.rules[currentClassType])||'';
    const onlineRules=currentClassMode==='online'?(appData.rules&&appData.rules.online)||'':'';
    safeSetText('activeRuleBadge',`شرایط انتخابی: کلاس ${modeName} - ${cN[currentClassType]||''} - ترم ${currentSessions} جلسه`);
    const renderDurationEmphasis=(id,value)=>{
        const el=document.getElementById(id);if(!el)return;
        const escaped=String(value||'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
        el.innerHTML=escaped.replace(/(۶۰|60|۹۰|90)\s*دقیقه/g,'<strong style="font-weight:900;color:inherit">$&</strong>');
        el.style.whiteSpace='pre-line';
    };
    renderDurationEmphasis('classTypeRuleText',[typeRules,onlineRules].filter(Boolean).join('\n'));
    renderDurationEmphasis('sessionRuleText',(appData.rules&&appData.rules['s'+currentSessions])||'');
    renderDurationEmphasis('generalRuleText',(appData.rules&&appData.rules.general)||'');
}

function calculatePrice(){
    let act=appData.regions&&appData.regions.find(r=>r.id===currentRegionId);
    let kb=act?act.kidsBase:1500000, ab=act?act.adultBase:2000000, ep=act?act.extraStylePrice:500000;
    let base=(currentAge==="adult")?ab:kb, addon=(selectedStyles.length-1)*ep, sub=base+addon;
    const regionClassPricing=appData.regionClassPricing&&appData.regionClassPricing[currentRegionId];
    const areaId=String(window.gym20SelectedAreaInfo&&window.gym20SelectedAreaInfo.id||'');
    const specialAreas=['tehran_2','tehran_3','tehran_4','tehran_5','tehran_6','tehran_7','tehran_8','tehran_9','tehran_10','tehran_11','tehran_12','tehran_13','tehran_14','tehran_15','tehran_16','tehran_17','tehran_18','tehran_19','tehran_20','tehran_21','tehran_22','andisheh_1','andisheh_2','andisheh_3','andisheh_4','andisheh_5','andisheh_6','parand_1','parand_2','parand_3','parand_4','parand_5','parand_6'];
    if(currentClassMode==='online'){
        const onlineBaseByType={
            normal:{"8":2000000,"10":2500000,"12":2800000},
            semi:{"8":2500000,"10":3000000,"12":3200000},
            private:{"8":3000000,"10":3800000,"12":4000000},
            vip:{"8":4000000,"10":4800000,"12":5000000}
        };
        const onlineBase=onlineBaseByType[currentClassType]&&onlineBaseByType[currentClassType][currentSessions];
        if(onlineBase){
            const styleCount=Math.max(1,selectedStyles.length);
            const styleAddon=styleCount>=2?500000+(styleCount-2)*100000:0;
            sub=onlineBase+styleAddon;
        }
    }else if(currentClassMode==='in_person'&&areaId==='tehran_3'){
        const region1Pricing=appData.regionClassPricing&&appData.regionClassPricing.reg_north;
        const region1TypePricing=region1Pricing||{};
        const typePricing=region1TypePricing[currentClassType]||{};
        const defaults=currentClassType==='vip'
            ?{base:{"8":20000000,"10":22000000,"12":24000000},secondStyleAddon:2000000,additionalStyleAddon:1000000}
            :{base:{"8":18000000,"10":20000000,"12":22000000},secondStyleAddon:2000000,additionalStyleAddon:500000};
        const basePrice=Number(typePricing.base&&typePricing.base[currentSessions])||defaults.base[currentSessions];
        const styleCount=Math.max(1,selectedStyles.length);
        const styleAddon=styleCount>=2?Number(typePricing.secondStyleAddon??defaults.secondStyleAddon)+(styleCount-2)*Number(typePricing.additionalStyleAddon??defaults.additionalStyleAddon):0;
        sub=basePrice+styleAddon;
    }else if(currentClassMode==='in_person'&&specialAreas.includes(areaId)){
        const baseByType={
            normal:{"8":4500000,"10":5500000,"12":6000000},
            semi:{"8":8000000,"10":10000000,"12":11000000},
            private:{"8":10000000,"10":12500000,"12":13000000},
            vip:{"8":14000000,"10":14500000,"12":15000000}
        };
        const styleCount=Math.max(1,selectedStyles.length);
        const styleAddon=styleCount>=2?1000000+(styleCount-2)*250000:0;
        sub=baseByType[currentClassType]?baseByType[currentClassType][currentSessions]+styleAddon:base;
    }else if(currentClassMode!=='online'&&currentRegionId==='reg_north'&&(currentClassType==='private'||currentClassType==='vip')){
        const typePricing=(regionClassPricing&&regionClassPricing[currentClassType])||{};
        const defaults=currentClassType==='vip'
            ?{base:{"8":20000000,"10":22000000,"12":24000000},secondStyleAddon:2000000,additionalStyleAddon:1000000}
            :{base:{"8":18000000,"10":20000000,"12":22000000},secondStyleAddon:2000000,additionalStyleAddon:500000};
        const basePrice=Number(typePricing.base&&typePricing.base[currentSessions])||defaults.base[currentSessions];
        const styleCount=Math.max(1,selectedStyles.length);
        const styleAddon=styleCount>=2?Number(typePricing.secondStyleAddon??defaults.secondStyleAddon)+(styleCount-2)*Number(typePricing.additionalStyleAddon??defaults.additionalStyleAddon):0;
        sub=basePrice+styleAddon;
    }else{
        let cf=(appData.multipliers&&appData.multipliers[currentClassType])||1.0;
        let modeFactor=currentClassMode==='online'?Number(appData.multipliers&&appData.multipliers.online)||0.8:1.0;
        let sf=(appData.sessionRates&&appData.sessionRates[currentSessions])||1.0;
        sub=Math.round(sub*cf*modeFactor*sf);
    }
    let tot=Math.round(sub);setAnimatedTuitionPrice(formatTomanPersian(tot));
    const cN={normal:'عمومی',semi:'نیمه‌خصوصی',private:'خصوصی',vip:'VIP 👑'}, aN={adult:'بزرگسال',kids:'کودک'}, modeName=currentClassMode==='online'?'آنلاین':'حضوری', rp=(window.gym20SelectedAreaInfo&&window.gym20SelectedAreaInfo.name)?(window.gym20SelectedAreaInfo.name+' | '):(act?(act.name.split('(')[0].trim()+' | '):'');
    safeSetText('priceBreakdown',`${rp}${selectedStyles.length} سبک (${modeName}${currentClassMode==='online'?'':' - '+aN[currentAge]} - ${cN[currentClassType]||currentClassType} - ${currentSessions} جلسه)`);
    updateDynamicRules();
}

function setupPills(id,cb){const c=document.getElementById(id);c.querySelectorAll('.pill-btn').forEach(b=>{b.onclick=()=>{c.querySelectorAll('.pill-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');cb(b.getAttribute('data-val'));};});}
setupPills('classMode',v=>{
    currentClassMode=v;
    classTypeWasChosen=false;
    const ageGroup=document.getElementById('ageGroup');
    const classTypeLabel=document.getElementById('txt_classTypeLabel');
    const classType=document.getElementById('classType');
    const vipButton=classType&&classType.querySelector('[data-val="vip"]');
    if(ageGroup)ageGroup.style.display=v==='in_person'?'flex':'none';
    if(classTypeLabel)classTypeLabel.style.display='block';
    if(classType)classType.style.display='flex';
    updateClassStatusAndStylesFlow();
});
setupPills('ageGroup',v=>{currentAge=v;calculatePrice();});
setupPills('classType',v=>{currentClassType=v;classTypeWasChosen=true;updateClassStatusAndStylesFlow();});
setupPills('sessionsCount',v=>{currentSessions=v;calculatePrice();});

document.querySelectorAll('.accordion-header').forEach(h=>{h.onclick=()=>h.parentElement.classList.toggle('open');});
const policyChecks=Array.from(document.querySelectorAll('#sportsRulesCard .policy-check'));
const rulesConfirmBtn=document.getElementById('rulesConfirmBtn');
const rulesConfirmError=document.getElementById('rulesConfirmError');
function updatePolicyConfirmation(){
    const allChecked=policyChecks.length>0&&policyChecks.every(input=>input.checked);
    if(allChecked&&rulesConfirmError){rulesConfirmError.hidden=true;rulesConfirmError.textContent='';}
    if(!allChecked&&acceptRulesEl.checked){
        acceptRulesEl.checked=false;
        acceptRulesEl.dispatchEvent(new Event('change',{bubbles:true}));
    }
}
policyChecks.forEach(input=>input.addEventListener('change',updatePolicyConfirmation));
rulesConfirmBtn?.addEventListener('click',()=>{
    const allChecked=policyChecks.length>0&&policyChecks.every(input=>input.checked);
    if(!allChecked){
        if(rulesConfirmError){
            rulesConfirmError.textContent='لطفاً ابتدا تمام موارد بالا را تیک بزنید.';
            rulesConfirmError.hidden=false;
        }
        const firstUnchecked=policyChecks.find(input=>!input.checked);
        firstUnchecked?.focus();
        return;
    }
    if(rulesConfirmError){rulesConfirmError.hidden=true;rulesConfirmError.textContent='';}
    acceptRulesEl.checked=true;
    acceptRulesEl.dispatchEvent(new Event('change',{bubbles:true}));
});
document.getElementById('publicRegistrationForm')?.addEventListener('reset',()=>setTimeout(updatePolicyConfirmation,0));
acceptRulesEl.onchange=e=>{
    paymentSectionEl.style.display=e.target.checked?'block':'none';
    if(!e.target.checked)document.getElementById('regPaymentConfirmed').checked=false;
    updateRegistrationSubmitState();
    if(e.target.checked)paymentSectionEl.scrollIntoView({behavior:'smooth'});
};
updatePolicyConfirmation();

if(toastEl){
    const hideCardCopyToast=()=>{
        window.clearTimeout(window.__gym20CardToastTimer);
        toastEl.classList.remove('show');
        toastEl.hidden=true;
        toastEl.setAttribute('aria-hidden','true');
    };
    hideCardCopyToast();
    window.addEventListener('pageshow',hideCardCopyToast);
    window.addEventListener('pagehide',hideCardCopyToast);
}
const copyCardButton=document.getElementById('copyCardBtn');
if(copyCardButton)copyCardButton.onclick=(event)=>{
    if(!event || !event.isTrusted) return;
    const cardNumber=appData.card&&appData.card.cleanNumber;
    if(!cardNumber) return;
    safeCopyToClipboard(cardNumber, ()=>{
        if(!toastEl) return;
        window.clearTimeout(window.__gym20CardToastTimer);
        toastEl.hidden=false;
        toastEl.setAttribute('aria-hidden','false');
        requestAnimationFrame(()=>toastEl.classList.add('show'));
        window.__gym20CardToastTimer=window.setTimeout(()=>{
            toastEl.classList.remove('show');
            toastEl.hidden=true;
            toastEl.setAttribute('aria-hidden','true');
        },2200);
    });
};

const bankCopyRows=document.querySelectorAll('.bank-copy-row[data-copy-value]');
bankCopyRows.forEach(row=>{
    const copyBankValue=()=>{
        const value=row.dataset.copyValue||'';
        if(!value)return;
        safeCopyToClipboard(value,()=>{
            if(!toastEl)return;
            toastEl.textContent=row.id==='shebaCopyRow'?'شماره شبا کپی شد! ✅':'شماره کارت کپی شد! ✅';
            window.clearTimeout(window.__gym20CardToastTimer);
            toastEl.hidden=false;toastEl.setAttribute('aria-hidden','false');
            requestAnimationFrame(()=>toastEl.classList.add('show'));
            window.__gym20CardToastTimer=window.setTimeout(()=>{toastEl.classList.remove('show');toastEl.hidden=true;toastEl.setAttribute('aria-hidden','true');},2200);
        });
    };
    row.addEventListener('click',copyBankValue);
    row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();copyBankValue();}});
});

const themeBtnEl=document.getElementById('themeBtn');if(themeBtnEl){const applyGym20Theme=(light)=>{[document.documentElement,document.body,document.getElementById('adminModal')].filter(Boolean).forEach(el=>{if(light)el.setAttribute('data-theme','light');else el.removeAttribute('data-theme');});themeBtnEl.textContent=light?'☀️':'🌙';};themeBtnEl.addEventListener('click',()=>applyGym20Theme(document.body.getAttribute('data-theme')!=='light'));}
function switchAdminTab(tId){
  if(tId==='requestsTab'&&!gym20OwnerAuthorized){alert('برای مشاهده درخواست‌ها ابتدا با حساب مدیر وارد شوید.');return;}
  document.querySelectorAll('.admin-panel-tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.admin-tab-btn').forEach(b=>b.classList.remove('active'));
  const tab=document.getElementById(tId);if(tab)tab.classList.add('active');
  const btn=Array.from(document.querySelectorAll('.admin-tab-btn')).find(b=>b.getAttribute('onclick')===`switchAdminTab('${tId}')`);
  if(btn)btn.classList.add('active');
  const saveButton=document.getElementById('autoCommitBtn');
  if(saveButton)saveButton.style.display=tId==='requestsTab'?'none':'block';
  if(tId==='requestsTab')loadRegistrationRequests();
  if(tId==='studentTermsTab'&&gym20OwnerAuthorized)loadGym20ExerciseAdminModule();
  if(tId==='studentTermsTab'&&gym20OwnerAuthorized)window.dispatchEvent(new Event('gym20:student-terms-tab-opened'));
  if(tId==='exercisesTab')window.dispatchEvent(new Event('gym20:exercise-tab-opened'));
}

/* Owner-only registration request management */
let registrationRequestsCache=[];
let registrationRequestsLinkedCount=0;
let registrationRequestsLinkCheck=0;
function renderRequestsSummary(){
  const summary=document.getElementById('requestsSummary');
  if(!summary)return;
  const total=registrationRequestsCache.length;
  const linked=Math.min(registrationRequestsLinkedCount,total);
  const percent=total?Math.round(linked/total*100):0;
  if(!document.getElementById('requests-summary-ring-style')){
    const style=document.createElement('style');
    style.id='requests-summary-ring-style';
    style.textContent='.request-summary{display:flex;align-items:center;justify-content:flex-start;gap:9px;min-height:58px;padding:6px 9px}.request-summary-ring{--request-link-progress:0%;position:relative;display:grid;place-items:center;flex:0 0 43px;width:43px;height:43px;border-radius:50%;background:conic-gradient(#20d6d0 var(--request-link-progress),rgba(255,255,255,.10) 0);box-shadow:0 0 8px rgba(32,214,208,.12)}.request-summary-ring:before{content:"";position:absolute;inset:4px;border-radius:50%;background:var(--surface-card,#202124);border:1px solid rgba(255,255,255,.07)}.request-summary-ring span{position:relative;z-index:1;font-size:12px;font-weight:850;line-height:1;color:var(--text-primary);font-variant-numeric:tabular-nums}.request-summary-copy{display:flex;flex-direction:column;gap:2px;min-width:0}.request-summary-copy strong{font-size:10px;font-weight:800;color:var(--text-primary)}.request-summary-copy span{font-size:8px;line-height:1.5;color:var(--text-secondary)}';
    document.head.appendChild(style);
  }
  summary.innerHTML='<div class="request-summary-ring" style="--request-link-progress:'+percent+'%" role="img" aria-label="'+linked+' لینک خروجی از '+total+' درخواست"><span>'+total+'</span></div><div class="request-summary-copy"><strong>کل درخواست‌ها</strong><span>لینک خروجی ساخته‌شده: '+linked+' از '+total+'</span></div>';
}
async function refreshRequestsLinkedCount(){
  const checkId=++registrationRequestsLinkCheck;
  const studentIds=Array.from(new Set(registrationRequestsCache.map(r=>r.student_id||r.converted_student_id).filter(Boolean).map(String)));
  let count=0;
  for(let i=0;i<studentIds.length;i+=8){
    const results=await Promise.all(studentIds.slice(i,i+8).map(async studentId=>{
      try{
        const {data,error}=await gym20AdminClient.schema('gym20').rpc('get_student_public_link',{p_student_id:studentId});
        if(error)return false;
        // The database RPC contract is RETURNS text (a 12-char lowercase hex code), or null when no link exists.
        return typeof data==='string'&&/^[0-9a-f]{12}$/.test(data);
      }catch(_){return false;}
    }));
    count+=results.filter(Boolean).length;
  }
  if(checkId!==registrationRequestsLinkCheck)return;
  registrationRequestsLinkedCount=count;
  renderRequestsSummary();
}
const requestStatusLabels={pending:'در انتظار بررسی',approved:'تأییدشده',rejected:'ردشده',converted:'تبدیل‌شده به هنرجو'};
function escapeRequestHtml(value){
  return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function formatRequestDate(value){
  if(!value)return '—';
  const d=new Date(value);
  return Number.isNaN(d.getTime())?'—':d.toLocaleString('fa-IR',{dateStyle:'short',timeStyle:'short'});
}
function formatRequestBirthDate(value){
  if(!value)return '—';
  const raw=String(value).trim(),match=raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!match)return raw;
  const date=new Date(Number(match[1]),Number(match[2])-1,Number(match[3]),12);
  return Number.isNaN(date.getTime())?raw:new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
function requestClassTypeLabel(value){
  return ({normal:'عمومی',semi:'نیمه‌خصوصی',private:'خصوصی',vip:'VIP',online:'آنلاین'})[value]||value||'—';
}
function requestDisplayStatus(r){
  return r.converted_student_id||r.status==='converted'?'converted':r.status;
}
function setRequestsFeedback(message,isError=false){
  const el=document.getElementById('requestsFeedback');
  if(el){el.textContent=message||'';el.style.color=isError?'#fb7185':'var(--text-secondary)';}
}
function renderRegistrationRequests(){
  const container=document.getElementById('requestsTableContainer');
  if(!container)return;
  const search=toEnglishDigits((document.getElementById('requestsSearch')?.value||'').trim()).toLowerCase();
  const filtered=registrationRequestsCache.filter(r=>{
    const haystack=[r.full_name,r.phone].join(' ').toLowerCase();
    return !search||haystack.includes(search);
  });
  renderRequestsSummary();
  if(!filtered.length){
    container.innerHTML='<div class="requests-empty">درخواستی با این فیلتر پیدا نشد.</div>';
    return;
  }
  const rows=filtered.map(r=>{
    const isConverted=requestDisplayStatus(r)==='converted',id=escapeRequestHtml(r.id);
    return '<article class="request-row">'+
      '<div class="request-row-field request-row-name"><span>نام و نام خانوادگی</span><strong>'+escapeRequestHtml(r.full_name||'—')+'</strong></div>'+
      '<div class="request-row-field request-row-phone"><span>شماره تماس</span><a href="tel:'+escapeRequestHtml(r.phone)+'" dir="ltr">'+escapeRequestHtml(r.phone||'—')+'</a></div>'+
      '<div class="request-row-field request-row-birth"><span>تاریخ تولد</span><strong>'+escapeRequestHtml(formatRequestBirthDate(r.birth_date))+'</strong></div>'+
      '<div class="request-row-actions">'+
        '<button type="button" class="request-action-btn" data-request-action="details" data-request-id="'+id+'" aria-expanded="false">جزئیات</button>'+
        '<button type="button" class="request-action-btn danger" data-request-action="delete" data-request-id="'+id+'" title="'+(isConverted||r.student_id||r.converted_student_id?'حذف کامل هنرجو و اطلاعات وابسته':'حذف درخواست ثبت‌نام')+'">حذف</button>'+
      '</div>'+
      '<div class="request-row-details" id="request-details-'+id+'" hidden></div>'+
    '</article>';
  }).join('');
  container.innerHTML='<div class="requests-rows">'+rows+'</div>';
}
async function loadRegistrationRequests(){
  if(!gym20OwnerAuthorized||!gym20AdminClient){setRequestsFeedback('دسترسی مدیر تأیید نشده است.',true);return;}
  const container=document.getElementById('requestsTableContainer');
  container.innerHTML='<div style="padding:16px;text-align:center;color:var(--text-secondary);">در حال دریافت درخواست‌ها…</div>';
  setRequestsFeedback('');
  try{
    const {data,error}=await gym20AdminClient.schema('gym20').from('public_registration_requests')
      .select('id,full_name,phone,birth_date,notes,course_id,class_type,total_sessions,status,created_at,selected_styles,age_group,payment_confirmed,student_id,converted_student_id,converted_at,converted_by')
      .order('created_at',{ascending:false});
    if(error)throw error;
    registrationRequestsCache=data||[];
    registrationRequestsLinkedCount=0;
    renderRegistrationRequests();
    refreshRequestsLinkedCount();
  }catch(err){
    container.innerHTML='<div style="padding:16px;text-align:center;color:#fb7185;">بارگذاری درخواست‌ها ناموفق بود.</div>';
    setRequestsFeedback(err.message||'خطا در دریافت درخواست‌ها.',true);
  }
}
function showRegistrationRequestDetails(id){
  const r=registrationRequestsCache.find(x=>x.id===id);if(!r)return;
  const panel=document.getElementById('request-details-'+id);if(!panel)return;
  const wasOpen=!panel.hidden;
  document.querySelectorAll('.request-row-details').forEach(el=>{el.hidden=true;});
  document.querySelectorAll('[data-request-action="details"]').forEach(el=>el.setAttribute('aria-expanded','false'));
  if(wasOpen)return;
  const styles=(r.selected_styles||[]).join('، ')||'—',displayStatus=requestDisplayStatus(r);
  let details='<div class="request-detail-head"><strong>جزئیات درخواست</strong><span class="request-status '+escapeRequestHtml(displayStatus)+'">'+escapeRequestHtml(requestStatusLabels[displayStatus]||displayStatus||'—')+'</span></div>'+
    '<div class="request-detail-grid">'+
      '<div><b>تاریخ ثبت درخواست:</b> '+escapeRequestHtml(formatRequestDate(r.created_at))+'</div>'+
      '<div><b>تاریخ تولد:</b> '+escapeRequestHtml(formatRequestBirthDate(r.birth_date))+'</div>'+
      '<div><b>رده سنی:</b> '+(r.age_group==='kids'?'کودک':'بزرگسال')+'</div>'+
      '<div><b>نوع کلاس:</b> '+escapeRequestHtml(requestClassTypeLabel(r.class_type))+'</div>'+
      '<div><b>تعداد جلسات:</b> '+escapeRequestHtml(r.total_sessions||'—')+' جلسه</div>'+
      '<div><b>تأیید پرداخت:</b> '+(r.payment_confirmed?'بله':'خیر')+'</div>'+
      '<div><b>سبک‌های انتخابی:</b> '+escapeRequestHtml(styles)+'</div>';
  if(displayStatus==='converted'&&r.converted_at)details+='<div><b>تاریخ تبدیل:</b> '+escapeRequestHtml(formatRequestDate(r.converted_at))+'</div>';
  details+='<div class="request-detail-notes"><b>توضیحات و محدوده انتخابی:</b><p>'+escapeRequestHtml(r.notes||'بدون توضیح').replace(/\n/g,'<br>')+'</p></div></div>';
  panel.innerHTML=details;panel.hidden=false;
  const trigger=Array.from(document.querySelectorAll('[data-request-action="details"]')).find(el=>el.getAttribute('data-request-id')===String(id));
  if(trigger)trigger.setAttribute('aria-expanded','true');
}
async function deleteRegistrationRequest(id){
  const r=registrationRequestsCache.find(x=>x.id===id);
  if(!r)return;
  const linkedIds=[r.student_id,r.converted_student_id].filter(Boolean).map(String);
  const uniqueLinkedIds=[...new Set(linkedIds)];
  if(uniqueLinkedIds.length>1){
    setRequestsFeedback('این درخواست به دو پرونده متفاوت متصل است؛ برای جلوگیری از حذف اشتباه، ابتدا باید ارتباط آن بررسی شود.',true);
    return;
  }
  const studentId=uniqueLinkedIds[0]||null;
  const isConverted=requestDisplayStatus(r)==='converted';
  if(isConverted&&!studentId){
    setRequestsFeedback('شناسه پرونده هنرجوی تبدیل‌شده پیدا نشد؛ حذف امن انجام نشد.',true);
    return;
  }
  const promptText=studentId
    ? 'هنرجوی «'+(r.full_name||'بدون نام')+'» به‌طور کامل حذف شود؟\n\nپرونده هنرجو، لینک عمومی، ترم‌ها، تمرین‌ها، اهداف، سوابق حضور و غیاب و تراکنش‌های مالی وابسته نیز حذف می‌شوند. اگر جلسه‌ای با هنرجوی دیگری مشترک باشد، خود جلسه حفظ و فقط ارتباط آن با این هنرجو قطع می‌شود.\n\nاین عملیات قابل بازگشت نیست.'
    : 'درخواست ثبت‌نام «'+(r.full_name||'بدون نام')+'» حذف شود؟ این کار قابل بازگشت نیست.';
  if(!confirm(promptText))return;
  const trigger=Array.from(document.querySelectorAll('[data-request-action="delete"]')).find(el=>el.getAttribute('data-request-id')===String(id));
  if(trigger){trigger.disabled=true;trigger.textContent='…';}
  try{
    if(studentId){
      const {error}=await gym20AdminClient.schema('gym20').rpc('delete_student_completely',{p_student_id:studentId});
      if(error)throw error;
      window.dispatchEvent(new Event('gym20:student-deleted'));
    }else{
      const {data,error}=await gym20AdminClient.schema('gym20').from('public_registration_requests')
        .delete().eq('id',id).is('converted_student_id',null).is('student_id',null).select('id').maybeSingle();
      if(error)throw error;
      if(!data)throw new Error('این درخواست به پرونده هنرجو متصل شده یا تغییر کرده است؛ فهرست را بروزرسانی کنید.');
    }
    await loadRegistrationRequests();
    setRequestsFeedback(studentId?'هنرجو و اطلاعات وابسته با موفقیت حذف شدند.':'درخواست ثبت‌نام حذف شد.');
  }catch(err){
    setRequestsFeedback(err.message||'حذف انجام نشد.',true);
    if(trigger){trigger.disabled=false;trigger.textContent='حذف';}
  }
}
document.getElementById('requestsSearch').addEventListener('input',renderRegistrationRequests);
document.getElementById('requestsTableContainer').addEventListener('click',e=>{
  const btn=e.target.closest('button[data-request-action]');if(!btn)return;
  const id=btn.getAttribute('data-request-id'),action=btn.getAttribute('data-request-action');
  if(action==='details')showRegistrationRequestDetails(id);
  if(action==='delete')deleteRegistrationRequest(id);
});

function normalizeRuleText(value){return String(value==null?'':value).replace(/\r\n?/g,'\n').replace(/\\+r\\+n/g,'\n').replace(/\\+n/g,'\n').replace(/\\+r/g,'\n');}
function onRuleSelectorChange(){const t=document.getElementById('activeRuleTextarea'),s=window.gym20RuleSelector||document.getElementById('ruleSelector');if(!t||!s)return;if(!appData.rules)appData.rules={};if(currentEditingRuleKey)appData.rules[currentEditingRuleKey]=normalizeRuleText(t.value);currentEditingRuleKey=s.value;t.value=normalizeRuleText(appData.rules[currentEditingRuleKey]||'');}

const adminBtn=document.getElementById('adminBtn');
const adminModal=document.getElementById('adminModal');
const closeAdmin=document.getElementById('closeAdmin');
const adminLoginModal=document.getElementById('adminLoginModal');
const adminLoginForm=document.getElementById('adminLoginForm');
const adminLoginEmail=document.getElementById('adminLoginEmail');
const adminLoginPassword=document.getElementById('adminLoginPassword');
const adminLoginError=document.getElementById('adminLoginError');
let gym20AdminAuth=null,gym20AdminClient=null,gym20OwnerAuthorized=false,gym20AppDataLoaded=false;
let gym20AdminLoginOpener=null;
let gym20SupabaseSdkPromise=null,gym20AdminModulesPromise=null,gym20UserInteracted=false;
document.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#publicRegistrationForm,#adminModal'))gym20UserInteracted=true;},true);
document.addEventListener('change',e=>{if(e.target&&e.target.closest&&e.target.closest('#publicRegistrationForm,#adminModal'))gym20UserInteracted=true;},true);
document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('#publicRegistrationForm,#adminModal'))gym20UserInteracted=true;},true);
function loadGym20SupabaseSdk(){
  if(window.supabase&&typeof window.supabase.createClient==='function')return Promise.resolve();
  if(gym20SupabaseSdkPromise)return gym20SupabaseSdkPromise;
  gym20SupabaseSdkPromise=(async()=>{
    const sources=[
      'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js',
      'https://unpkg.com/@supabase/supabase-js@2.118.0/dist/umd/supabase.js'
    ];
    let lastError=null;
    for(const src of sources){
      try{
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          script.src=src;script.async=true;
          const timer=setTimeout(()=>{
            script.onload=script.onerror=null;script.remove();
            reject(new Error('مهلت بارگذاری پایان یافت: '+src));
          },6500);
          script.onload=()=>{
            clearTimeout(timer);
            if(window.supabase&&typeof window.supabase.createClient==='function')resolve();
            else{script.remove();reject(new Error('فایل دریافتی کتابخانه معتبر نیست: '+src));}
          };
          script.onerror=()=>{
            clearTimeout(timer);script.remove();
            reject(new Error('این منبع در دسترس نیست: '+src));
          };
          document.head.appendChild(script);
        });
        return;
      }catch(err){lastError=err;console.warn('GYM20 SDK source failed:',src,err);}
    }
    gym20SupabaseSdkPromise=null;
    throw new Error('کتابخانه ورود مدیر از هیچ‌یک از دو منبع بارگذاری نشد. احتمالاً دسترسی اینترنت به CDNها محدود است. صفحه را دوباره بارگذاری کنید یا اتصال را تغییر دهید.');
  })().catch(err=>{gym20SupabaseSdkPromise=null;throw err;});
  return gym20SupabaseSdkPromise;
}
function loadGym20Module(src){
  return new Promise((resolve,reject)=>{
    const existing=document.querySelector('script[data-gym20-lazy-src="'+src+'"]');
    if(existing){
      if(existing.dataset.loaded==='1'){resolve();return;}
      existing.addEventListener('load',resolve,{once:true});
      existing.addEventListener('error',()=>reject(new Error('بارگذاری بخش مدیریتی ناموفق بود: '+src)),{once:true});
      return;
    }
    const script=document.createElement('script');
    script.src=src;script.dataset.gym20LazySrc=src;
    script.onload=()=>{script.dataset.loaded='1';resolve();};
    script.onerror=()=>{script.remove();reject(new Error('بارگذاری بخش مدیریتی ناموفق بود: '+src));};
    document.body.appendChild(script);
  });
}
function ensureStudentTermsLoadingTab(){
  const nav=document.querySelector('.admin-tabs');
  const workspace=document.querySelector('.admin-workspace');
  if(!nav||!workspace||document.getElementById('studentTermsTab'))return;
  if(!document.getElementById('studentTermsLoadingButton')){
    const button=document.createElement('button');
    button.id='studentTermsLoadingButton';
    button.type='button';
    button.className='admin-tab-btn';
    button.textContent='👥 هنرجویان و ترم‌ها';
    button.setAttribute('onclick',"switchAdminTab('studentTermsLoadingTab')");
    nav.insertBefore(button,nav.querySelector('[onclick*="requestsTab"]')||null);
  }
  if(!document.getElementById('studentTermsLoadingTab')){
    const panel=document.createElement('div');
    panel.id='studentTermsLoadingTab';
    panel.className='admin-panel-tab';
    panel.innerHTML='<div class="admin-section-subhead">👥 مدیریت هنرجویان، ترم‌ها و برنامه جلسات</div><div class="admin-card-section" style="text-align:center;padding:18px 10px"><div style="font-size:12px;color:var(--text-secondary)">در حال آماده‌سازی بخش هنرجویان و ترم‌ها…</div></div>';
    workspace.appendChild(panel);
  }
}
function finishStudentTermsLoadingTab(){
  const button=document.getElementById('studentTermsLoadingButton');
  const panel=document.getElementById('studentTermsLoadingTab');
  const wasActive=!!panel?.classList.contains('active');
  button?.remove();
  panel?.remove();
  if(wasActive&&document.getElementById('studentTermsTab'))switchAdminTab('studentTermsTab');
}
function showStudentTermsLoadingError(message){
  const panel=document.getElementById('studentTermsLoadingTab');
  if(!panel)return;
  panel.innerHTML='<div class="admin-section-subhead">👥 هنرجویان و ترم‌ها</div><div class="admin-card-section" style="padding:14px 10px"><div style="font-size:12px;color:#fb7185;line-height:1.9"></div></div>';
  const detail=panel.querySelector('.admin-card-section div');
  if(detail)detail.textContent=message||'بارگذاری بخش هنرجویان ناموفق بود. اتصال را بررسی و دوباره تلاش کنید.';
}
function waitForGym20StudentTab(){
  return new Promise((resolve,reject)=>{
    const started=Date.now();
    const check=()=>{
      if(window.gym20StudentTermsError){reject(new Error(window.gym20StudentTermsError));return;}
      const tab=document.getElementById('studentTermsTab');
      const button=document.querySelector('.admin-tabs [onclick*="studentTermsTab"]');
      if(tab&&button){window.gym20StudentTermsReady=true;finishStudentTermsLoadingTab();resolve();return;}
      if(Date.now()-started>12000){reject(new Error('تب «هنرجویان و ترم‌ها» پس از بارگذاری فایل تخصصی ساخته نشد. لطفاً صفحه را یک‌بار تازه‌سازی کنید؛ اگر تکرار شد، خطای اجرای ماژول باید بررسی شود.'));return;}
      setTimeout(check,100);
    };
    check();
  });
}
let gym20ExerciseModulePromise=null;
function loadGym20ExerciseAdminModule(){
  if(!gym20ExerciseModulePromise){
    const src='/student-exercises.js?v=20261231-exercise-module-cache-v30';
    gym20ExerciseModulePromise=loadGym20Module(src)
      .then(()=>new Promise((resolve,reject)=>{
        const started=Date.now();
        const check=()=>{
          if(window.gym20ExerciseModuleError){reject(new Error(window.gym20ExerciseModuleError));return;}
          if(window.gym20ExerciseModuleMounted){resolve();return;}
          if(Date.now()-started>8000){reject(new Error('ماژول تمرین بارگذاری شد اما رابط تمرین را نصب نکرد.'));return;}
          setTimeout(check,100);
        };
        check();
      }))
      .then(()=>{
        const exerciseTab=document.getElementById('exercisesTab');
        if(exerciseTab&&exerciseTab.classList.contains('active'))window.dispatchEvent(new Event('gym20:exercise-tab-opened'));
      })
      .catch(err=>{
        gym20ExerciseModulePromise=null;
        console.warn('GYM20 exercise module will retry when its tab is opened again:',err);
        return null;
      });
  }
  return gym20ExerciseModulePromise;
}
function loadGym20AdminModules(){
  if(!gym20AdminModulesPromise){
    window.gym20StudentTermsReady=false;
    window.gym20StudentTermsError='';
    // Keep the student/term tab independent. Exercise tools are mounted lazily
    // after the student workspace is visible, so they cannot delay this tab.
    const requiredModules=[
      '/student-terms.js?v=20261231-admin-session-row-specificity-v11'
    ];
    const optionalModules=[
      '/student-push-admin.js?v=20261125-push-independent-v1'
    ];
    gym20AdminModulesPromise=Promise.all(requiredModules.map(loadGym20Module))
      .then(waitForGym20StudentTab)
      .then(()=>{
        // Watch the integrated tab as a fallback for mobile tab navigation paths.
        const studentTab=document.getElementById('studentTermsTab');
        if(studentTab){
          let exerciseObserver=null;
          const ensureExercises=()=>{
            if(studentTab.classList.contains('active')){
              exerciseObserver?.disconnect();
              if(gym20OwnerAuthorized)loadGym20ExerciseAdminModule();
            }
          };
          exerciseObserver=new MutationObserver(ensureExercises);
          exerciseObserver.observe(studentTab,{attributes:true,attributeFilter:['class']});
          ensureExercises();
        }
        // Optional notification controls load in the background after the tab is ready.
        optionalModules.forEach(src=>loadGym20Module(src).catch(err=>{
          console.warn('GYM20 optional admin module failed:',src,err);
          return null;
        }));
      })
      .catch(err=>{gym20AdminModulesPromise=null;throw err;});
  }
  return gym20AdminModulesPromise;
}
function openAuthorizedAdminPanel(){
  if(!gym20OwnerAuthorized)return;
  const modal=document.getElementById('adminModal');
  if(modal)modal.style.display='flex';
  loadAdminForm();
  ensureStudentTermsLoadingTab();
  const status=document.getElementById('adminModulesStatus');
  if(status){status.textContent='پنل مدیریت باز شد؛ بخش‌های تخصصی در پس‌زمینه آماده می‌شوند…';status.style.color='#e2e8f0';}
  loadGym20AdminModules().then(()=>{
    if(!gym20OwnerAuthorized)return;
    window.dispatchEvent(new Event('gym20:owner-authorized'));
    if(status)status.textContent='';
  }).catch(err=>{
    console.error('GYM20 admin modules failed:',err);
    if(status){status.textContent=err.message||'بارگذاری یکی از بخش‌های مدیریتی ناموفق بود؛ اتصال را بررسی و دوباره تلاش کنید.';status.style.color='#fb7185';}
    showStudentTermsLoadingError(err.message);
    setAdminLoginStatus(err.message||'بارگذاری پنل مدیریت ناموفق بود.',true);
  });
}
function setAdminLoginStatus(message,isError=false){
  adminLoginError.textContent=message||'';
  adminLoginError.style.color=isError?'#fb7185':'#34d399';
}
async function ensureGym20AdminAuth(){
  await loadGym20SupabaseSdk();
  if(!gym20AdminAuth){
    if(!window.GYM20AdminAuth)throw new Error('ماژول ورود مدیر بارگذاری نشده است.');
    gym20AdminAuth=window.GYM20AdminAuth.init({
      url:GYM20_SUPABASE_URL,
      publishableKey:GYM20_SUPABASE_ANON_KEY,
      onStatus:setAdminLoginStatus,
      onAuthorized:()=>{
        gym20OwnerAuthorized=true;
        closeAdminLogin();
        if(gym20AppDataLoaded)openAuthorizedAdminPanel();
      }
    });
    gym20AdminClient=gym20AdminAuth.getClient();
  }
  return gym20AdminAuth;
}
async function openAdminLogin(){
  gym20AdminLoginOpener=document.activeElement&&document.activeElement!==document.body?document.activeElement:adminBtn;
  adminLoginModal.inert=false;
  adminLoginModal.setAttribute('aria-hidden','false');
  setAdminLoginStatus('');
  // Warm the delayed admin tabs while the manager enters credentials.
  // This overlaps network loading with authentication instead of waiting
  // until the admin workspace has already opened.
  loadGym20AdminModules().catch(err=>console.warn('GYM20 admin tab preload failed:',err));
  adminLoginEmail.value='';
  adminLoginModal.inert=false;
  adminLoginModal.setAttribute('aria-hidden','false');
  adminLoginModal.classList.add('open');
  setTimeout(()=>adminLoginEmail.focus(),80);
  try{const auth=await ensureGym20AdminAuth();await auth.verifyOwner().catch(()=>{});}
  catch(e){setAdminLoginStatus(e.message,true);}
}
function closeAdminLogin(){
  if(adminLoginModal.contains(document.activeElement))document.activeElement.blur();
  adminLoginModal.classList.remove('open');
  adminLoginModal.inert=true;
  adminLoginModal.setAttribute('aria-hidden','true');
  const target=gym20AdminLoginOpener&&gym20AdminLoginOpener.isConnected?gym20AdminLoginOpener:adminBtn;
  if(target&&typeof target.focus==='function')requestAnimationFrame(()=>{if(!adminLoginModal.classList.contains('open'))target.focus({preventScroll:true});});
}
adminBtn.onclick=openAdminLogin;
document.getElementById('closeAdminLogin').onclick=closeAdminLogin;
adminLoginForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const submit=document.getElementById('adminLoginSubmit');
  const old=submit.textContent;
  submit.disabled=true;submit.textContent='در حال بررسی…';
  try{
    const auth=await ensureGym20AdminAuth();
    await auth.signInWithPassword(adminLoginEmail.value.trim(),adminLoginPassword.value);
    adminLoginPassword.value='';
    await auth.verifyOwner();
  }catch(err){setAdminLoginStatus(err.message||'ایمیل یا رمز عبور صحیح نیست.',true);}
  finally{submit.disabled=false;submit.textContent=old;}
});
adminLoginModal.addEventListener('click',e=>{if(e.target===adminLoginModal)closeAdminLogin();});
document.getElementById('adminLogoutBtn').addEventListener('click',async()=>{
  try{if(gym20AdminAuth)await gym20AdminAuth.signOut();}
  catch(e){alert(e.message||'خروج ناموفق بود.');return;}
  gym20OwnerAuthorized=false;
  document.getElementById('adminModal').style.display='none';
  switchAdminTab('pricesTab');
});
closeAdmin.onclick=()=>{adminModal.style.display='none';};
function cleanLegacy(s){return (s||'').replace(/مرحله اول:\s*/g,'').replace(/برای مشاهده شرایط دوره، سبک‌ها و محاسبه شهریه،\s*/g,'').trim();}

// مدیریت لیست دریافت‌کنندگان تلگرام در پنل مدیریت
function renderTgRecipientsList(){
    const c=document.getElementById('adminTgRecipientsContainer');if(!c)return;c.innerHTML="";
    if(!Array.isArray(adminTgRecipients))adminTgRecipients=[];
    if(!adminTgRecipients.length){
        c.innerHTML='<div style="font-size:.62rem;color:var(--text-secondary);text-align:center;padding:5px;">هنوز دریافت‌کننده دیگری افزوده نشده است.</div>';
        return;
    }
    adminTgRecipients.forEach((rc,idx)=>{
        const row=document.createElement('div');row.className='admin-style-row';
        row.innerHTML=`<input type="text" dir="ltr" spellcheck="false" placeholder="آیدی یا چت‌آیدی (مثلاً 123456789 یا @username)" value="${rc||''}" oninput="updateTgRecipient(${idx},this.value)"><button type="button" class="delete-style-btn" onclick="deleteTgRecipient(${idx})">🗑️</button>`;
        c.appendChild(row);
    });
}
function addNewTgRecipientInput(){
    if(!Array.isArray(adminTgRecipients))adminTgRecipients=[];
    adminTgRecipients.push("");
    renderTgRecipientsList();
}
function updateTgRecipient(idx,val){
    if(adminTgRecipients[idx]!==undefined)adminTgRecipients[idx]=val.trim();
}
function deleteTgRecipient(idx){
    adminTgRecipients.splice(idx,1);
    renderTgRecipientsList();
}

async function dispatchTelegramNotification(info, isTest = false) {
    const tg = appData.telegramConfig || {};
    if (!isTest && tg.enabled === false) throw new Error('ارسال تلگرام در تنظیمات پنل غیرفعال است.');
    const endpoint = GYM20_SUPABASE_URL + '/functions/v1/telegram-notify';
    const payload = isTest ? { isTest: true } : { request_id: info.request_id };
    const headers = {
        'apikey': GYM20_SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + GYM20_SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
    };
    if (isTest) {
        const client = window.GYM20AdminAuth?.getClient?.();
        if (!client) throw new Error('نشست مدیر برای ارسال پیام آزمایشی پیدا نشد.');
        const { data, error } = await client.auth.getSession();
        if (error || !data?.session?.access_token) throw new Error('ابتدا وارد پنل مدیریت شوید.');
        headers.Authorization = 'Bearer ' + data.session.access_token;
    }
    const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(payload) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.detail || result.error || 'ارسال پیام تلگرام ناموفق بود');
    return [{ ok: true, recipient: 'تنظیم‌شده در سرور' }];
}

async function testSendTelegramNotification() {
    const btn = document.getElementById('testTgNotificationBtn');
    const statusEl = document.getElementById('tgTestResultBox');
    if (!btn || !statusEl) return;
    const oldText = btn.innerText;

    btn.disabled = true;
    btn.innerText = '⏳ در حال ارسال پیام تست...';
    statusEl.textContent = 'در حال ارتباط با تابع امن تلگرام...';

    try {
        await dispatchTelegramNotification({}, true);
        statusEl.innerHTML = '<span style="color:#10b981;">🎉 پیام آزمایشی با موفقیت ارسال شد.</span>';
    } catch (e) {
        statusEl.innerHTML = '<span style="color:#f87171;">❌ ' + String(e.message || e) + '</span>';
    } finally {
        btn.disabled = false;
        btn.innerText = oldText;
    }
}

function loadAdminForm(){
    selectTheme(appData.theme||'stealth');
    currentEditingRuleKey=(window.gym20RuleSelector||document.getElementById('ruleSelector')).value;safeSetValue('activeRuleTextarea',normalizeRuleText((appData.rules&&appData.rules[currentEditingRuleKey])||''));
    if(appData.multipliers){safeSetValue('editOnlineFactor',appData.multipliers.online||0.8);safeSetValue('editSemiFactor',appData.multipliers.semi||1.4);safeSetValue('editPrivateFactor',appData.multipliers.private||2.0);safeSetValue('editVipFactor',appData.multipliers.vip||3.0);}
    if(appData.sessionRates){safeSetValue('editRate8',appData.sessionRates["8"]||1.0);safeSetValue('editRate10',appData.sessionRates["10"]||1.25);safeSetValue('editRate12',appData.sessionRates["12"]||1.5);}
    const northPricing=appData.regionClassPricing?.reg_north||{};
    const privatePricing=northPricing.private||{base:{"8":18000000,"10":20000000,"12":22000000},secondStyleAddon:2000000,additionalStyleAddon:500000};
    const vipPricing=northPricing.vip||{base:{"8":20000000,"10":22000000,"12":24000000},secondStyleAddon:2000000,additionalStyleAddon:1000000};
    ["8","10","12"].forEach(n=>{safeSetValue('editNorthPrivate'+n,formatNumberEn(privatePricing.base?.[n]??({8:18000000,10:20000000,12:22000000}[n])));safeSetValue('editNorthVip'+n,formatNumberEn(vipPricing.base?.[n]??({8:20000000,10:22000000,12:24000000}[n])));});
    safeSetValue('editNorthPrivateSecond',formatNumberEn(privatePricing.secondStyleAddon??2000000));
    safeSetValue('editNorthPrivateExtra',formatNumberEn(privatePricing.additionalStyleAddon??500000));
    safeSetValue('editNorthVipSecond',formatNumberEn(vipPricing.secondStyleAddon??2000000));
    safeSetValue('editNorthVipExtra',formatNumberEn(vipPricing.additionalStyleAddon??1000000));
    const bO=appData.buttons||{};
    const tO=appData.titles||{};
    const formVals = {
        editBtnOnlinePay: bO.onlinePay || '💳 پرداخت آنلاین', editBtnCopyCard: bO.copyCard || '📋 کپی کارت', editBtnSendReceipt: bO.sendReceipt || '📩 ارسال فیش', editBtnSubmitReg: bO.submitReg || 'ارسال درخواست ثبت‌نام', editBtnMusicJoin: bO.musicJoin || 'عضویت 🎵', editBtnInsta: bO.instaBtn || '📸 اینستاگرام', editBtnTele: bO.teleBtn || '✈️ تلگرام / ایتا', editBtnPhone: bO.phoneBtn || '📞 تماس تلفنی',
        editTitleRegionSection: cleanLegacy(tO.regionSection) || '📍 انتخاب منطقه در تهران', editTitleRegionIntro: cleanLegacy(tO.regionIntro) || 'لطفاً ابتدا منطقه مورد نظر خود را در تهران انتخاب کنید:', editTitleStylesSection: tO.stylesSection || '🥋 ۱. نوع کلاس، سبک‌ها و جلسات', editTitleReg: tO.regTitle || '📝 فرم ثبت‌نام هنرجو', editTitleRulesSection: tO.rulesSection || '📌 ۲. شرایط برگزاری و قوانین دوره', editTitleGeneralRulesTitle: tO.generalRulesTitle || 'قوانین عمومی و انضباطی آکادمی', editTitleBankInfo: tO.bankInfoTitle || 'اطلاعات واریز شهریه', editTitleContactsSection: tO.contactsSection || '💬 ۳. راه‌های ارتباطی با مربی',
        editTitleFullNameLabel: tO.fullNameLabel || 'نام و نام خانوادگی *', editTitlePhoneLabel: tO.phoneLabel || 'شماره موبایل *', editTitleBirthDateLabel: 'تولد شمسی', editTitleNotesLabel: tO.notesLabel || 'توضیحات (اختیاری)', editTitleRulesAgreement: tO.rulesAgreement || 'قوانین و شرایط کلاس را با دقت مطالعه کردم و می‌پذیرم.', editTitlePaymentConfirmed: tO.paymentConfirmed || 'پرداخت شهریه را انجام داده‌ام و تأیید می‌کنم.',
        editLabelAdult: tO.labelAdult || 'بزرگسالان', editLabelKids: tO.labelKids || 'کودکان', editTitleClassTypeLabel: tO.classTypeLabel || 'نوع برگزاری کلاس:', editTitleSessionCountLabel: tO.sessionCountLabel || 'تعداد جلسات هر ترم:', editTitleStylesChoiceLabel: tO.stylesChoiceLabel || 'سبک‌های مجاز این کلاس:', editTitleTuitionLabel: tO.tuitionLabel || 'شهریه نهایی ترم:', editTitleClassRulesLabel: tO.classRulesLabel || 'شرایط نوع کلاس:', editTitleSessionRulesLabel: tO.sessionRulesLabel || 'شرایط تعداد جلسات ترم:'
    };
    Object.entries(formVals).forEach(([k,v])=>safeSetValue(k,v));
    const cO=appData.card||{};safeSetValue('editCardNum',cO.cleanNumber||'');safeSetValue('editCardOwner',cO.owner||'');safeSetValue('editGatewayLink',cO.gatewayLink||'');
    const ctO=appData.contact||{};safeSetValue('editPhone',ctO.phone||'');safeSetValue('editInsta',ctO.instagram||'');safeSetValue('editTele',ctO.telegram||'');
    safeSetValue('editBrandTag',appData.brandTag||'');safeSetValue('editBannerTitle',appData.bannerTitle||'');safeSetValue('editBannerSubtitle',appData.bannerSubtitle||'');safeSetValue('editBannerBg',appData.bannerBg||'');
    const mO=appData.musicChannel||{};safeSetValue('editMusicName',mO.name||'');safeSetValue('editMusicId',mO.id||'');safeSetValue('editMusicLink',mO.link||'');
    const topCards=appData.topChannelCards||{};
    const topMusicVisible=document.getElementById('editTopMusicCardVisible');if(topMusicVisible)topMusicVisible.checked=topCards.musicEnabled!==false;
    const topMeowxVisible=document.getElementById('editTopMeowxCardVisible');if(topMeowxVisible)topMeowxVisible.checked=topCards.meowxEnabled!==false;
    const pO=appData.promoPopup||{};const pChk=document.getElementById('editPromoEnabled');if(pChk)pChk.checked=pO.enabled!==false;const pDescChk=document.getElementById('editPromoShowDescription');if(pDescChk)pDescChk.checked=pO.showChannelDescription===true;safeSetValue('editPromoTitle',pO.title||'');safeSetValue('editPromoText',pO.text||'');safeSetValue('editPromoCode',pO.code||'');safeSetValue('editPromoLink',pO.link||'');safeSetValue('editPromoImg',pO.img||'');safeSetValue('editPromoBtn',pO.btnText||'');safeSetValue('editPromoChannelTitle',pO.channelTitle||'');safeSetValue('editPromoChannelDescription',pO.channelDescription||'');renderPromoChannelPreview(pO.channelTitle||'',pO.channelDescription||'',!!(pO.channelTitle||pO.channelDescription));
    
    // لود تنظیمات تلگرام
    const tgO=appData.telegramConfig||{};
    const tgChk=document.getElementById('editTgEnabled');if(tgChk)tgChk.checked=tgO.enabled===true;
    safeSetValue('editTgBotToken',tgO.botToken||'');
    safeSetValue('editTgChannelId',tgO.channelId||'');
    safeSetValue('editTgAdminChatId',tgO.adminChatId||'');
    adminTgRecipients=Array.isArray(tgO.extraRecipients)?[...tgO.extraRecipients]:[];
    renderTgRecipientsList();

    renderAdminRegionsNav();renderAdminStylesList();loadAdminClassTypeConfig();
}

function collectFormData(){
    appData.theme=selectedThemeKey||'stealth';if(!appData.rules)appData.rules={};appData.rules[currentEditingRuleKey]=normalizeRuleText(document.getElementById('activeRuleTextarea').value);
    appData.multipliers={normal:1.0,online:Number(document.getElementById('editOnlineFactor').value)||0.8,semi:Number(document.getElementById('editSemiFactor').value)||1.4,private:Number(document.getElementById('editPrivateFactor').value)||2.0,vip:Number(document.getElementById('editVipFactor').value)||3.0};
    appData.sessionRates={"8":Number(document.getElementById('editRate8').value)||1.0,"10":Number(document.getElementById('editRate10').value)||1.25,"12":Number(document.getElementById('editRate12').value)||1.5};
    if(!appData.regionClassPricing)appData.regionClassPricing={};
    if(!appData.regionClassPricing.reg_north)appData.regionClassPricing.reg_north={};
    const priceValue=id=>parsePureNumber(document.getElementById(id)?.value||'');
    appData.regionClassPricing.reg_north.private={base:{"8":priceValue('editNorthPrivate8')||18000000,"10":priceValue('editNorthPrivate10')||20000000,"12":priceValue('editNorthPrivate12')||22000000},secondStyleAddon:priceValue('editNorthPrivateSecond')||2000000,additionalStyleAddon:priceValue('editNorthPrivateExtra')||500000};
    appData.regionClassPricing.reg_north.vip={base:{"8":priceValue('editNorthVip8')||20000000,"10":priceValue('editNorthVip10')||22000000,"12":priceValue('editNorthVip12')||24000000},secondStyleAddon:priceValue('editNorthVipSecond')||2000000,additionalStyleAddon:priceValue('editNorthVipExtra')||1000000};
    const getVal=id=>(document.getElementById(id)?document.getElementById(id).value.trim():'');
    appData.buttons={onlinePay:getVal('editBtnOnlinePay'),copyCard:getVal('editBtnCopyCard'),sendReceipt:getVal('editBtnSendReceipt'),submitReg:getVal('editBtnSubmitReg'),musicJoin:getVal('editBtnMusicJoin'),instaBtn:getVal('editBtnInsta'),teleBtn:getVal('editBtnTele'),phoneBtn:getVal('editBtnPhone')};
    if(!appData.titles)appData.titles={};
    const tFields={
        regionSection:cleanLegacy(getVal('editTitleRegionSection'))||'📍 انتخاب منطقه در تهران',regionIntro:cleanLegacy(getVal('editTitleRegionIntro'))||'لطفاً ابتدا منطقه مورد نظر خود را در تهران انتخاب کنید:',stylesSection:getVal('editTitleStylesSection'),regTitle:getVal('editTitleReg'),rulesSection:getVal('editTitleRulesSection'),generalRulesTitle:getVal('editTitleGeneralRulesTitle'),bankInfoTitle:getVal('editTitleBankInfo'),contactsSection:getVal('editTitleContactsSection'),
        fullNameLabel:getVal('editTitleFullNameLabel'),phoneLabel:getVal('editTitlePhoneLabel'),birthDateLabel:getVal('editTitleBirthDateLabel'),notesLabel:getVal('editTitleNotesLabel'),rulesAgreement:getVal('editTitleRulesAgreement'),paymentConfirmed:getVal('editTitlePaymentConfirmed'),
        labelAdult:getVal('editLabelAdult'),labelKids:getVal('editLabelKids'),classTypeLabel:getVal('editTitleClassTypeLabel'),sessionCountLabel:getVal('editTitleSessionCountLabel'),stylesChoiceLabel:getVal('editTitleStylesChoiceLabel'),tuitionLabel:getVal('editTitleTuitionLabel'),classRulesLabel:getVal('editTitleClassRulesLabel'),sessionRulesLabel:getVal('editTitleSessionRulesLabel')
    };
    Object.assign(appData.titles,tFields);
    appData.brandTag=getVal('editBrandTag');appData.bannerTitle=getVal('editBannerTitle');appData.bannerSubtitle=getVal('editBannerSubtitle');appData.bannerBg=getVal('editBannerBg');
    
    // تبدیل ارقام فارسی به انگلیسی برای شماره کارت
    const raw=toEnglishDigits(document.getElementById('editCardNum').value).replace(/\D/g,'');
    appData.card={bank:"بانک سامان",number:"6037 9976 5181 4742",cleanNumber:"6037997651814742",sheba:"IR230170000000390193787002",owner:getVal("editCardOwner"),gatewayLink:getVal("editGatewayLink")};
    appData.contact={phone:toEnglishDigits(getVal('editPhone')),instagram:getVal('editInsta'),telegram:getVal('editTele')};
    appData.musicChannel={name:getVal('editMusicName')||'کانال موزیک GYM20MUSIC',id:getVal('editMusicId')||'@GYM20MUSIC',link:getVal('editMusicLink')||'https://t.me/GYM20MUSIC',avatar:"music.webp"};
    appData.topChannelCards={musicEnabled:!!document.getElementById('editTopMusicCardVisible')?.checked,meowxEnabled:!!document.getElementById('editTopMeowxCardVisible')?.checked};
    appData.promoPopup={enabled:document.getElementById('editPromoEnabled').checked,showChannelDescription:document.getElementById('editPromoShowDescription').checked,title:getVal('editPromoTitle'),text:getVal('editPromoText'),code:getVal('editPromoCode'),link:getVal('editPromoLink'),img:getVal('editPromoImg'),btnText:getVal('editPromoBtn'),channelTitle:getVal('editPromoChannelTitle'),channelDescription:getVal('editPromoChannelDescription')};

    // ذخیره تنظیمات تلگرام
    appData.telegramConfig={
        enabled:document.getElementById('editTgEnabled')?document.getElementById('editTgEnabled').checked:false,
        botToken:(document.getElementById('editTgBotToken')?.value||'').trim(),
        channelId:(document.getElementById('editTgChannelId')?.value||'').trim(),
        adminChatId:(document.getElementById('editTgAdminChatId')?.value||'').trim(),
        extraRecipients:(adminTgRecipients||[]).map(x=>(x||'').trim()).filter(Boolean)
    };
}


document.getElementById('autoCommitBtn').onclick=async()=>{
    const btn=document.getElementById('autoCommitBtn'),oldText=btn.innerText;
    btn.innerText='⏳ در حال ذخیره در سرور و گیت‌هاب...';btn.disabled=true;
    try{
        collectFormData();
        localStorage.setItem('sports_reg_data',JSON.stringify(appData));
        applyDataToUI();updateClassStatusAndStylesFlow();
        
        let dbSynced=false;
        // ذخیره با کلاینت احراز هویت‌شده مدیر؛ کلید Publishable فقط برای شناسایی پروژه است و مجوز نوشتن نیست.
        try {
            if(!gym20OwnerAuthorized||!gym20AdminClient)throw new Error('نشست معتبر مدیر برای ذخیره تنظیمات پیدا نشد؛ دوباره وارد پنل شوید.');
            let {data:sessionResult,error:sessionError}=await gym20AdminClient.auth.getSession();
            if(sessionError)throw sessionError;
            if(!sessionResult?.session?.access_token){
                const refreshed=await gym20AdminClient.auth.refreshSession();
                if(refreshed.error)throw refreshed.error;
            }
            const {data:savedRow,error:saveError}=await gym20AdminClient
                .schema('gym20')
                .from('site_settings')
                .update({value:appData})
                .eq('key','public_site_config')
                .select('key,value')
                .maybeSingle();
            if(saveError)throw saveError;
            if(!savedRow||savedRow.key!=='public_site_config'||!savedRow.value||typeof savedRow.value!=='object'){
                throw new Error('دیتابیس ردیف تنظیمات را تأیید نکرد؛ هیچ تغییری به‌عنوان ذخیره‌شده اعلام نشد.');
            }
            // تأیید بازخوانی از سرور، به‌ویژه برای جلوگیری از گم‌شدن منطقه تازه‌افزوده‌شده.
            const {data:verifiedRow,error:verifyError}=await gym20AdminClient
                .schema('gym20')
                .from('site_settings')
                .select('value')
                .eq('key','public_site_config')
                .single();
            if(verifyError)throw verifyError;
            const expectedRegions=Array.isArray(appData.regions)?appData.regions:[];
            const storedRegions=Array.isArray(verifiedRow?.value?.regions)?verifiedRow.value.regions:[];
            const regionCheck=expectedRegions.every(expected=>{
                const actual=storedRegions.find(item=>String(item.id)===String(expected.id));
                return actual&&actual.name===expected.name&&Number(actual.kidsBase)===Number(expected.kidsBase)&&Number(actual.adultBase)===Number(expected.adultBase)&&Number(actual.extraStylePrice)===Number(expected.extraStylePrice)&&JSON.stringify([...(actual.areas||[])].sort())===JSON.stringify([...(expected.areas||[])].sort());
            });
            if(!regionCheck||storedRegions.length!==expectedRegions.length){
                throw new Error('ذخیره انجام شد اما تأیید نهایی مناطق با اطلاعات پنل یکسان نیست؛ دوباره تلاش کنید.');
            }
            dbSynced=true;
        } catch(e) {
            console.error('GYM20 authenticated settings save failed:',e);
            throw new Error(e?.message||'ذخیره آنلاین تنظیمات ناموفق بود.');
        }

        if(dbSynced){
            adminModal.style.display='none';
            alert('✅ تنظیمات در دیتابیس آنلاین ذخیره و تأیید شد؛ برای همه کاربران اعمال می‌شود.');
        } else {
            alert('⚠️ ذخیره آنلاین تأیید نشد. تغییرات فعلاً فقط در همین مرورگر هستند؛ پنل باز می‌ماند تا دوباره تلاش کنید.');
        }
    }catch(err){
        console.error(err);
        alert('❌ ذخیره تنظیمات کامل نشد: ' + String(err.message || err) + '؛ پنل باز می‌ماند.');
    }finally{
        btn.innerText=oldText;btn.disabled=false;
    }
};

function openReceiptChannelPicker(phone,telegramLink){
 // Close the registration guide hint before showing the receipt-channel dialog.
 if(typeof window.gym20GuidedFlowClear==='function')window.gym20GuidedFlowClear();
 const digits=toEnglishDigits(String(phone||'')).replace(/\D/g,'');
 const smsHref=digits?'sms:'+digits:'sms:';
 const tgHref=String(telegramLink||'').trim()||'https://t.me/';
 const waNumber=digits.startsWith('0')?'98'+digits.slice(1):digits;
 const waHref=waNumber?'https://wa.me/'+waNumber:'https://wa.me/';
 const modal=document.createElement('div');modal.id='g20ReceiptChannelModal';
 modal.innerHTML='<style>'+
 '#g20ReceiptChannelModal{position:fixed;inset:0;z-index:1000000;display:grid;place-items:center;padding:12px;background:rgba(3,6,11,.48);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);font-family:Vazirmatn,sans-serif}'+
 '#g20ReceiptChannelModal .panel{position:relative;isolation:isolate;overflow:hidden;width:min(100%,310px);padding:15px;border-radius:18px;border:1px solid rgba(218,190,133,.28);background:linear-gradient(150deg,#252c36 0%,#171d26 52%,#111720 100%);box-shadow:0 18px 55px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,255,255,.07);color:#edf1f6}'+
 '#g20ReceiptChannelModal .panel:before{content:"";position:absolute;z-index:-1;inset:0 18% auto;height:1px;background:linear-gradient(90deg,transparent,rgba(232,205,157,.75),transparent)}'+
 '#g20ReceiptChannelModal .eyebrow{display:flex;align-items:center;gap:6px;margin-bottom:6px;color:#bda77e;font:700 8px Montserrat,Vazirmatn,sans-serif;letter-spacing:1.3px;text-transform:uppercase}'+
 '#g20ReceiptChannelModal .eyebrow:before{content:"";width:18px;height:1px;background:#c9ad79}'+
 '#g20ReceiptChannelModal h3{margin:0;color:#f2dfbd;font-size:14px;font-weight:900;letter-spacing:-.2px}'+
 '#g20ReceiptChannelModal p{margin:5px 0 11px;color:#aeb8c5;font-size:9px;line-height:1.8}'+
 '#g20ReceiptChannelModal .options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}'+
 '#g20ReceiptChannelModal .options a{position:relative;min-height:57px;display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:8px;border-radius:12px;border:1px solid rgba(255,255,255,.09);background:linear-gradient(145deg,rgba(255,255,255,.075),rgba(255,255,255,.025));color:#edf2f7;text-decoration:none;font-size:10px;font-weight:800;transition:transform .18s ease,border-color .18s ease,background .18s ease;box-shadow:inset 0 1px 0 rgba(255,255,255,.035)}'+
 '#g20ReceiptChannelModal .options a:after{content:"↗";position:absolute;left:11px;top:10px;color:rgba(220,228,237,.45);font:12px Montserrat,sans-serif}'+
 '#g20ReceiptChannelModal .options a:active{transform:scale(.975)}'+
 '#g20ReceiptChannelModal .options a .channel-icon{width:31px;height:31px;flex:0 0 31px;display:grid;place-items:center;border-radius:9px;background:rgba(255,255,255,.075);font-size:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}'+
 '#g20ReceiptChannelModal .options a .channel-name{display:block;line-height:1.5}'+
 '#g20ReceiptChannelModal .options a .channel-caption{display:block;margin-top:2px;color:#8f9baa;font-size:8px;font-weight:500}'+
 '#g20ReceiptChannelModal .options a.telegram{border-color:rgba(68,160,220,.25)}#g20ReceiptChannelModal .options a.telegram .channel-icon{background:rgba(48,145,205,.14)}'+
 '#g20ReceiptChannelModal .options a.bale{border-color:rgba(78,143,224,.23)}#g20ReceiptChannelModal .options a.bale .channel-icon{background:rgba(55,125,214,.14)}'+
 '#g20ReceiptChannelModal .options a.whatsapp{border-color:rgba(62,183,117,.25)}#g20ReceiptChannelModal .options a.whatsapp .channel-icon{background:rgba(43,166,99,.14)}'+
 '#g20ReceiptChannelModal .options a.sms{border-color:rgba(218,190,133,.38);background:linear-gradient(145deg,rgba(218,190,133,.12),rgba(255,255,255,.025))}#g20ReceiptChannelModal .options a.sms .channel-icon{background:rgba(218,190,133,.15)}'+
 '#g20ReceiptChannelModal button{display:block;width:100%;margin-top:15px;padding:10px;border:1px solid rgba(255,255,255,.07);border-radius:11px;background:rgba(255,255,255,.045);color:#cbd5e1;font:700 10px Vazirmatn,sans-serif;transition:background .18s ease}'+
 '#g20ReceiptChannelModal button:active{background:rgba(255,255,255,.1)}'+
 '@media(hover:hover){#g20ReceiptChannelModal .options a:hover{transform:translateY(-2px);border-color:rgba(218,190,133,.48);background:rgba(255,255,255,.09)}}'+
 '@media(max-width:360px){#g20ReceiptChannelModal .panel{padding:17px;border-radius:19px}#g20ReceiptChannelModal .options{gap:8px}#g20ReceiptChannelModal .options a{min-height:68px;padding:9px;gap:8px}#g20ReceiptChannelModal .options a .channel-icon{width:34px;height:34px;flex-basis:34px;font-size:17px}}'+
 '</style><div class="panel" role="dialog" aria-modal="true" aria-labelledby="g20ReceiptTitle"><div class="eyebrow">GYM20 · PAYMENT</div><h3 id="g20ReceiptTitle">انتخاب روش ارسال فیش</h3><p>روش موردنظر را انتخاب کنید؛ پس از باز شدن برنامه، تصویر فیش را پیوست کنید.</p><div class="options">'+
 '<a class="telegram" href="'+tgHref+'" target="_blank" rel="noopener"><span class="channel-icon"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#29A9EB" d="M21.8 3.2 18.5 20c-.25 1.18-.92 1.47-1.86.92l-5.15-3.8-2.49 2.4c-.28.28-.52.52-1.06.52l.38-5.25L17.87 6.4c.4-.38-.09-.59-.62-.21L5.91 13.3.83 11.71c-1.1-.34-1.12-1.1.23-1.63L20.9 2.4c.91-.33 1.71.22.9.8Z"/></svg></span><span><span class="channel-name">تلگرام</span><span class="channel-caption">Telegram</span></span></a>'+
 '<a class="bale" href="https://ble.ir/" target="_blank" rel="noopener"><span class="channel-icon"><svg viewBox="0 0 32 32" width="25" height="25" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2787E8"/><path fill="#fff" d="M9 7h8.2c4.2 0 6.8 2.1 6.8 5.4 0 2-1.1 3.5-3 4.3 2.3.6 3.6 2.2 3.6 4.4 0 3.7-2.9 5.9-7.5 5.9H9V7Zm6.9 8.3c2 0 3.1-.8 3.1-2.2s-1.1-2.2-3.1-2.2h-2v4.4h2Zm.7 8.1c2.2 0 3.4-.8 3.4-2.4s-1.2-2.4-3.4-2.4h-2.7v4.8h2.7Z"/></svg></span><span><span class="channel-name">بله</span><span class="channel-caption">Bale</span></span></a>'+
 '<a class="whatsapp" href="'+waHref+'" target="_blank" rel="noopener"><span class="channel-icon"><svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="#25D366" d="M12.04 2a9.9 9.9 0 0 0-8.52 14.94L2 22l5.2-1.36A9.96 9.96 0 1 0 12.04 2Zm0 18.1a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.08.8.82-3-.2-.31a8.13 8.13 0 1 1 6.89 3.82Zm4.46-6.09c-.24-.12-1.43-.7-1.65-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.92-1.18-.71-.63-1.19-1.41-1.33-1.65-.14-.24-.02-.37.1-.49.11-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.46-.4-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.09 3.62.57.25 1.02.4 1.37.51.58.18 1.1.15 1.51.09.46-.07 1.43-.58 1.63-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"/></svg></span><span><span class="channel-name">واتساپ</span><span class="channel-caption">WhatsApp</span></span></a>'+
 '<a class="sms" href="'+smsHref+'"><span class="channel-icon"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path fill="#D9C08E" d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9l-5.5 3V18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v11h3.5v1.55L10.35 16H20V5H4Z"/><path fill="#D9C08E" d="M6 8h12v1.5H6zm0 3.5h8v1.5H6z"/></svg></span><span><span class="channel-name">پیامک</span><span class="channel-caption">SMS</span></span></a>'+
 '</div><button type="button">بستن</button></div>'
 document.body.appendChild(modal);
 modal.querySelector('button').addEventListener('click',()=>modal.remove());
 modal.addEventListener('click',event=>{if(event.target===modal)modal.remove();});
}
function applyDataToUI(){
    const aT=appData.theme||'stealth';selectedThemeKey=aT;document.body.setAttribute('data-color-theme',aT);
    safeSetText('brandTag',appData.brandTag||'آکادمی تخصصی ورزش GYM20🤸');safeSetText('bannerTitle','به دنیای قدرت، تمرکز و انرژی.');safeSetText('bannerSubtitle','خوش آمدید\n🌱🤸🏻‍♂️');
    const hero=document.getElementById('heroBanner');if(hero&&appData.bannerBg)hero.style.backgroundImage=`linear-gradient(135deg,rgba(0,0,0,0.65),rgba(0,0,0,0.65)),url('${appData.bannerBg}')`;
    const bO=appData.buttons||{};
    safeSetText('btn_onlinePay',bO.onlinePay||'💳 پرداخت آنلاین');safeSetText('btn_copyCard',bO.copyCard||'📋 کپی کارت');safeSetText('btn_sendReceipt',bO.sendReceipt||'📩 ارسال فیش');safeSetText('btn_submitReg',bO.submitReg||'ارسال درخواست ثبت‌نام');safeSetText('btn_musicJoin',bO.musicJoin||'عضویت 🎵');safeSetText('instaLink',bO.instaBtn||'📸 اینستاگرام');safeSetText('teleLink',bO.teleBtn||'✈️ تلگرام / ایتا');safeSetText('phoneLink',bO.phoneBtn||'📞 تماس تلفنی');
    const tO=appData.titles||{};
    safeSetText('pill_adult',tO.labelAdult||'بزرگسالان');safeSetText('pill_kids',tO.labelKids||'کودکان');
    safeSetText('txt_regionSection',cleanLegacy(tO.regionSection)||'📍 انتخاب منطقه در تهران');safeSetText('txt_regionIntro',cleanLegacy(tO.regionIntro)||'لطفاً ابتدا منطقه مورد نظر خود را در تهران انتخاب کنید:');
    safeSetText('txt_stylesSection',tO.stylesSection||'🥋 ۱. نوع کلاس، سبک‌ها و جلسات');safeSetText('txt_classTypeLabel',tO.classTypeLabel||'نوع برگزاری کلاس:');safeSetText('txt_sessionCountLabel',tO.sessionCountLabel||'تعداد جلسات هر ترم:');safeSetText('txt_stylesChoiceLabel',tO.stylesChoiceLabel||'سبک‌های مجاز این کلاس:');safeSetText('txt_tuitionLabel',tO.tuitionLabel||'شهریه نهایی ترم:');
    safeSetText('txt_regTitle',tO.regTitle||'📝 فرم ثبت‌نام هنرجو');safeSetText('txt_fullNameLabel',tO.fullNameLabel||'نام و نام خانوادگی *');safeSetText('txt_phoneLabel',tO.phoneLabel||'شماره موبایل *');safeSetText('txt_birthDateLabel','تولد شمسی');safeSetText('txt_notesLabel',tO.notesLabel||'توضیحات (اختیاری)');
    safeSetText('txt_rulesSection','قوانین و مقررات کلاس‌های ورزشی');safeSetText('txt_classRulesLabel',tO.classRulesLabel||'شرایط نوع کلاس:');safeSetText('txt_sessionRulesLabel',tO.sessionRulesLabel||'شرایط تعداد جلسات ترم:');safeSetText('txt_generalRulesTitle',tO.generalRulesTitle||'قوانین عمومی و انضباطی آکادمی');safeSetText('txt_rulesAgreement',tO.rulesAgreement||'قوانین و شرایط کلاس را با دقت مطالعه کردم و می‌پذیرم.');
    safeSetText('txt_bankInfoTitle',tO.bankInfoTitle||'اطلاعات واریز شهریه');safeSetText('txt_paymentConfirmed',tO.paymentConfirmed||'پرداخت شهریه را انجام داده‌ام و تأیید می‌کنم.');safeSetText('txt_contactsSection',tO.contactsSection||'💬 ۳. راه‌های ارتباطی با مربی');
    const cO=appData.card||{};const cardDigits='6037997651814742';const shebaDigits='IR230170000000390193787002';safeSetText('cardNumberText','6037-9976-5181-4742');safeSetText('shebaNumberText','IR23 0170 0000 0039 0193 7870 02');const cardCopyRow=document.getElementById('cardCopyRow');if(cardCopyRow)cardCopyRow.dataset.copyValue=cardDigits;const shebaCopyRow=document.getElementById('shebaCopyRow');if(shebaCopyRow)shebaCopyRow.dataset.copyValue=shebaDigits;safeSetText('cardOwnerText',cO.owner||'');
    const gw=document.getElementById('onlineGatewayBtn');if(gw){if(cO.gatewayLink&&cO.gatewayLink.length>5){gw.href=cO.gatewayLink;gw.style.display='flex';}else gw.style.display='none';}
    const ctO=appData.contact||{};const inL=document.getElementById('instaLink');if(inL)inL.href=ctO.instagram||'#';const teL=document.getElementById('teleLink');if(teL)teL.href=ctO.telegram||'#';const phL=document.getElementById('phoneLink');if(phL)phL.href='tel:'+(ctO.phone||'');const sR=document.getElementById('sendReceiptBtn');if(sR){const receiptPhone=toEnglishDigits(ctO.phone||'').replace(/[^0-9+]/g,'').replace(/(?!^)\\+/g,'');sR.href='#';sR.onclick=event=>{event.preventDefault();openReceiptChannelPicker(receiptPhone,ctO.telegram||'');};}
    const mO=appData.musicChannel||{};const musicTitle=String(mO.name||'کانال موزیک GYM20MUSIC').replace(/✈️?|🎧/gu,'').replace(/\s{2,}/g,' ').trim();safeSetText('musicTitleText',musicTitle||'کانال موزیک GYM20MUSIC');const mcL=document.getElementById('musicCardLink');if(mcL)mcL.href=mO.link||'#';const mAv=document.getElementById('musicAvatarImg');const desiredMusicAvatar='https://raw.githubusercontent.com/gym20music-web/gym20-student-registration-ai-studio/main/music.webp';if(mAv&&mAv.dataset.source!==desiredMusicAvatar){mAv.dataset.source=desiredMusicAvatar;mAv.src=desiredMusicAvatar;}
    const topCards=appData.topChannelCards||{};
    const topMusic=document.getElementById('topMusicChannelLink');if(topMusic){topMusic.style.display=topCards.musicEnabled===false?'none':'inline-flex';topMusic.href=mO.link||'https://t.me/GYM20MUSIC';}
    const topMeowx=document.getElementById('topMeowxChannelLink');if(topMeowx){topMeowx.style.display=topCards.meowxEnabled===false?'none':'inline-flex';topMeowx.href='https://t.me/MEOWX_ACCS';}
    const topMusicImg=document.getElementById('topMusicChannelImage');if(topMusicImg&&topMusicImg.dataset.source!==desiredMusicAvatar){topMusicImg.dataset.source=desiredMusicAvatar;topMusicImg.src=desiredMusicAvatar;}
    const topMeowxImg=document.getElementById('topMeowxChannelImage');if(topMeowxImg&&topMeowxImg.dataset.source!=='MEOWX_ACCS'){topMeowxImg.dataset.source='MEOWX_ACCS';loadTelegramAvatarSafely(topMeowxImg,'MEOWX_ACCS');}
    applyPromoPopupData();updateDynamicRules();renderCustomRegionDropdown();
}

function loadTelegramAvatarSafely(imgElement, cleanUser) {
    if (!cleanUser) {
        imgElement.onerror = null;
        imgElement.src = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=300&auto=format&fit=crop&q=80';
        return;
    }
    const cdns = [
        `https://wsrv.nl/?url=https://t.me/i/userpic/320/${cleanUser}.jpg`,
        `https://images.weserv.nl/?url=t.me/i/userpic/320/${cleanUser}.jpg`,
        `https://t.me/i/userpic/320/${cleanUser}.jpg`
    ];
    let step = 0;
    function tryNext() {
        if (step < cdns.length) {
            imgElement.src = cdns[step++];
        } else {
            imgElement.onerror = null;
            const fallbackSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#34383d"/><stop offset="1" stop-color="#111315"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g)"/><circle cx="64" cy="64" r="54" fill="none" stroke="#c9ad78" stroke-width="3"/><path d="M30 91V39h13l21 29 21-29h13v52H83V61L64 86 45 61v30z" fill="#e6d2a6"/><circle cx="99" cy="29" r="5" fill="#e6d2a6"/></svg>';
            imgElement.src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(fallbackSvg);
        }
    }
    imgElement.onerror = tryNext;
    tryNext();
}

function applyPromoPopupData(){
    const pO=appData.promoPopup||{};
    safeSetText('meoxPromoTitle',pO.title||'✨ عنوان بنر تبلیغاتی');
    safeSetText('meoxPromoText',pO.text||'');
    safeSetText('meoxDiscountCode',pO.code||'');
    safeSetText('meoxPromoBtn',pO.btnText||'ورود به کانال و مشاهده محصولات 🛍️');
    const codeWrap=document.getElementById('meoxPromoCodeContainer');
    if(codeWrap)codeWrap.style.display=pO.code?'flex':'none';
    const channelName=document.getElementById('meoxPromoChannelName');
    if(channelName){channelName.textContent=pO.channelTitle||'';channelName.hidden=!pO.channelTitle;}
    const channelDescription=document.getElementById('meoxPromoChannelDescription');
    if(channelDescription){
        if(pO.showChannelDescription&&pO.channelDescription){renderClickablePromoBio(channelDescription,pO.channelDescription);channelDescription.hidden=false;}
        else{channelDescription.replaceChildren();channelDescription.hidden=true;}
    }
    let link=(pO.link||'').trim();
    const cleanUser=cleanTelegramUsername(link);
    if(link&&!/^https?:\/\//i.test(link))link='https://t.me/'+cleanUser;
    const pBtn=document.getElementById('meoxPromoBtn');if(pBtn)pBtn.href=link||'https://t.me/';
    const pImg=document.getElementById('meoxPromoImg');
    if(pImg){
        if(pO.img&&pO.img.trim().length>5){pImg.onerror=null;pImg.src=pO.img.trim();}
        else if(cleanUser){loadTelegramAvatarSafely(pImg,cleanUser);}
        else{pImg.onerror=null;pImg.src='https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=300&auto=format&fit=crop&q=80';}
    }
}

function renderClickablePromoBio(container,rawText){
    container.replaceChildren();
    const source=String(rawText||'');
    const pattern=/(https?:\/\/[^\s<>"']+|(?:t\.me|telegram\.me)\/[A-Za-z0-9_+/?=.%#-]+|@[A-Za-z0-9_]{4,}|(?:اینستاگرام|instagram)\s*[:：]\s*([A-Za-z0-9._]{2,}))/gi;
    let cursor=0,match;
    while((match=pattern.exec(source))!==null){
        if(match.index>cursor)container.appendChild(document.createTextNode(source.slice(cursor,match.index)));
        let visible=match[0],href='';
        if(match[2])href='https://www.instagram.com/'+match[2].replace(/^@/,'')+'/';
        else if(/^@/.test(visible))href='https://t.me/'+visible.slice(1);
        else{
            const trailing=visible.match(/[),.!؟،؛]+$/);
            if(trailing)visible=visible.slice(0,-trailing[0].length);
            href=/^https?:\/\//i.test(visible)?visible:'https://'+visible;
        }
        const a=document.createElement('a');
        a.className='promo-bio-link';a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=visible;
        container.appendChild(a);
        cursor=pattern.lastIndex;
    }
    if(cursor<source.length)container.appendChild(document.createTextNode(source.slice(cursor)));
}
function renderPromoChannelPreview(title,description,visible=true){
    const wrap=document.getElementById('promoChannelPreview');
    const titleEl=document.getElementById('promoChannelPreviewTitle');
    const descEl=document.getElementById('promoChannelPreviewDescription');
    if(titleEl)titleEl.textContent=title||'';
    if(descEl)descEl.textContent=description||'توضیحی برای این کانال ثبت نشده است.';
    if(wrap)wrap.hidden=!visible||(!title&&!description);
}
function setPromoChannelStatus(message,type=''){
    const el=document.getElementById('promoChannelFetchStatus');
    if(!el)return;
    el.textContent=message;el.className='promo-channel-status'+(type?' '+type:'');
}
let promoFetchInFlight=false;
let promoFetchedForLink='';
async function fetchPromoChannelInfo(){
    const input=document.getElementById('editPromoLink');
    const btn=document.getElementById('fetchPromoChannelBtn');
    const link=(input?.value||'').trim();
    const username=cleanTelegramUsername(link);
    if(!username){setPromoChannelStatus('ابتدا لینک یا آیدی عمومی کانال را وارد کنید.','error');return;}
    if(promoFetchInFlight)return;
    promoFetchInFlight=true;
    if(btn){btn.disabled=true;btn.textContent='در حال دریافت…';}
    setPromoChannelStatus('در حال دریافت عنوان و توضیحات کانال از تلگرام…');
    try{
        if(!gym20AdminClient)throw new Error('اتصال ورود مدیر آماده نیست؛ یک‌بار از پنل خارج و دوباره وارد شوید.');
        // تابع امن سرور باید access token واقعی نشست مدیر را دریافت کند؛ Publishable key جایگزین نشست کاربر نیست.
        let {data:sessionData,error:sessionError}=await gym20AdminClient.auth.getSession();
        if(sessionError)throw sessionError;
        let accessToken=sessionData?.session?.access_token||'';
        if(!accessToken){
            const refreshed=await gym20AdminClient.auth.refreshSession();
            if(refreshed.error)throw new Error('نشست مدیر در دسترس نیست؛ از پنل خارج و دوباره وارد شوید.');
            accessToken=refreshed.data?.session?.access_token||'';
        }
        if(!accessToken)throw new Error('نشست معتبر مدیر پیدا نشد؛ دوباره وارد شوید.');
        const response=await fetch(GYM20_SUPABASE_URL+'/functions/v1/telegram-channel-info',{
            method:'POST',
            headers:{'apikey':GYM20_SUPABASE_ANON_KEY,'Authorization':'Bearer '+accessToken,'Content-Type':'application/json'},
            body:JSON.stringify({channel:link})
        });
        const result=await response.json().catch(()=>({}));
        if(!response.ok||result.error){
            if(response.status===401)throw new Error('نشست مدیر منقضی شده است؛ یک‌بار از پنل خارج و دوباره وارد شوید.');
            throw new Error(result.error||'دریافت اطلاعات کانال ناموفق بود.');
        }
        // telegram-channel-info پاسخ استاندارد را داخل result.chat برمی‌گرداند.
        // سازگاری با پاسخ قدیمیِ سطح‌بالا نیز حفظ می‌شود.
        const channelData=result.chat&&typeof result.chat==='object'?result.chat:result;
        const fetchedTitle=String(channelData.title||result.title||'').trim();
        const fetchedDescription=String(channelData.description||channelData.bio||result.description||result.bio||'').trim();
        const previousTitle=(document.getElementById('editPromoChannelTitle')?.value||'').trim();
        const previousDescription=(document.getElementById('editPromoChannelDescription')?.value||'').trim();
        // اگر تلگرام موقتاً بیو را خالی برگرداند، متن قبلی را پاک نکن.
        if(fetchedTitle)safeSetValue('editPromoChannelTitle',fetchedTitle);
        if(fetchedDescription)safeSetValue('editPromoChannelDescription',fetchedDescription);
        promoFetchedForLink=username;
        const displayTitle=fetchedTitle||previousTitle;
        const displayDescription=fetchedDescription||previousDescription;
        renderPromoChannelPreview(displayTitle,displayDescription,!!(displayTitle||displayDescription));
        if(fetchedDescription)setPromoChannelStatus('عنوان و بیوی کانال با موفقیت دریافت شد.','success');
        else if(previousDescription)setPromoChannelStatus('تلگرام این بار بیو را برنگرداند؛ متن ذخیره‌شده قبلی حفظ شد.','success');
        else setPromoChannelStatus('عنوان کانال دریافت شد، اما تلگرام توضیحات (بیو) را در پاسخ نفرستاد؛ دسترسی ربات به کانال را بررسی کنید.','error');
    }catch(error){
        setPromoChannelStatus(error.message||'ارتباط با سرویس تلگرام برقرار نشد.','error');
    }finally{
        promoFetchInFlight=false;
        if(btn){btn.disabled=false;btn.textContent='دریافت اطلاعات کانال';}
    }
}
const promoFetchBtn=document.getElementById('fetchPromoChannelBtn');
if(promoFetchBtn)promoFetchBtn.addEventListener('click',fetchPromoChannelInfo);
const promoLinkInput=document.getElementById('editPromoLink');
if(promoLinkInput)promoLinkInput.addEventListener('input',()=>{
    const username=cleanTelegramUsername(promoLinkInput.value);
    if(username!==promoFetchedForLink){
        safeSetValue('editPromoChannelTitle','');safeSetValue('editPromoChannelDescription','');
        renderPromoChannelPreview('','',false);
        setPromoChannelStatus('آیدی کانال تغییر کرد؛ برای دریافت اطلاعات جدید، دکمه بالا را بزنید.');
    }
});


const meoxPromoModal=document.getElementById('meoxPromoModal');
const closeMeoxPromo=document.getElementById('closeMeoxPromo');
if(closeMeoxPromo)closeMeoxPromo.onclick=()=>{meoxPromoModal.style.display='none';};
const copyMeoxBtn=document.getElementById('copyMeoxCodeBtn');
if(copyMeoxBtn)copyMeoxBtn.onclick=()=>{
    const code=document.getElementById('meoxDiscountCode').innerText;
    safeCopyToClipboard(code, ()=>{
        copyMeoxBtn.innerText='کپی شد! ✓';
        setTimeout(()=>copyMeoxBtn.innerText='📋 کپی کد',2000);
    });
};

function triggerPromoPopupIfEnabled(){
    const pO=appData.promoPopup;
    if(pO&&pO.enabled!==false){
        setTimeout(()=>{if(meoxPromoModal)meoxPromoModal.style.display='flex';},1500);
    }
}

const GYM20_SUPABASE_URL = "https://ubrafxjpnqtjnjdaskba.supabase.co", GYM20_SUPABASE_ANON_KEY = "sb_publishable_hqqbaInJ5kXtySlybUdwjA_i0QHxpV3";
function resumeGym20AdminSession(){
  // هنگام بازدید عادی هیچ CDN خارجی برای بررسی نشست مدیر بارگذاری نمی‌کنیم.
  // نشست ذخیره‌شده با کلیک مدیر و در همان لحظهٔ نیاز بررسی می‌شود.
  if(!window.supabase||typeof window.supabase.createClient!=='function')return;
  setTimeout(async()=>{
    try{const auth=await ensureGym20AdminAuth();await auth.verifyOwner();}
    catch(err){console.warn('Admin session check failed:',err);}
  },700);
}
const registrationForm = document.getElementById('publicRegistrationForm'), registrationStatus = document.getElementById('regStatus'), registrationSubmit = document.getElementById('regSubmitBtn'), paymentConfirmedEl = document.getElementById('regPaymentConfirmed');
function setRegistrationStatus(m,t=''){registrationStatus.textContent=m;registrationStatus.className='registration-status'+(t?' '+t:'');if(t==='success'){registrationStatus.setAttribute('aria-label','ثبت‌نام با موفقیت انجام شد');registrationStatus.scrollIntoView({behavior:'smooth',block:'center'});}}
function updateRegistrationSubmitState(){registrationSubmit.disabled=!(acceptRulesEl.checked&&paymentConfirmedEl.checked&&currentRegionId);}
paymentConfirmedEl.addEventListener('change',updateRegistrationSubmitState);
function closeGym20StudentCardLookup(){
    const modal=document.getElementById('gym20StudentCardLookup');
    if(modal)modal.remove();
}
function openGym20StudentCardLookup(){
    closeGym20StudentCardLookup();
    const modal=document.createElement('div');
    modal.id='gym20StudentCardLookup';
    modal.setAttribute('role','presentation');
    const styles=[
      '#gym20StudentCardLookup{position:fixed;inset:0;z-index:100000;background:rgba(5,8,13,.78);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;animation:g20LookupFade .18s ease}',
      '#gym20StudentCardLookup *{box-sizing:border-box}',
      '#gym20StudentCardLookup .g20-lookup-panel{width:min(410px,100%);max-height:min(82vh,620px);overflow:auto;background:linear-gradient(145deg,#171d27,#0e131b 75%);border:1px solid rgba(218,190,133,.28);border-radius:18px;padding:17px;box-shadow:0 24px 70px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,255,255,.045);color:#eef2f7}',
      '#gym20StudentCardLookup .g20-lookup-head{display:flex;align-items:center;gap:11px;margin-bottom:8px}',
      '#gym20StudentCardLookup .g20-lookup-mark{width:37px;height:37px;flex:0 0 37px;display:grid;place-items:center;border-radius:12px;background:linear-gradient(145deg,rgba(218,190,133,.17),rgba(218,190,133,.05));border:1px solid rgba(218,190,133,.28);color:#e4c98f}',
      '#gym20StudentCardLookup .g20-lookup-mark svg{width:19px;height:19px}',
      '#gym20StudentCardLookup .g20-lookup-title{font:800 14px Vazirmatn, sans-serif;color:#f2d89f;margin:0}',
      '#gym20StudentCardLookup .g20-lookup-subtitle{font:400 10px/1.9 Vazirmatn,sans-serif;color:#9da8b7;margin:2px 0 15px}',
      '#gym20StudentCardLookup .g20-lookup-label{display:block;font:700 10px Vazirmatn,sans-serif;color:#cbd5e1;margin:0 0 6px}',
      '#gym20StudentCardLookup .g20-lookup-input{display:block;width:100%;height:46px;padding:0 13px;border-radius:11px;border:1px solid rgba(255,255,255,.13);background:rgba(4,8,14,.62);color:#f8fafc;font:600 16px Montserrat,Vazirmatn,sans-serif;letter-spacing:.5px;outline:none;transition:border-color .18s,box-shadow .18s}',
      '#gym20StudentCardLookup .g20-lookup-input:focus{border-color:rgba(218,190,133,.72);box-shadow:0 0 0 3px rgba(218,190,133,.10)}',
      '#gym20StudentCardLookup .g20-lookup-actions{display:flex;gap:8px;margin-top:13px}',
      '#gym20StudentCardLookup .g20-lookup-btn{min-height:39px;border-radius:10px;padding:0 14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.055);color:#dce3ed;font:700 10px Vazirmatn,sans-serif;cursor:pointer;transition:transform .16s,opacity .16s}',
      '#gym20StudentCardLookup .g20-lookup-btn:active{transform:scale(.98)}',
      '#gym20StudentCardLookup .g20-lookup-btn.primary{flex:1;background:linear-gradient(135deg,#e7cb91,#b98e4c);border-color:#e7cb91;color:#17130d}',
      '#gym20StudentCardLookup .g20-lookup-btn:disabled{opacity:.55;cursor:wait}',
      '#gym20StudentCardLookup .g20-lookup-error{margin-top:9px;color:#fda4af;font:500 10px/1.8 Vazirmatn,sans-serif;min-height:0}',
      '#gym20StudentCardLookup .g20-result-list{display:grid;gap:7px;margin-top:10px}',
      '#gym20StudentCardLookup .g20-result-card{padding:10px;border:1px solid rgba(218,190,133,.19);border-radius:11px;background:linear-gradient(135deg,rgba(255,255,255,.045),rgba(255,255,255,.015))}',
      '#gym20StudentCardLookup .g20-result-name{font:800 12px Vazirmatn,sans-serif;color:#f0d59a}',
      '#gym20StudentCardLookup .g20-result-caption{font:400 9px Vazirmatn,sans-serif;color:#9ca8b8;margin-top:2px}',
      '#gym20StudentCardLookup .g20-result-actions .copy.copied{background:rgba(74,222,128,.13);border-color:rgba(74,222,128,.38);color:#86efac}',
      '#gym20StudentCardLookup .g20-result-url{margin-top:9px;padding:8px 9px;border-radius:8px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.07);font:500 10px Montserrat,Arial,sans-serif;color:#dbe4ef;overflow-wrap:anywhere;text-align:left}',
      '#gym20StudentCardLookup .g20-result-actions{display:flex;gap:7px;margin-top:9px}',
      '#gym20StudentCardLookup .g20-result-actions .g20-lookup-btn{flex:1;display:flex;align-items:center;justify-content:center;text-decoration:none}',
      '#gym20StudentCardLookup .g20-result-actions .open{background:rgba(218,190,133,.12);border-color:rgba(218,190,133,.32);color:#f0d59a}',
      '#gym20StudentCardLookup .g20-result-status{font:500 9px Vazirmatn,sans-serif;color:#86efac;margin-top:7px;min-height:14px}',
      '#gym20StudentCardLookup .g20-alert-view{text-align:center;padding:8px 2px 2px}',
      '#gym20StudentCardLookup .g20-alert-icon{width:42px;height:42px;margin:0 auto 10px;border-radius:14px;display:grid;place-items:center;background:rgba(248,113,113,.10);border:1px solid rgba(248,113,113,.24);color:#fda4af}',
      '#gym20StudentCardLookup .g20-alert-icon svg{width:21px;height:21px}',
      '#gym20StudentCardLookup .g20-alert-title{font:800 13px Vazirmatn,sans-serif;color:#f4d9a2;margin:0 0 6px}',
      '#gym20StudentCardLookup .g20-alert-text{font:400 10px/2 Vazirmatn,sans-serif;color:#aab4c2;margin:0 0 14px}',
      '@keyframes g20LookupFade{from{opacity:0}to{opacity:1}}',
      '@media(max-width:420px){#gym20StudentCardLookup{padding:12px}#gym20StudentCardLookup .g20-lookup-panel{padding:14px;border-radius:15px}}',
      '@media(prefers-reduced-motion:reduce){#gym20StudentCardLookup{animation:none}}'
    ].join('');
    modal.innerHTML='<style>'+styles+'</style><div class="g20-lookup-panel" role="dialog" aria-modal="true" aria-labelledby="g20LookupTitle"></div>';
    document.body.appendChild(modal);
    const panel=modal.querySelector('.g20-lookup-panel');
    const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const icon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 4.5h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6"/><path d="M9 8h6M9 11.5h6M9 15h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const close=()=>modal.remove();
    const renderForm=(initialValue)=>{
      panel.innerHTML='<div class="g20-lookup-head"><span class="g20-lookup-mark">'+icon+'</span><div><h3 class="g20-lookup-title" id="g20LookupTitle">دریافت کارت جلسات</h3><div class="g20-result-caption">GYM20 · STUDENT ACCESS</div></div></div><p class="g20-lookup-subtitle">شماره موبایلی را وارد کنید که هنگام ثبت‌نام برای هنرجو ثبت شده است.</p><form id="g20LookupForm" novalidate><label class="g20-lookup-label" for="g20LookupPhone">شماره موبایل</label><input class="g20-lookup-input" id="g20LookupPhone" type="tel" inputmode="tel" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="۰۹۱۲۱۲۳۴۵۶۷" dir="ltr"><div class="g20-lookup-error" id="g20LookupError" aria-live="polite"></div><div class="g20-lookup-actions"><button class="g20-lookup-btn primary" id="g20LookupSubmit" type="submit">دریافت کارت</button><button class="g20-lookup-btn" id="g20LookupClose" type="button">بستن</button></div></form>';
      const input=panel.querySelector('#g20LookupPhone');
      input.value=initialValue||'';
      panel.querySelector('#g20LookupClose').addEventListener('click',close);
      panel.querySelector('#g20LookupForm').addEventListener('submit',async event=>{
        event.preventDefault();
        const phone=toEnglishDigits(input.value).replace(/[^0-9]/g,'');
        const errorEl=panel.querySelector('#g20LookupError');
        const submit=panel.querySelector('#g20LookupSubmit');
        if(phone.length<10||phone.length>15){errorEl.textContent='شماره موبایل معتبر وارد کنید.';input.focus();return;}
        submit.disabled=true;submit.textContent='در حال دریافت…';errorEl.textContent='';
        try{
          const response=await fetch(GYM20_SUPABASE_URL+'/rest/v1/rpc/get_student_public_schedule_by_phone',{
            method:'POST',cache:'no-store',
            headers:{'apikey':GYM20_SUPABASE_ANON_KEY,'Authorization':'Bearer '+GYM20_SUPABASE_ANON_KEY,'Content-Type':'application/json','Content-Profile':'gym20','Accept-Profile':'gym20','Cache-Control':'no-cache, no-store, max-age=0','Pragma':'no-cache'},
            body:JSON.stringify({p_phone:phone})
          });
          if(!response.ok)throw new Error('HTTP '+response.status);
          const data=await response.json();
          if(data===null){renderAlert('کارت هنرجو پیدا نشد','برای این شماره، هنرجویی ثبت نشده است. شماره ثبت‌شده را بررسی و دوباره تلاش کنید.',phone);return;}
          if(!data||!Array.isArray(data.students))throw new Error('Invalid response');
          if(!data.students.length){renderAlert('کارت هنرجو پیدا نشد','برای این شماره، هنرجویی ثبت نشده است. شماره ثبت‌شده را بررسی و دوباره تلاش کنید.',phone);return;}
          renderResults(data.students);
        }catch(error){
          console.error('GYM20 student card lookup failed:',error);
          renderAlert('دریافت برنامه با خطا مواجه شد','دریافت برنامه با خطا مواجه شد. لطفاً دوباره تلاش کنید.',phone);
        }
      });
      input.focus({preventScroll:true});
    };
    const renderAlert=(title,message,phone)=>{
      panel.innerHTML='<div class="g20-alert-view"><div class="g20-alert-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 8v5m0 3.5h.01M10.2 3.9 2.8 17a2 2 0 0 0 1.75 3h14.9a2 2 0 0 0 1.75-3l-7.4-13.1a2 2 0 0 0-3.5 0Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h3 class="g20-alert-title">'+esc(title)+'</h3><p class="g20-alert-text">'+esc(message)+'</p><div class="g20-lookup-actions"><button class="g20-lookup-btn primary" id="g20LookupRetry" type="button">تلاش دوباره</button><button class="g20-lookup-btn" id="g20LookupClose" type="button">بستن</button></div></div>';
      panel.querySelector('#g20LookupRetry').addEventListener('click',()=>renderForm(phone));
      panel.querySelector('#g20LookupClose').addEventListener('click',close);
    };
    const renderResults=(students)=>{
      const cards=students.map(student=>{
        const code=String(student.public_code||'').toLowerCase();
        const valid=/^[0-9a-f]{12}$/.test(code);
        const url=valid?'https://gym20.ir/s/'+encodeURIComponent(code):'';
        return '<article class="g20-result-card"><div class="g20-result-name">'+esc(student.full_name||'هنرجو')+'</div>'+
          (valid?'<div class="g20-result-url" dir="ltr">'+esc(url)+'</div><div class="g20-result-actions"><a class="g20-lookup-btn open" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">مشاهده کارت جلسات</a><button class="g20-lookup-btn copy" type="button" data-copy-student-url="'+esc(url)+'">کپی لینک</button></div>':'<div class="g20-result-caption" style="color:#fbbf8a;margin-top:7px">هنوز لینک اختصاصی این هنرجو در پنل مدیریت ساخته نشده است.</div>')+
          '</article>';
      }).join('');
      panel.innerHTML='<div class="g20-lookup-head"><span class="g20-lookup-mark">'+icon+'</span><div><h3 class="g20-lookup-title" id="g20LookupTitle">کارت اختصاصی هنرجو</h3><div class="g20-result-caption">لینک مستقیم مشابه لینک پنل مدیریت</div></div></div><div class="g20-result-list">'+cards+'</div><div class="g20-lookup-actions"><button class="g20-lookup-btn" id="g20LookupAgain" type="button">جست‌وجوی شماره دیگر</button><button class="g20-lookup-btn primary" id="g20LookupDone" type="button">بستن</button></div>';
      panel.querySelectorAll('[data-copy-student-url]').forEach(button=>{
        button.addEventListener('click',()=>{
          const originalText='کپی لینک';
          const started=safeCopyToClipboard(button.dataset.copyStudentUrl,()=>{
            button.textContent='کپی شد ✓';
            button.classList.add('copied');
            setTimeout(()=>{button.textContent=originalText;button.classList.remove('copied');},2000);
          });
          if(!started){
            button.textContent='کپی نشد';
            setTimeout(()=>{button.textContent=originalText;},2000);
          }
        });
      });
      panel.querySelector('#g20LookupAgain').addEventListener('click',()=>renderForm(''));
      panel.querySelector('#g20LookupDone').addEventListener('click',close);
    };
    modal.addEventListener('click',event=>{if(event.target===modal)close();});
    const onKeydown=event=>{if(event.key==='Escape'){close();document.removeEventListener('keydown',onKeydown);}};
    document.addEventListener('keydown',onKeydown);
    const originalRemove=modal.remove.bind(modal);
    modal.remove=()=>{document.removeEventListener('keydown',onKeydown);originalRemove();};
    renderForm('');
}
document.getElementById('viewMySessionsBtn')?.addEventListener('click',openGym20StudentCardLookup);

registrationForm.addEventListener('submit',async e=>{
    e.preventDefault();
    const submitAreaPolicy=getInPersonAreaClassPolicy();
    if(submitAreaPolicy&&!submitAreaPolicy.allowed.includes(currentClassType)){
        updateClassStatusAndStylesFlow();
        setRegistrationStatus(submitAreaPolicy.notice||'این نوع کلاس در محدوده انتخابی ارائه نمی‌شود.','error');
        classStatusNoticeBoxEl?.scrollIntoView({behavior:'smooth',block:'center'});
        return;
    }
    if(!currentRegionId){setRegistrationStatus('لطفاً منطقه را انتخاب کنید.','error');return;}
    if(!acceptRulesEl.checked){setRegistrationStatus('قوانین را بپذیرید.','error');return;}
    if(!paymentConfirmedEl.checked){setRegistrationStatus('تیک پرداخت را بزنید.','error');return;}
    
    const fn=document.getElementById('regFullName').value.trim();
    const ph=toEnglishDigits(document.getElementById('regPhone').value.trim());
    const rB=toEnglishDigits((document.getElementById('regBirthDateShamsi').value||'').trim());
    const notes=document.getElementById('regNotes').value.trim()||null;
    const styles=(appData.styles||[]).filter(s=>selectedStyles.includes(s.id)).map(s=>s.name.trim()).filter(Boolean);
    
    if(fn.length<2||!ph||!styles.length){setRegistrationStatus('نام، موبایل و حداقل یک سبک لازم است.','error');return;}
    
    let gB=null,sTag='';if(rB){const p=rB.split(/[\/\-\.]/);if(p.length===3)gB=jalaliToGregorian(p[0],p[1],p[2]);sTag=`[تولد شمسی: ${rB}]\n`;}
    const act=(appData.regions||[]).find(r=>r.id===currentRegionId),modeTag=`[نحوه برگزاری: کلاس ${currentClassMode==='online'?'آنلاین':'حضوری'}]\n`,rTag=act?`[گروه تعرفه: ${act.name}]\n`:'',areaInfo=window.gym20SelectedAreaInfo,areaTag=areaInfo?`[محدوده سکونت: ${areaInfo.city} - ${areaInfo.name} | ${areaInfo.hoods}]\n`:'',cNotes=(modeTag+areaTag+rTag+sTag+(notes||'')).trim()||null;
    
    registrationSubmit.disabled=true;registrationSubmit.textContent='در حال ارسال…';setRegistrationStatus('');
    try{
        const res=await fetch(GYM20_SUPABASE_URL+'/rest/v1/rpc/submit_public_registration',{
            method:'POST',
            headers:{
                'apikey':GYM20_SUPABASE_ANON_KEY,
                'Authorization':'Bearer '+GYM20_SUPABASE_ANON_KEY,
                'Content-Type':'application/json',
                'Content-Profile':'gym20',
                'Accept-Profile':'gym20'
            },
            body:JSON.stringify({p_full_name:fn,p_phone:ph,p_birth_date:gB,p_notes:cNotes,p_selected_styles:styles,p_age_group:currentAge,p_class_type:currentClassType,p_total_sessions:Number(currentSessions),p_payment_confirmed:true})
        });
        const resData=await res.json().catch(()=>null);
        if (!res.ok || !resData) {
            const serverMessage = typeof resData === 'string' ? resData : (resData?.message || resData?.hint || '');
            throw new Error(serverMessage || 'ثبت درخواست در پایگاه داده ناموفق بود.');
        }
        registrationForm.reset();acceptRulesEl.checked=false;paymentConfirmedEl.checked=false;paymentSectionEl.style.display='none';updatePolicyConfirmation();updateRegistrationSubmitState();setRegistrationStatus('ثبت‌نام شما با موفقیت در GYM20 ثبت شد 🎉\nدرخواست شما برای بررسی مربی ارسال شد.\nلطفاً فرم را دوباره ارسال نکنید؛ نتیجه پس از بررسی از طریق راه ارتباطی ثبت‌شده اطلاع‌رسانی می‌شود.','success');
        
        // ارسال گزارش ثبت‌نام به تلگرام (کانال، مدیر و همکاران)
        const cNMap = { normal: 'عمومی', semi: 'نیمه‌خصوصی', private: 'خصوصی', vip: 'VIP 👑', online: 'آنلاین 🌐' };
        const priceText = document.getElementById('finalPrice')?.innerText || '';
        const regInfo = {
            fullName: fn,
            phone: ph,
            birthDate: rB,
            regionName: window.gym20SelectedAreaInfo ? (window.gym20SelectedAreaInfo.city+' - '+window.gym20SelectedAreaInfo.name+' | '+(act?act.name:'')) : (act ? act.name : ''),
            styles: styles.join('، '),
            ageGroup: currentAge,
            classTypeName: cNMap[currentClassType] || currentClassType,
            sessions: currentSessions,
            price: priceText,
            notes: notes
        };
        dispatchTelegramNotification({ request_id: resData }).catch(err => { console.warn('Telegram notification error (registration already saved):', err); });
    }catch(err){
        const errorText=String(err?.message||'');
        setRegistrationStatus(errorText||'خطا در ارسال.','error');
        if(/شماره.{0,12}(تلفن|موبایل)|موبایل.{0,12}(معتبر|صحیح)|تلفن.{0,12}(معتبر|صحیح)/i.test(errorText)){
            const phoneField=document.getElementById('regPhone');
            if(phoneField){
                phoneField.classList.add('gym20-phone-invalid');
                phoneField.scrollIntoView({behavior:'smooth',block:'center'});
                phoneField.focus({preventScroll:true});
            }
        }
    }finally{registrationSubmit.textContent=(appData.buttons&&appData.buttons.submitReg)||'ارسال درخواست ثبت‌نام';updateRegistrationSubmitState();}
});

function isValidGym20SiteConfig(data){
  return !!data&&typeof data==='object'&&Array.isArray(data.regions)&&data.regions.length>0;
}
function normalizeGym20SiteConfig(data){
  appData=data&&typeof data==='object'?data:{};
  if(!Array.isArray(appData.regions))appData.regions=[];
  if(typeof window.gym20EnsureAreaPricing==='function')window.gym20EnsureAreaPricing();
  if(!Array.isArray(appData.styles))appData.styles=[];
  const addedStyles=[{id:'yoga',name:'یوگا 🧘🏻‍♀️'},{id:'dance',name:'دنس 💃'}];
  addedStyles.forEach(style=>{if(!appData.styles.some(existing=>existing&&existing.id===style.id))appData.styles.push(style);});
  if(!appData.rules)appData.rules={};
  Object.keys(appData.rules).forEach(key=>{appData.rules[key]=normalizeRuleText(appData.rules[key]);});
  if(!appData.rules.online)appData.rules.online="• برگزاری کلاس‌ها به‌صورت زنده (Live) با ارتباط تصویری دوطرفه.\n• نظارت مستقیم مربی بر اجرای صحیح تکنیک‌ها.";
  if(!appData.classTypesConfig)appData.classTypesConfig={normal:{enabled:true,statusText:"",allowedStyles:[]},semi:{enabled:true,statusText:"",allowedStyles:[]},private:{enabled:true,statusText:"",allowedStyles:[]},vip:{enabled:true,statusText:"",allowedStyles:[]},online:{enabled:true,statusText:"",allowedStyles:[]}};
  if(!appData.promoPopup)appData.promoPopup={enabled:true,title:"✨ گالری اکسسوری و استایل میوکس",text:"خاص‌ترین دستبندها، گردنبندهای استیل و اکسسوری‌های ورزشی با تخفیف ویژه همراهان آکادمی GYM20!",code:"MEOX20",link:"https://t.me/MEOWX_ACCS",img:"",btnText:"ورود به کانال و مشاهده محصولات 🛍️"};
  if(!appData.topChannelCards||typeof appData.topChannelCards!=='object')appData.topChannelCards={};
}
function renderGym20SiteConfig(showPromo){
  renderCustomRegionDropdown();
  applyDataToUI();
  updateClassStatusAndStylesFlow();
  if(showPromo)triggerPromoPopupIfEnabled();
}
async function gym20FetchWithTimeout(url,options,timeoutMs){
  const controller=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=controller?setTimeout(()=>controller.abort(),timeoutMs):null;
  const requestOptions=Object.assign({},options||{});
  if(controller)requestOptions.signal=controller.signal;
  try{return await fetch(url,requestOptions);}
  finally{if(timer)clearTimeout(timer);}
}
async function fetchLiveGym20SiteConfig(){
  // تنظیمات عمومی مستقیماً از جدول site_settings خوانده می‌شوند.
  // RPC قدیمی get_site_config در پروژه فعلی وجود ندارد و پاسخ 404 می‌دهد.
  try{
    const response=await gym20FetchWithTimeout(GYM20_SUPABASE_URL+'/rest/v1/site_settings?key=eq.public_site_config&select=value',{
      headers:{
        'apikey':GYM20_SUPABASE_ANON_KEY,
        'Authorization':'Bearer '+GYM20_SUPABASE_ANON_KEY,
        'Accept-Profile':'gym20'
      },
      cache:'no-store'
    },3000);
    if(!response.ok)return null;
    const rows=await response.json();
    const data=rows&&rows[0]&&rows[0].value;
    return isValidGym20SiteConfig(data)?data:null;
  }catch(e){
    return null;
  }
}
async function loadDataAndInit(){
  let initialRendered=false,promoTriggered=false;
  function acceptConfig(data){
    if(!isValidGym20SiteConfig(data))return false;
    try{localStorage.setItem('sports_reg_data',JSON.stringify(data));}catch(e){}
    if(initialRendered&&gym20UserInteracted&&Array.isArray(appData.regions)&&appData.regions.length>0)return true;
    normalizeGym20SiteConfig(data);
    const shouldShowPromo=!promoTriggered;
    renderGym20SiteConfig(shouldShowPromo);
    if(shouldShowPromo&&appData.promoPopup?.enabled!==false)promoTriggered=true;
    if(!initialRendered){
      initialRendered=true;
    }else if(gym20OwnerAuthorized&&document.getElementById('adminModal').style.display==='flex'){
      loadAdminForm();
    }
    return true;
  }

  // نمایش فوری نسخه ذخیره‌شده؛ منتظر پاسخ شبکه نمی‌مانیم.
  try{
    const cached=JSON.parse(localStorage.getItem('sports_reg_data')||'null');
    if(isValidGym20SiteConfig(cached))acceptConfig(cached);
  }catch(e){}

  // دریافت تنظیمات زنده از Supabase کاملاً در پس‌زمینه انجام می‌شود.
  // کندی یا قطعی دیتابیس نباید نمایش صفحه اصلی یا آماده‌شدن رابط را متوقف کند.
  fetchLiveGym20SiteConfig().then(data=>{if(data)acceptConfig(data);}).catch(()=>{});

  // فایل محلی نیز در پس‌زمینه دریافت می‌شود؛ محتوای اولیه HTML از قبل قابل نمایش است.
  // استفاده از کش عادی مرورگر، درخواست شبکه غیرضروری در هر بار بازدید را کاهش می‌دهد.
  gym20FetchWithTimeout('./data.json',{cache:'default'},5000).then(async response=>{
    if(!response.ok)throw new Error('data.json HTTP '+response.status);
    const data=await response.json();
    // data.json is only a last-resort bootstrap fallback. Never let it replace
    // a valid cached or live Supabase configuration (it may be older).
    if(!initialRendered)acceptConfig(data);
  }).catch(error=>console.warn('GYM20 local config load failed:',error));
}
loadDataAndInit().then(()=>{
  gym20AppDataLoaded=true;
  if(gym20OwnerAuthorized)openAuthorizedAdminPanel();
}).catch(err=>console.error('GYM20 initial configuration failed:',err));
resumeGym20AdminSession();


/* GYM20 top channel shortcuts — RAF pointer tracking and visible damped ball bounce. */
(function initTopChannelDragBounce(){
  const selectors=['#topMeowxChannelLink','#topMusicChannelLink'];
  const reduced=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paint=(el,x,y)=>el.style.setProperty('transform','translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)','important');
  const stopFrame=el=>{
    if(el._g20MotionFrame){cancelAnimationFrame(el._g20MotionFrame);el._g20MotionFrame=0;}
  };
  const settle=(el,dx,dy)=>{
    stopFrame(el);
    if(reduced()){
      el.style.setProperty('transition','transform 180ms ease-out','important');
      paint(el,0,0);
      el.classList.remove('g20-channel-dragging');
      el._g20MotionFrame=requestAnimationFrame(()=>{el._g20MotionFrame=0;el.style.removeProperty('transform');el.style.removeProperty('transition');});
      return;
    }
    const start=performance.now();
    const duration=1450;
    const amplitude=Math.max(10,Math.min(25,Math.hypot(dx,dy)*.12));
    const cycles=4.25;
    const frame=now=>{
      const t=Math.min(1,(now-start)/duration);
      const remain=1-t;
      const horizontal=dx*remain*remain*remain;
      const verticalDrift=dy*remain*remain;
      const decay=Math.pow(1-t,1.7);
      const bounce=amplitude*decay*Math.sin(t*Math.PI*2*cycles);
      paint(el,horizontal,verticalDrift+bounce);
      if(t<1){
        el._g20MotionFrame=requestAnimationFrame(frame);
      }else{
        el._g20MotionFrame=0;
        paint(el,0,0);
        el.style.removeProperty('transform');
        el.style.removeProperty('transition');
        el.classList.remove('g20-channel-dragging');
      }
    };
    el._g20MotionFrame=requestAnimationFrame(frame);
  };
  selectors.forEach(selector=>{
    const el=document.querySelector(selector);
    if(!el||el.dataset.g20DragBounceReady==='3')return;
    el.dataset.g20DragBounceReady='3';
    let drag=null, pending=null, clickBlockUntil=0;
    const flush=()=>{
      el._g20MoveFrame=0;
      if(!drag||!pending)return;
      drag.dx=pending.dx;drag.dy=pending.dy;drag.moved=pending.moved;
      paint(el,drag.dx,drag.dy);
      pending=null;
    };
    const onMove=event=>{
      if(!drag||event.pointerId!==drag.id)return;
      const samples=typeof event.getCoalescedEvents==='function'?event.getCoalescedEvents():[event];
      const point=samples[samples.length-1]||event;
      const dx=point.clientX-drag.startX,dy=point.clientY-drag.startY;
      if(!drag.moved&&Math.hypot(dx,dy)<2.5)return;
      if(event.cancelable)event.preventDefault();
      el.classList.add('g20-channel-dragging');
      pending={dx,dy,moved:true};
      if(!el._g20MoveFrame)el._g20MoveFrame=requestAnimationFrame(flush);
    };
    const finish=event=>{
      if(!drag||event.pointerId!==drag.id)return;
      if(pending){
        drag.dx=pending.dx;drag.dy=pending.dy;drag.moved=pending.moved;
        pending=null;
      }
      if(el._g20MoveFrame){cancelAnimationFrame(el._g20MoveFrame);el._g20MoveFrame=0;}
      const last=drag;drag=null;
      if(last.moved){
        if(event.cancelable)event.preventDefault();
        clickBlockUntil=performance.now()+800;
        settle(el,last.dx,last.dy);
      }else{
        el.classList.remove('g20-channel-dragging');
        el.style.removeProperty('transform');
        el.style.removeProperty('transition');
      }
      try{if(el.hasPointerCapture(event.pointerId))el.releasePointerCapture(event.pointerId);}catch(_){}
    };
    el.addEventListener('pointerdown',event=>{
      if(event.pointerType==='mouse'&&event.button!==0)return;
      stopFrame(el);
      if(el._g20MoveFrame){cancelAnimationFrame(el._g20MoveFrame);el._g20MoveFrame=0;}
      pending=null;
      drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,dx:0,dy:0,moved:false};
      el.style.setProperty('transition','none','important');
      try{el.setPointerCapture(event.pointerId);}catch(_){}
    },{passive:true});
    window.addEventListener('pointermove',onMove,{capture:true,passive:false});
    window.addEventListener('pointerup',finish,{capture:true,passive:false});
    window.addEventListener('pointercancel',finish,{capture:true,passive:false});
    el.addEventListener('click',event=>{
      if(performance.now()<clickBlockUntil){
        event.preventDefault();event.stopImmediatePropagation();
      }
    },true);
    el.addEventListener('dragstart',event=>event.preventDefault());
  });
})();
