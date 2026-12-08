/* GYM20 compact guided registration popover — additive, preserves form and selections */
(function(){
  'use strict';
  if(window.__gym20GuidedFlowInstalled) return;

  const style=document.createElement('style');
  style.id='gym20-guided-flow-style';
  style.textContent=`
    .gym20-flow-current{
      position:relative!important;border-radius:12px!important;
      outline:1px solid rgba(214,179,90,.68)!important;outline-offset:2px!important;
      box-shadow:0 0 0 3px rgba(214,179,90,.08),0 6px 18px rgba(0,0,0,.14)!important;
      transition:outline-color .22s ease,box-shadow .22s ease!important;
    }
    #regPhone.gym20-phone-invalid{border:1.5px solid #e05252!important;outline:2px solid rgba(224,82,82,.18)!important;outline-offset:1px!important;box-shadow:0 0 0 3px rgba(224,82,82,.12)!important;}
    .gym20-flow-pop{
      position:fixed;z-index:2147483000;display:flex;align-items:center;justify-content:center;
      min-width:66px;height:27px;padding:0 11px;box-sizing:border-box;
      border:1px solid rgba(218,190,126,.68);border-radius:9px;
      background:rgba(29,31,33,.96);color:#e8d19a;
      box-shadow:0 5px 18px rgba(0,0,0,.28),inset 0 1px rgba(255,255,255,.045);
      backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
      font:600 10px/1 Vazirmatn,sans-serif;white-space:nowrap;
      opacity:0;transform:translateY(4px) scale(.97);pointer-events:none;
      transition:opacity .18s ease,transform .18s ease;
    }
    .gym20-flow-pop.is-visible{opacity:1;transform:translateY(0) scale(1)}
    .gym20-flow-pop.gym20-flow-suppressed{display:none!important;}
    .gym20-flow-pop::after{
      content:'';position:absolute;left:50%;top:-6px;width:10px;height:10px;
      background:rgba(29,31,33,.96);border-right:1px solid rgba(218,190,126,.68);
      border-bottom:1px solid rgba(218,190,126,.68);transform:translateX(-50%) rotate(225deg);
    }
    @media(prefers-reduced-motion:reduce){.gym20-flow-pop{transition:none}.gym20-flow-current{transition:none!important}}
    body.region-sheet-open .gym20-flow-current{outline:0!important;outline-offset:0!important;box-shadow:none!important;}
  `;
  document.head.appendChild(style);

  let pop=null,activeTarget=null,styleAdvanceTimer=null,regionGuideRetryTimer=null,formGuideStage=0;
  function ensurePop(){
    if(pop&&pop.isConnected)return pop;
    pop=document.createElement('div');pop.className='gym20-flow-pop';pop.textContent='انتخاب کن';
    pop.setAttribute('role','note');pop.setAttribute('aria-label','انتخاب کن');
    document.body.appendChild(pop);return pop;
  }
  function clear(){
    document.querySelectorAll('.gym20-flow-current').forEach(el=>el.classList.remove('gym20-flow-current'));
    if(pop){
      pop.classList.remove('is-visible');
      ['display','visibility','opacity','transform','z-index'].forEach(k=>pop.style.removeProperty(k));
    }
    activeTarget=null;
  }
  function adminIsOpen(){
    const modal=document.getElementById('adminModal');
    if(!modal||modal.hidden||modal.getAttribute('aria-hidden')==='true')return false;
    const display=getComputedStyle(modal).display;
    return modal.style.display!=='none'&&display!=='none';
  }
  function syncAdminVisibility(){
    if(!adminIsOpen()){
      // Do not write the same style value repeatedly: the old body-wide observer
      // watched this mutation and could retrigger itself indefinitely.
      if(pop)pop.classList.remove('gym20-flow-suppressed');
      return;
    }
    document.querySelectorAll('.gym20-flow-current').forEach(el=>el.classList.remove('gym20-flow-current'));
    if(pop){
      pop.classList.remove('is-visible');
      ['display','visibility','opacity','transform','z-index'].forEach(k=>pop.style.removeProperty(k));
      pop.classList.add('gym20-flow-suppressed');
    }
    activeTarget=null;
  }
  let adminWasOpen=false;
  const adminObserver=new MutationObserver(()=>{
    const isOpen=adminIsOpen();
    syncAdminVisibility();
    // Opening the admin panel intentionally clears the public-form hint.
    // When the panel closes, resume the guide if the region-dependent form
    // is already visible; otherwise a previously cleared guide stays lost.
    if(adminWasOpen&&!isOpen){
      const content=document.getElementById('regionDependentContent');
      if(content&&visible(content)){
        requestAnimationFrame(()=>requestAnimationFrame(startRegionGuide));
      }
    }
    adminWasOpen=isOpen;
  });
  function watchAdminModal(){
    // Observe only the admin modal, never the whole body.
    const modal=document.getElementById('adminModal');
    adminWasOpen=adminIsOpen();
    if(modal)adminObserver.observe(modal,{attributes:true,attributeFilter:['class','style','aria-hidden']});
    syncAdminVisibility();
  }
  // Register only after adminWasOpen and adminObserver have been initialized.
  document.addEventListener('DOMContentLoaded',watchAdminModal,{once:true});
  if(document.readyState!=='loading')watchAdminModal();
  function visible(el){
    if(!el||el.hidden||el.getAttribute('aria-hidden')==='true')return false;
    const c=getComputedStyle(el);
    return c.display!=='none'&&c.visibility!=='hidden'&&el.getClientRects().length>0;
  }
  function place(){
    if(adminIsOpen()){syncAdminVisibility();return;}
    if(!activeTarget||!visible(activeTarget)||!pop)return;
    const r=activeTarget.getBoundingClientRect(),w=pop.offsetWidth||76,h=pop.offsetHeight||27;
    // Always keep the hint in its own space BELOW the focused control/heading.
    // This prevents it from covering labels, titles, or text inside the target.
    let left=r.right-w;
    let top=r.bottom+9;
    left=Math.max(8,Math.min(innerWidth-w-8,left));
    if(top+h>innerHeight-8)top=Math.max(8,r.top-h-9);
    pop.style.left=left+'px';pop.style.top=top+'px';
  }
  function targetFor(id){
    const selectors={
      classMode:'#classMode .pill-btn',
      ageGroup:'#pill_adult, #ageGroup',
      classType:'#classType .pill-btn',
      sessionsCount:'#sessionsCount .pill-btn',
      stylesList:'#stylesList .style-item',
      tuition:'#finalPrice',
      publicRegistrationCard:'#regFullName',
      regFullName:'#regFullName',
      regPhone:'#regPhone',
      regBirthDateShamsi:'#regBirthDateShamsi',
      rulesSection:'#sportsRulesCard',
      acceptRules:'#rulesConfirmBtn',
      rulesConfirmBtn:'#rulesConfirmBtn',
      paymentSection:'#regPaymentConfirmed',
      regSubmitBtn:'#regSubmitBtn'
    };
    const selector=selectors[id]||('#'+id);
    // Several legacy form fragments share IDs. Always target the rendered copy,
    // not the first (possibly hidden) duplicate returned by querySelector.
    const matches=Array.from(document.querySelectorAll(selector));
    // Prefer the actual adult button; if a mobile/browser layout reports that
    // button as non-rendered, fall back to its visible group container.
    return matches.find(visible)||null;
  }
  function focusStep(id,scroll=true,message='انتخاب کن'){
    if(adminIsOpen()){syncAdminVisibility();return false;}
    const anchor=targetFor(id);
    if(!anchor)return false;
    clear();activeTarget=anchor;anchor.classList.add('gym20-flow-current');
    ensurePop();
    pop.classList.remove('gym20-flow-suppressed');
    pop.textContent=message;
    // Force the active hint above legacy page styles. clear()/admin suppression
    // always remove these inline values, so the hint cannot leak into admin or drawer UI.
    pop.style.setProperty('display','flex');
    pop.style.setProperty('visibility','visible');
    pop.style.setProperty('opacity','1');
    pop.style.setProperty('transform','none');
    pop.style.setProperty('z-index','2147483647');
    place();
    requestAnimationFrame(()=>{if(activeTarget!==anchor||adminIsOpen())return;place();pop.classList.add('is-visible');});
    if(scroll)requestAnimationFrame(()=>anchor.scrollIntoView({behavior:'smooth',block:'center',inline:'nearest'}));
    // Highlighting the styles step must not start the timer: preselected styles are not user confirmation.
    return true;
  }
  const stepIds=['classMode','ageGroup','classType','sessionsCount','stylesList','publicRegistrationCard'];
  function focusFrom(index){
    for(let i=index;i<stepIds.length;i++)if(focusStep(stepIds[i],true))return true;
    return false;
  }
  // The region content can become measurable after its visibility/layout update.
  // Retry briefly instead of silently abandoning the guide after one timing-sensitive attempt.
  function startRegionGuide(){
    // The region click handler and the visibility observer can both request
    // the first step. Do not restart a guide that is already visible.
    if(activeTarget&&visible(activeTarget)&&pop&&pop.classList.contains('is-visible')&&!adminIsOpen())return;
    if(regionGuideRetryTimer){clearInterval(regionGuideRetryTimer);regionGuideRetryTimer=null;}
    clear();
    let attempts=0,started=false;
    const stop=()=>{
      if(regionGuideRetryTimer){clearInterval(regionGuideRetryTimer);regionGuideRetryTimer=null;}
    };
    const attempt=()=>{
      if(adminIsOpen()){
        syncAdminVisibility();
      }else{
        const content=document.getElementById('regionDependentContent');
        // Never focus a target while its parent registration section is hidden.
        if(visible(content)&&focusFrom(0)){
          started=true;
          stop();
          return;
        }
      }
      attempts++;
      if(attempts>=80)stop();
    };
    attempt();
    // Important: only create the retry timer if the immediate attempt failed.
    // Previously attempts stayed at zero after success, so an interval was
    // still created and repeatedly cleared/repositioned the popover every 250ms.
    if(!started&&attempts<80)regionGuideRetryTimer=setInterval(attempt,250);
  }
  // Also react to the actual public form becoming visible. This is independent
  // of the region-wheel click event and covers delayed region/layout rendering.
  function watchRegionContent(){
    const content=document.getElementById('regionDependentContent');
    if(!content)return;
    const regionObserver=new MutationObserver(()=>{
      if(visible(content)&&!adminIsOpen()&&!activeTarget)startRegionGuide();
    });
    regionObserver.observe(content,{attributes:true,attributeFilter:['style','class','hidden','aria-hidden']});
    if(visible(content)&&!adminIsOpen()&&!activeTarget)startRegionGuide();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchRegionContent,{once:true});
  else watchRegionContent();
  window.gym20GuidedFlowStart=startRegionGuide;
  window.gym20GuidedFlowClear=clear;
  window.addEventListener('gym20:region-selected',startRegionGuide);
  // Capture the user's actual region-item tap before the region picker handler
  // stops propagation. Re-run after the selection handler updates the form.
  document.addEventListener('click',function(e){
    const target=e.target instanceof Element?e.target:e.target?.parentElement;
    if(!target||!target.closest('.region-wheel-item'))return;
    const run=()=>{
      if(typeof window.gym20GuidedFlowStart==='function')window.gym20GuidedFlowStart();
    };
    setTimeout(run,100);
    setTimeout(run,450);
  },true);
  // Start one 6-second grace period on the first selected style.
  // Further selections do not restart it; selecting every available style advances immediately.
  window.gym20GuidedFlowStyleSelected=function(){
    const items=Array.from(document.querySelectorAll('#stylesList .style-item'));
    const selected=items.filter(item=>item.classList.contains('selected')).length;
    if(!selected){
      if(styleAdvanceTimer)clearTimeout(styleAdvanceTimer);
      styleAdvanceTimer=null;
      return;
    }
    const advance=()=>{
      if(styleAdvanceTimer)clearTimeout(styleAdvanceTimer);
      styleAdvanceTimer=null;
      formGuideStage=0;
      focusStep('regFullName',true,'بنویس');
    };
    if(items.length&&selected===items.length){
      advance();
      return;
    }
    if(styleAdvanceTimer)return;
    styleAdvanceTimer=setTimeout(advance,6000);
  };

  document.addEventListener('click',function(e){
    const target=e.target instanceof Element?e.target:e.target?.parentElement;
    if(!target)return;
    const pill=target.closest('.pill-btn');
    if(pill){
      const group=pill.closest('#classMode,#ageGroup,#classType,#sessionsCount');
      if(!group)return;
      const next={classMode:1,ageGroup:2,classType:3,sessionsCount:4}[group.id];
      if(next!==undefined)setTimeout(()=>focusFrom(next),100);
      return;
    }
    if(target.closest('#txt_rulesSection')){
      if(!document.getElementById('acceptRules')?.checked)focusStep('rulesConfirmBtn',true,'موارد را تیک بزن');
    }
    if(target.closest('#rulesConfirmBtn')){
      setTimeout(()=>{if(document.getElementById('acceptRules')?.checked)focusStep('paymentSection',true);},100);
    }
    if(target.closest('#regPaymentConfirmed')){
      setTimeout(()=>{if(document.getElementById('regPaymentConfirmed')?.checked)focusStep('regSubmitBtn',true);},100);
    }
  });
  const registrationForm=document.getElementById('publicRegistrationForm');
  if(registrationForm){
    // Advance only when the student actually starts typing in each field.
    registrationForm.addEventListener('input',function(e){
      const field=e.target;
      if(!(field instanceof HTMLInputElement))return;
      if(field.id==='regPhone')field.classList.remove('gym20-phone-invalid');
      if(field.id==='regFullName'&&field.value.trim()&&formGuideStage<1){
        formGuideStage=1;focusStep('regPhone',true,'بنویس');
      }else if(field.id==='regPhone'&&field.value.trim()&&formGuideStage<2){
        formGuideStage=2;focusStep('regBirthDateShamsi',true,'بنویس');
      }
    });
    // The birthday field is advanced only by its completed calendar selection.
    // Year/month dropdown clicks must never move the guide to the rules section.
    registrationForm.addEventListener('change',function(e){
      const field=e.target;
      if(!(field instanceof HTMLInputElement)||field.id!=='regBirthDateShamsi')return;
      const match=field.value.trim().match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
      if(!match)return;
      const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);
      if(year<1200||year>9999||month<1||month>12||day<1||day>31)return;
      if(formGuideStage<3){formGuideStage=3;focusStep('rulesConfirmBtn',true,'موارد را تیک بزن');}
    });
  }
  document.addEventListener('change',function(e){
    if((e.target.id==='acceptRules'||e.target.id==='regPaymentConfirmed'||e.target.classList?.contains('policy-check'))&&!e.target.checked)clear();
  });
  addEventListener('scroll',place,{passive:true});
  addEventListener('resize',place);
  window.__gym20GuidedFlowInstalled = true;
  console.info('[GYM20] Compact guided popover ready');
})();