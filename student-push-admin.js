(() => {
  const KEY='student_push_config';
  let mounted=false, config={enabled:true,reminder_1_hours:6,reminder_2_hours:2};
  const $=id=>document.getElementById(id);
  const client=()=>typeof gym20AdminClient!=='undefined'&&gym20AdminClient?gym20AdminClient.schema('gym20'):null;
  const note=(message,error=false)=>{const el=$('stPushAdminStatus');if(el){el.textContent=message||'';el.style.color=error?'#fb7185':'#34d399';}};
  function paintAlwaysOn(){const el=$('stPushAlwaysOn');if(!el)return;el.textContent='اعلان همیشه فعال';el.classList.add('is-active');}
  async function loadConfig(){
    const db=client();if(!db||!(typeof gym20OwnerAuthorized!=='undefined'&&gym20OwnerAuthorized))return;
    try{
      const {data,error}=await db.from('site_settings').select('value').eq('key',KEY).maybeSingle();if(error)throw error;
      config={...config,...(data?.value||{}),enabled:true};
      paintAlwaysOn();
      note('');
    }catch(e){note(e.message||'دریافت تنظیمات اعلان ناموفق بود.',true);}
  }
  function mount(){
    const tab=$('studentTermsTab'),card=$('stPushCard'),controls=$('stPushStatusControls');if(!tab||!card||!controls||mounted)return;mounted=true;
    controls.innerHTML='<span id="stPushAlwaysOn" class="st-push-always-on">اعلان همیشه فعال</span>'+
      '<span id="stPushActiveCount" class="st-push-active-count" aria-live="polite"></span>'+
      '<span id="stPushAdminStatus" class="st-muted" role="status" aria-live="polite"></span>';
    const style=document.createElement('style');style.id='stPushCompactCss';style.textContent=
      '#stPushCard .st-push-toolbar{display:flex;align-items:center;justify-content:flex-start;gap:6px;flex-wrap:wrap;margin:2px 0 8px;padding:6px 7px;border:1px solid rgba(226,232,240,.18);border-radius:9px;background:rgba(226,232,240,.025)}'+
      '#stPushCard #stPushStatusControls{display:flex;align-items:center;justify-content:flex-start;gap:6px;flex:1 1 auto;min-width:0;flex-wrap:wrap;margin:0;padding:0;border:0}'+
      '#stPushCard .st-push-toggle,#stPushCard #stPushTestAdmin{box-sizing:border-box!important;height:24px!important;min-height:24px!important;max-height:24px!important;padding:0 7px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;white-space:nowrap!important;font-size:8px!important;line-height:1!important;margin:0!important;border-radius:6px!important;flex:0 0 auto!important;vertical-align:middle!important}'+
      '#stPushCard .st-push-always-on{display:inline-flex;align-items:center;height:24px;padding:0 7px;border:1px solid #16a34a;border-radius:6px;color:#4ade80;font-size:8px;font-weight:800;white-space:nowrap}'+
      '#stPushCard .st-push-active-count{display:inline-flex;align-items:center;height:auto;min-height:0;padding:0;border:0;background:transparent;font-size:9px;font-weight:900;line-height:1.4;color:#f87171;white-space:nowrap;flex:0 0 auto}'+
      '#stPushCard .st-push-active-count.is-active{color:#4ade80!important;-webkit-text-fill-color:#4ade80!important}'+
      '#stPushCard .st-push-active-count.is-inactive{color:#f87171!important}'+
      '#stPushCard #stPushAdminStatus{font-size:9px;line-height:1.4;margin:0;flex:0 1 auto}'+
      '#stPushCard #stPushTestAdmin{flex:0 0 auto}'+
      '#stPushCard .st-push-heading{margin:5px 0 10px;font-size:12px}'+
      '@media(max-width:420px){#stPushCard .st-push-toolbar{gap:5px;padding:5px 6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}#stPushCard .st-push-toolbar::-webkit-scrollbar{display:none}#stPushCard #stPushStatusControls{flex:1 0 auto;flex-wrap:nowrap;gap:5px}#stPushCard #stPushActiveCount{max-width:125px}#stPushCard #stPushAdminStatus{max-width:105px}#stPushCard #stPushTestAdmin{font-size:8px!important;padding:0 6px!important}}'
    document.head.appendChild(style);
    const watch=new MutationObserver(()=>{if(tab.classList.contains('active')&&typeof gym20OwnerAuthorized!=='undefined'&&gym20OwnerAuthorized)loadConfig();});
    watch.observe(tab,{attributes:true,attributeFilter:['class']});
    if(tab.classList.contains('active')&&typeof gym20OwnerAuthorized!=='undefined'&&gym20OwnerAuthorized)loadConfig();
  }
  const observer=new MutationObserver(()=>{if(!mounted)mount();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mount();observer.observe(document.body,{childList:true,subtree:true});});
  else{mount();observer.observe(document.body,{childList:true,subtree:true});}
})();