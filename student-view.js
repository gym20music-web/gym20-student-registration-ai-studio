(() => {
  const SUPABASE_URL='https://ubrafxjpnqtjnjdaskba.supabase.co';
  const SUPABASE_KEY='sb_publishable_hqqbaInJ5kXtySlybUdwjA_i0QHxpV3';
  const $=id=>document.getElementById(id);
  let activeTrainingReport=null;
  let activeReportTerm=null;
  let refreshTrainingReportData=null;
  // Prevent an older exercise/goal response from overwriting a newer checkbox state.
  let studentExerciseLoadSequence=0;
  let activePlancheGroups=[];
  let activeTermReportItems=[];
  let activeCourseReportItems=[];
  let activeCourseTrainingReport=null;
  let activeCoursePlancheGroups=[];
  let trainingReportMode='term';
  function canonicalExerciseMovement(rawMovement){
    const clean=String(rawMovement??'').normalize('NFKC').trim();
    // "First" and "End" are workout-order labels, not part of the movement name.
    const tokens=clean.split(/\s+/).filter(token=>!/^first$/i.test(token)&&!/^end$/i.test(token));
    const normalized=tokens.join(' ').trim()||clean;
    const key=normalized.toLocaleLowerCase().replace(/[\s\p{P}\p{S}_-]/gu,'');
    const aliases={
      pullup:'Pull-Up',pullups:'Pull-Up',pushup:'Push-Up',pushups:'Push-Up',
      elbowlever:'Elbow Lever Full',elbowleverfull:'Elbow Lever Full',
      elbowleverstraddle:'Elbow Lever Straddle',straddleelbowlever:'Elbow Lever Straddle',
      handstandpresswithjump:'Handstand Jump Press',handstandjumppress:'Handstand Jump Press',
      parallelbarhandstand:'Handstand on Parallettes',handstandonparallettes:'Handstand on Parallettes',
      windmill:'Windmill',windmills:'Windmill',abs:'ABS',
      bridge:'Back Bridge',backbridge:'Back Bridge',backbridgepushup:'Back Bridge Push-Up',
      handstandspushup:'Handstand Push-Up',
      supermanextensions:'Superman / Prone Back Extension'
    };
    return aliases[key]||normalized;
  }
  function parseExerciseTitle(rawTitle){
    const normalizeDigits=value=>String(value??'').replace(/[۰-۹٠-٩]/g,ch=>{const fa='۰۱۲۳۴۵۶۷۸۹',ar='٠١٢٣٤٥٦٧٨٩';return String(fa.indexOf(ch)>=0?fa.indexOf(ch):ar.indexOf(ch));});
    const raw=String(rawTitle??'');
    const isV2=/^\s*\[G20V2\]\s*/i.test(raw);
    let text=normalizeDigits(raw.replace(/^\s*\[G20V2\]\s*/i,'')).replace(/[–—]/g,' ').replace(/\s+/g,' ').trim();
    let reps='',seconds='';
    const setReps=value=>{const amount=Number(value);if(!reps&&Number.isFinite(amount)&&amount>0&&amount<=10000)reps=String(Math.round(amount));};
    const setSeconds=value=>{const amount=Number(value);if(!seconds&&Number.isFinite(amount)&&amount>0&&amount<=86400)seconds=String(Math.round(amount));};
    const take=(pattern,assign)=>{text=text.replace(pattern,(_,value)=>{assign(value);return ' ';});};
    take(/هر\s*تکرار\s*(\d+(?:\.\d+)?)\s*(?:ثانیه‌ای|ثانیه)/g,setSeconds);
    take(/\b(?:reps?|repetitions?)\s*[:：=-]?\s*(\d+(?:\.\d+)?)/gi,setReps);
    take(/(\d+(?:\.\d+)?)\s*(?:reps?|repetitions?)(?![a-z])/gi,setReps);
    take(/(?:تکرار|بار)\s*[:：=-]?\s*(\d+(?:\.\d+)?)/g,setReps);
    take(/(\d+(?:\.\d+)?)\s*(?:تکرار|بار)/g,setReps);
    take(/\b(?:hold\s*)?(?:secs?|seconds?)\s*[:：=-]?\s*(\d+(?:\.\d+)?)/gi,setSeconds);
    take(/(\d+(?:\.\d+)?)\s*(?:hold\s*)?(?:secs?|seconds?)(?![a-z])/gi,setSeconds);
    take(/(?:ثانیه‌ای|ثانیه)\s*[:：=-]?\s*(\d+(?:\.\d+)?)/g,setSeconds);
    take(/(\d+(?:\.\d+)?)\s*(?:ثانیه‌ای|ثانیه)/g,setSeconds);
    take(/\b(?:mins?|minutes?)\s*[:：=-]?\s*(\d+(?:\.\d+)?)/gi,value=>setSeconds(Number(value)*60));
    take(/(\d+(?:\.\d+)?)\s*(?:mins?|minutes?)(?![a-z])/gi,value=>setSeconds(Number(value)*60));
    take(/دقیقه\s*[:：=-]?\s*(\d+(?:\.\d+)?)/g,value=>setSeconds(Number(value)*60));
    take(/(\d+(?:\.\d+)?)\s*دقیقه/g,value=>setSeconds(Number(value)*60));
    text=text.replace(/\b(?:each|every|per|hold|reps?|repetitions?|secs?|seconds?|mins?|minutes?)\b|هر|به\s*مدت|تکرار|بار|ثانیه‌ای|ثانیه|دقیقه/g,' ');
    if(!reps&&!seconds){
      const leading=text.match(/^(\d{1,4})\s+(.+)$/);
      const trailing=text.match(/^(.+?)\s+(\d{1,4})$/);
      if(leading&&Number(leading[1])<=1000){setReps(leading[1]);text=leading[2].trim();}
      else if(trailing&&Number(trailing[2])<=1000){setReps(trailing[2]);text=trailing[1].trim();}
    }
    // Reps and Sec are stored in their labeled order for both legacy and G20V2 rows.
    const movement=canonicalExerciseMovement(text.replace(/[|,:;()[\]{}]+/g,' ').replace(/\s+/g,' ').replace(/^[\s\-–—]+|[\s\-–—]+$/g,'').trim()||'تمرین');
    return {movement,reps,seconds};
  }
  // Report-only volume rules: keep the coach's prescribed title visible,
  // but calculate Handstand and Plank as timed work.
  function reportExerciseVolume(parsed){
    const movementKey=String(parsed?.movement||'').normalize('NFKC').toLocaleLowerCase().replace(/[\\s\\p{P}\\p{S}_-]/gu,'');
    let reps=Number(parsed?.reps)||0,seconds=Number(parsed?.seconds)||0;
    if(movementKey==='handstand'){
      seconds=seconds>0?seconds*(reps>0?reps:1):reps;
      reps=0;
    }else if(movementKey==='plank'||movementKey==='forearmplank'){
      seconds=seconds>0?seconds*(reps>0?reps:1):reps;
      reps=0;
    }else{
      seconds=seconds*(reps>0?reps:1);
    }
    return {reps,seconds};
  }
  function createStudentClient(){
    const baseHeaders={apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json'};
    const rpc=async(schema,name,args)=>{
      try{
        const headers={...baseHeaders,'Accept-Profile':schema,'Content-Profile':schema};
        const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+encodeURIComponent(name),{method:'POST',headers,body:JSON.stringify(args||{}),cache:'no-store'});
        const payload=await response.json().catch(()=>null);
        if(!response.ok)return {data:null,error:{message:payload?.message||payload?.error||('HTTP '+response.status),code:payload?.code,details:payload?.details,hint:payload?.hint,status:response.status}};
        return {data:payload,error:null};
      }catch(error){return {data:null,error};}
    };
    return {
      rpc:(name,args)=>rpc('gym20',name,args),
      schema:schema=>({rpc:(name,args)=>rpc(schema,name,args)}),
      functions:{
        invoke:async(name,options={})=>{
          try{
            const response=await fetch(SUPABASE_URL+'/functions/v1/'+encodeURIComponent(name),{method:'POST',headers:baseHeaders,body:JSON.stringify(options.body||{}),cache:'no-store'});
            const data=await response.json().catch(()=>null);
            if(!response.ok)return {data,error:new Error(data?.error||data?.message||('HTTP '+response.status))};
            return {data,error:null};
          }catch(error){return {data:null,error};}
        }
      }
    };
  }
  const trainingReportStyle=document.createElement('style');
  trainingReportStyle.id='g20TrainingReportStyle';
  trainingReportStyle.textContent=`
    .g20-term-indicator[data-training-report-trigger]{cursor:pointer;outline:none;transition:transform .18s,filter .18s}
    .g20-term-indicator[data-training-report-trigger]:active{transform:scale(.985)}
    .g20-term-indicator[data-training-report-trigger]:focus-visible{outline:2px solid rgba(185,243,107,.8);outline-offset:3px}
    .g20-training-report-overlay{position:fixed;inset:0;z-index:100500;display:grid;place-items:center;padding:12px;background:rgba(3,8,6,.84);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
    .g20-training-report-card{box-sizing:border-box;width:min(100%,390px);max-height:min(88dvh,680px);overflow:auto;padding:16px;border:1px solid rgba(185,243,107,.16);border-radius:24px;background:radial-gradient(ellipse at 82% 0%,rgba(185,243,107,.11),transparent 38%),linear-gradient(155deg,#19221d 0%,#101612 68%,#0d130f 100%);box-shadow:0 28px 90px rgba(0,0,0,.7),inset 0 1px rgba(255,255,255,.06);color:#f4f7f3;overscroll-behavior:contain}
    .g20-report-kicker{color:#93a197;font:800 8px Montserrat,sans-serif;letter-spacing:1.2px;text-align:center}
    .g20-report-title-row{display:flex;align-items:center;justify-content:space-between;margin:9px 0 13px}
    .g20-report-mode-switch{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 11px;padding:4px;border:1px solid rgba(255,255,255,.075);border-radius:13px;background:rgba(0,0,0,.2)}
    .g20-report-mode-switch button{min-width:0;min-height:34px;padding:6px 5px;border:1px solid transparent;border-radius:9px;background:transparent;color:#aab8ad;font:700 9px Vazirmatn,sans-serif;cursor:pointer}
    .g20-report-mode-switch button.active{border-color:rgba(57,214,197,.25);background:linear-gradient(120deg,rgba(57,214,197,.14),rgba(185,243,107,.07));color:#dffff8;box-shadow:inset 0 1px rgba(255,255,255,.05)}
    .g20-report-period{margin:-4px 2px 9px;color:#92a399;font:600 8px Vazirmatn,sans-serif;text-align:center}
    .g20-report-volume{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
    .g20-report-volume>div{min-width:0;padding:9px 10px;border:1px solid rgba(57,214,197,.12);border-radius:12px;background:rgba(57,214,197,.035)}
    .g20-report-volume small{display:block;color:#9eada2;font:600 8px Vazirmatn,sans-serif}
    .g20-report-volume strong{display:block;margin-top:4px;color:#e6fff8;font:900 16px Montserrat,Vazirmatn,sans-serif}
    .g20-report-volume i{font:600 8px Vazirmatn,sans-serif;color:#9eada2}
    .g20-report-title-row h2{margin:0;color:#f4f7f3;font:800 15px Vazirmatn,sans-serif}
    .g20-report-title-row h2{display:flex;align-items:center;gap:8px}
    .g20-report-trophy{display:inline-flex;align-items:center;justify-content:center;width:29px;height:29px;flex:0 0 29px;border:1px solid rgba(225,190,103,.28);border-radius:9px;background:linear-gradient(145deg,rgba(225,190,103,.16),rgba(225,190,103,.045));box-shadow:inset 0 1px rgba(255,255,255,.08),0 3px 10px rgba(0,0,0,.2)}
    .g20-report-trophy svg{display:block;width:20px;height:20px;fill:#e8c46b;filter:drop-shadow(0 1px 4px rgba(232,196,107,.35))}
    .g20-report-close{width:31px;height:31px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.045);color:#e5eee7;font-size:21px}
    .g20-report-overall{display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px 12px;padding:15px;border:1px solid rgba(185,243,107,.15);border-radius:17px;background:linear-gradient(120deg,rgba(185,243,107,.085),rgba(255,255,255,.018))}
    .g20-report-overall strong{grid-column:2;grid-row:1/3;color:#c6ff72;font:900 31px Montserrat,Vazirmatn,sans-serif;letter-spacing:-1px}
    .g20-report-overall span{grid-column:1;grid-row:1;color:#e9f1e9;font:800 11px Vazirmatn,sans-serif}
    .g20-report-overall small{grid-column:1;grid-row:2;color:#aab8ad;font:600 9px Vazirmatn,sans-serif}
    .g20-report-track{grid-column:1/-1;height:7px;overflow:hidden;border-radius:99px;background:#344137;margin-top:8px}
    .g20-report-track span{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#83bb43,#c6ff72);box-shadow:0 0 13px rgba(185,243,107,.27)}
    .g20-report-orbits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:9px;padding:8px 5px;border:1px solid rgba(255,255,255,.055);border-radius:15px;background:linear-gradient(120deg,rgba(255,255,255,.025),rgba(255,255,255,.008))}
    .g20-report-orbit{display:flex;min-width:0;flex-direction:column;align-items:center;gap:4px;text-align:center}
    .g20-report-orbit>strong{color:#e6eee8;font:800 9px Vazirmatn,sans-serif;white-space:nowrap}
    .g20-report-ring{display:block;width:76px;height:76px;max-width:100%;overflow:visible}
    .g20-report-orbit small{color:#aebdc4;font:650 7px Vazirmatn,sans-serif;line-height:1.8}
    @media(max-width:360px){.g20-report-orbits{gap:5px;padding:7px 3px}.g20-report-ring{width:70px;height:70px}.g20-report-orbit>strong{font-size:8px}}
    .g20-report-section-title{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:14px 0 7px;color:#dce8dd;font:800 10px Vazirmatn,sans-serif}
    .g20-report-section-title small{color:#91a096;font:600 8px Vazirmatn,sans-serif}
    .g20-report-planche{margin:6px 0;padding:10px 11px;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(255,255,255,.025)}
    .g20-report-metric-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:7px}
    .g20-report-metric-head strong{color:#e7eee8;font:700 10px Vazirmatn,sans-serif}
    .g20-report-metric-head b{color:#c6ff72;font:900 10px Montserrat,Vazirmatn,sans-serif}
    .g20-report-track.planche{height:5px;margin:0;background:#344137}
    .g20-report-track.planche span{background:linear-gradient(90deg,#8fc94d,#c6ff72)}
    .g20-report-planche small{display:block;margin-top:6px;color:#9eada2;font:600 8px Vazirmatn,sans-serif}
    .g20-report-movements{display:grid;gap:6px}.g20-report-movement{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border:1px solid rgba(57,214,197,.12);border-radius:12px;background:rgba(255,255,255,.025)}.g20-report-movement>span{min-width:0;color:#e7eee8;font:700 10px Vazirmatn,sans-serif;overflow-wrap:anywhere}.g20-report-movement>div{text-align:left;flex:0 0 auto}.g20-report-movement strong{display:block;color:#dffff8;font:900 13px Montserrat,Vazirmatn,sans-serif;direction:ltr}.g20-report-movement strong i{font:600 8px Vazirmatn,sans-serif;color:#aab8ad}.g20-report-movement small{display:block;margin-top:2px;color:#91a096;font:600 8px Montserrat,Vazirmatn,sans-serif;direction:ltr;text-align:left}
    .g20-report-progress-row small .g20-report-minutes{display:inline-block;margin-left:4px;color:#91a096;font:600 7px Montserrat,Vazirmatn,sans-serif;letter-spacing:.1px} 
    .g20-report-duration{display:flex;align-items:baseline;gap:6px;margin-top:6px;direction:ltr}.g20-report-duration strong{font:800 11px Montserrat,Vazirmatn,sans-serif;color:#dffff8}.g20-report-duration small{margin:0;color:#91a096;font:600 7px Montserrat,Vazirmatn,sans-serif}.g20-report-total-minutes{display:block;margin-top:2px;color:#91a096;font:600 8px Montserrat,Vazirmatn,sans-serif;direction:ltr}
    .g20-report-progress-list{display:grid;gap:6px}
    .g20-report-progress-row{padding:9px 10px;border:1px solid rgba(57,214,197,.13);border-radius:11px;background:linear-gradient(120deg,rgba(57,214,197,.045),rgba(255,255,255,.018))}
    .g20-report-progress-row .g20-report-metric-head{margin-bottom:6px}
    .g20-report-progress-row .g20-report-metric-head strong{font:700 10px Montserrat,Vazirmatn,sans-serif;direction:ltr;text-align:left;overflow-wrap:anywhere}
    .g20-report-progress-row .g20-report-metric-head b{color:#55e4cf;font:900 10px Montserrat,Vazirmatn,sans-serif}
    .g20-report-track.movement-progress{height:6px;margin:0;background:#263b3b}
    .g20-report-track.movement-progress span{background:linear-gradient(90deg,#168f91,#43e0c4);box-shadow:0 0 10px rgba(57,214,197,.2)}
    .g20-report-progress-row small{display:block;margin-top:6px;color:#9eada2;font:600 8px Vazirmatn,sans-serif}
    .g20-report-details-toggle{width:100%;height:36px;margin-top:11px;border:1px solid rgba(57,214,197,.3);border-radius:10px;background:linear-gradient(110deg,rgba(57,214,197,.14),rgba(57,214,197,.045));color:#cffff6;font:800 10px Vazirmatn,sans-serif}
    .g20-report-details-panel{max-height:none;height:auto;margin-top:8px;padding:8px;border:1px solid rgba(255,255,255,.09);border-radius:12px;background:rgba(0,0,0,.2);overflow:visible;overscroll-behavior:auto}
    .g20-report-details-panel[hidden]{display:none!important}
    .g20-report-goal{margin:6px 0;padding:10px 11px;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(255,255,255,.025)}
    .g20-report-goal .g20-report-metric-head{margin-bottom:8px}
    .g20-report-goal .g20-report-metric-head strong{font-size:10px}
    .g20-report-goal .g20-report-metric-head b{color:#39d6c5;font-size:10px}
    .g20-report-track.goal{height:6px;margin:0;background:#283b3a}
    .g20-report-track.goal span{background:linear-gradient(90deg,#1c9f9c,#50e2cb);box-shadow:0 0 12px rgba(57,214,197,.22)}
    .g20-report-goal small{display:block;margin-top:6px;color:#9eada2;font:600 8px Vazirmatn,sans-serif}
    .g20-report-next{margin-top:11px;padding:12px;border:1px solid rgba(185,243,107,.14);border-radius:14px;background:linear-gradient(110deg,rgba(185,243,107,.075),rgba(185,243,107,.025))}
    .g20-report-next b{display:block;color:#c6ff72;font:800 10px Vazirmatn,sans-serif}
    .g20-report-next span{display:block;margin-top:4px;color:#e5eee7;font:700 11px Vazirmatn,sans-serif;line-height:1.9}
    .g20-report-empty{padding:10px;color:#aab8ad;font:600 10px Vazirmatn,sans-serif;text-align:center}
    .g20-report-done{width:100%;height:37px;margin-top:12px;border:1px solid rgba(185,243,107,.25);border-radius:11px;background:linear-gradient(110deg,#c6ff72,#8fc94d);color:#14200e;font:800 10px Vazirmatn,sans-serif}
    @media(prefers-reduced-motion:reduce){.g20-term-indicator[data-training-report-trigger]{transition:none}}

     /* Consistent Persian RTL alignment throughout the performance report */
     .g20-training-report-card{direction:rtl;text-align:right}
     .g20-report-kicker,.g20-report-period,.g20-report-empty{text-align:right}
     .g20-report-volume small,.g20-report-volume strong,.g20-report-total-minutes{text-align:right}
     .g20-report-overall span,.g20-report-overall small{text-align:right}
     .g20-report-orbit{align-items:flex-end;text-align:right}
     .g20-report-orbit .g20-report-ring{align-self:center}
     .g20-report-section-title{text-align:right}
     .g20-report-movement>span{text-align:right}
     .g20-report-movement>div{text-align:right}
     .g20-report-movement small{text-align:right}
     .g20-report-progress-row .g20-report-metric-head strong{direction:ltr;text-align:right}
     .g20-report-progress-row small{text-align:right}
     .g20-report-duration{justify-content:flex-end}
     .g20-report-next{text-align:right}
     .g20-report-details-toggle{text-align:right;padding-inline:12px}
  `;

  document.head.appendChild(trainingReportStyle);
  const exerciseScrollStyle=document.createElement('style');
  exerciseScrollStyle.textContent=`
    #exercisePanel #exerciseList{
      display:grid!important;gap:7px!important;
      max-height:none!important;min-height:0!important;height:auto!important;
      overflow:visible!important;overflow-x:visible!important;overflow-y:visible!important;
      overscroll-behavior:initial!important;
      padding:2px 4px 2px 1px!important;
    }
    #individualExerciseProgress{margin:0 0 10px;padding:11px 12px;border:1px solid rgba(0,210,255,.24);border-radius:13px;background:linear-gradient(145deg,rgba(13,28,43,.96),rgba(8,13,24,.98));box-shadow:inset 0 1px 0 rgba(255,255,255,.075),0 5px 14px rgba(0,0,0,.28),0 0 16px rgba(0,190,255,.055)}
    #individualExerciseProgress[hidden]{display:none!important}
    #individualExerciseProgress .g20-individual-progress-head,#individualExerciseProgress .g20-individual-progress-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}
    #individualExerciseProgress .g20-individual-progress-head{margin-bottom:9px;color:#b9cbd8;font:700 9px Vazirmatn,sans-serif;letter-spacing:.1px}
    #individualExerciseProgress .g20-individual-progress-head strong{color:#55eaff;font:900 14px Montserrat,Vazirmatn,sans-serif;direction:ltr;font-variant-numeric:tabular-nums;text-shadow:0 0 9px rgba(35,220,255,.48)}
    #individualExerciseProgress .g20-individual-progress-track{height:12px;overflow:hidden;border:1px solid rgba(69,205,255,.28);border-radius:99px;background:linear-gradient(180deg,#050a12,#111d2b);box-shadow:inset 0 3px 5px rgba(0,0,0,.82),inset 0 1px 1px rgba(0,0,0,.9),0 1px 0 rgba(255,255,255,.07)}
    #individualExerciseProgress .g20-individual-progress-fill{position:relative;display:block;width:0;height:100%;border-radius:99px;background:linear-gradient(180deg,#9bffff 0%,#36e6ff 22%,#08aef2 62%,#1764db 100%);box-shadow:inset 0 1px 1px rgba(255,255,255,.72),inset 0 -2px 2px rgba(0,35,130,.48),0 0 7px rgba(0,213,255,.82),0 0 16px rgba(0,145,255,.48);transition:width .55s cubic-bezier(.2,.8,.25,1)}
    #individualExerciseProgress .g20-individual-progress-fill:after{content:"";position:absolute;inset:1px 2px auto;height:42%;border-radius:99px;background:linear-gradient(180deg,rgba(255,255,255,.62),rgba(255,255,255,0));pointer-events:none}
    #individualExerciseProgress .g20-individual-progress-foot{margin-top:8px;color:#8ea8ba;font:600 8px Vazirmatn,sans-serif}
    #individualExerciseProgress .g20-individual-progress-foot [data-progress-remaining]{color:#52dfff;text-shadow:0 0 7px rgba(0,195,255,.28)}
    @media(prefers-reduced-motion:reduce){#individualExerciseProgress .g20-individual-progress-fill{transition:none}}
  `;
  document.head.appendChild(exerciseScrollStyle);

  let pendingClassNotice="";
  try{
    const url=new URL(location.href);
    // Prefer the query payload (survives Android PWA/fallback navigation),
    // then accept the hash used by previously installed service workers.
    pendingClassNotice=String(url.searchParams.get("gym20_notice")||"").trim();
    if(!pendingClassNotice){
      const hash=String(url.hash||"");
      const marker="gym20-notice=";
      const index=hash.indexOf(marker);
      if(index>=0)pendingClassNotice=decodeURIComponent(hash.slice(index+marker.length).split("&")[0]).slice(0,1200);
    }
    if(pendingClassNotice){
      url.searchParams.delete("gym20_notice");
      if(url.hash.startsWith("#gym20-notice="))url.hash="";
      history.replaceState(null,"",url.pathname+url.search+url.hash);
      pendingClassNotice=pendingClassNotice.slice(0,1200);
    }
  }catch(error){console.warn("GYM20 notification message recovery failed:",error);}
  function showClassNotice(message){
    const text=String(message||"").trim();
    if(!text)return;
    document.getElementById("gym20ClassNotice")?.remove();
    const style=document.createElement("style");
    style.id="gym20ClassNoticeStyle";
    style.textContent=`
      #gym20ClassNotice{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:18px;background:radial-gradient(ellipse at 50% 42%,rgba(27,39,52,.42),rgba(2,5,9,.88));backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);animation:g20NoticeFade .22s ease-out}
      #gym20ClassNotice .notice-card{position:relative;isolation:isolate;box-sizing:border-box;width:min(100%,420px);max-height:min(78dvh,620px);overflow:auto;padding:23px 20px 18px;border:1px solid rgba(218,184,103,.32);border-radius:20px;background:linear-gradient(145deg,rgba(35,44,55,.98),rgba(13,18,25,.99) 72%);box-shadow:0 28px 85px rgba(0,0,0,.62),inset 0 1px rgba(255,255,255,.07);animation:g20NoticeRise .32s cubic-bezier(.2,.8,.2,1)}
      #gym20ClassNotice .notice-card:before{content:"";position:absolute;z-index:-1;inset:0 18% auto;height:1px;background:linear-gradient(90deg,transparent,rgba(232,196,107,.9),transparent)}
      #gym20ClassNotice .notice-kicker{display:flex;align-items:center;justify-content:center;gap:8px;color:#e6c477;font:800 9px Montserrat,sans-serif;letter-spacing:1.8px;text-align:center}
      #gym20ClassNotice .notice-kicker:before,#gym20ClassNotice .notice-kicker:after{content:"";width:23px;height:1px;background:linear-gradient(90deg,transparent,#b99755)}
      #gym20ClassNotice .notice-kicker:after{transform:rotate(180deg)}
      #gym20ClassNotice .notice-title{margin:13px 0 15px;color:#f4f1e8;font:800 16px Vazirmatn,sans-serif;text-align:center}
      #gym20ClassNotice .notice-body{box-sizing:border-box;white-space:pre-wrap;overflow-wrap:anywhere;padding:17px 14px;border:1px solid rgba(218,184,103,.2);border-radius:13px;background:linear-gradient(135deg,rgba(218,184,103,.085),rgba(255,255,255,.025));color:#fff;font:800 15px/2 Vazirmatn,sans-serif;text-align:center;text-shadow:0 1px 16px rgba(218,184,103,.12)}
      #gym20ClassNotice .notice-close{width:100%;min-height:38px;margin-top:17px;border:1px solid rgba(232,196,107,.55);border-radius:10px;background:linear-gradient(110deg,#e2c477,#b9944e);box-shadow:0 7px 20px rgba(190,151,73,.14);color:#17140e;font:800 11px Vazirmatn,sans-serif;transition:transform .18s ease,filter .18s ease}
      #gym20ClassNotice .notice-close:active{transform:scale(.985);filter:brightness(.95)}
      @keyframes g20NoticeFade{from{opacity:0}to{opacity:1}}
      @keyframes g20NoticeRise{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
      @media(prefers-reduced-motion:reduce){#gym20ClassNotice,#gym20ClassNotice .notice-card{animation:none}}
    `;
    if(!document.getElementById("gym20ClassNoticeStyle"))document.head.appendChild(style);
    const overlay=document.createElement("div");
    overlay.id="gym20ClassNotice";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","متن اعلان کلاس");
    const card=document.createElement("section");card.className="notice-card";
    const kicker=document.createElement("div");kicker.className="notice-kicker";kicker.textContent="GYM20";
    const heading=document.createElement("div");heading.className="notice-title";heading.textContent="یادآوری کلاس";
    const body=document.createElement("div");body.className="notice-body";body.textContent=text;
    const close=document.createElement("button");close.type="button";close.className="notice-close";close.textContent="تأیید و متوجه شدم";
    const dismiss=()=>{overlay.remove();document.removeEventListener("keydown",onKey);};
    const onKey=e=>{if(e.key==="Escape")dismiss();};
    close.addEventListener("click",dismiss);
    overlay.addEventListener("click",e=>{if(e.target===overlay)dismiss();});
    card.append(kicker,heading,body,close);overlay.appendChild(card);document.body.appendChild(overlay);
    document.addEventListener("keydown",onKey);close.focus({preventScroll:true});
  }
  // Show the notification message as soon as the student page script starts.
  // Do not wait for the schedule API: slow mobile connections must not hide the message.
  if(pendingClassNotice){
    const notice=pendingClassNotice;
    pendingClassNotice="";
    requestAnimationFrame(()=>showClassNotice(notice));
  }
  // Keep every session label and value aligned to the same RTL edge.
  const studentFieldRightStyle=document.createElement('style');
  studentFieldRightStyle.textContent=`
    #schedule .session-compact-row .session-inline .session-fact{
      display:flex!important;flex-direction:column!important;
      align-items:flex-start!important;justify-content:flex-start!important;
      text-align:right!important;
    }
    #schedule .session-compact-row .session-inline .session-fact>i,
    #schedule .session-compact-row .session-inline .session-fact>b{
      display:block!important;width:100%!important;text-align:right!important;
    }
    #schedule .session-compact-row .session-inline .session-status-fact .status{
      display:inline-flex!important;align-items:center!important;justify-content:flex-start!important;
      margin-inline:0!important;
    }
    #schedule .session-card.session-compact-row{display:block!important;padding:9px 10px!important;border-radius:11px!important}
    #schedule .session-card-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;margin-bottom:8px!important;padding-bottom:7px!important;border-bottom:1px solid #ffffff16!important}
    #schedule .session-card-head>strong{display:flex!important;align-items:center!important;gap:5px!important;font:800 11px Vazirmatn,sans-serif!important;color:#f1d58d!important}
    #schedule .session-card-head .session-number{font:800 12px Montserrat,Arial,sans-serif!important;color:#f1d58d!important}
    #schedule .session-card-head>.status{font:700 8px Vazirmatn,sans-serif!important;padding:3px 8px!important;border-radius:20px!important}
    #schedule .session-list.view-list{grid-template-columns:minmax(0,1fr)!important;gap:8px!important}#schedule .session-details-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;direction:rtl!important}
    #schedule .session-details-grid .session-fact{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;gap:3px!important;min-width:0!important;padding:6px 8px!important;border:1px solid #ffffff12!important;border-radius:7px!important;background:#ffffff06!important;text-align:right!important}
    #schedule .session-details-grid .session-fact i{font:500 8px Vazirmatn,sans-serif!important;color:#91a0b2!important;font-style:normal!important}
    #schedule .session-details-grid .session-fact b{display:block!important;width:100%!important;font:750 10px Vazirmatn,sans-serif!important;color:#edf1f7!important;text-align:right!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
    #schedule .session-details-grid .session-time{direction:ltr!important;text-align:right!important;font-family:Montserrat,Arial,sans-serif!important;font-variant-numeric:tabular-nums!important}
    @media(max-width:360px){#schedule .session-card.session-compact-row{padding:8px!important}#schedule .session-details-grid{gap:5px!important}#schedule .session-details-grid .session-fact{padding:5px 6px!important}}`;
  document.head.appendChild(studentFieldRightStyle);
  const faDate=v=>{if(!v)return '—';const p=String(v).slice(0,10).split('-').map(Number);if(p.length!==3||!p.every(Number.isFinite))return '—';if(p[0]<1700)return p.map((x,i)=>String(x).padStart(i===0?4:2,'0')).join('/');const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(v)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));return parts.year+'/'+parts.month+'/'+parts.day;};
  const faDateTime=v=>{if(!v)return '—';const d=new Date(v),fmt=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}),p=Object.fromEntries(fmt.formatToParts(d).filter(x=>x.type!=='literal').map(x=>[x.type,x.value])),weekday=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',weekday:'long'}).format(d);return weekday+' · '+p.year+'/'+p.month+'/'+p.day;};
  const faTime=v=>v?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(v)):'—';
  const latinDigits=v=>String(v).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const num=v=>Number(v||0).toLocaleString('en-US');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const att={
    pending:['در انتظار ثبت','pending'],present:['حاضر','present'],absent:['غایب','absent'],
    excused:['غیبت موجه','pending'],makeup:['جلسه جبرانی','present'],cancelled:['لغوشده','absent']
  };


  const decodePushKey=value=>{const pad="=".repeat((4-value.length%4)%4),raw=atob((value+pad).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(raw,c=>c.charCodeAt(0));};
  function enhanceTermPicker(select){
    if(!select||select.dataset.customized==='1')return;
    select.dataset.customized='1';
    const wrap=document.createElement('div');wrap.className='term-select-wrap';
    select.parentNode.insertBefore(wrap,select);wrap.appendChild(select);select.classList.add('term-select-native');
    const tabs=document.createElement('div');tabs.className='term-select-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','انتخاب ترم');
    wrap.appendChild(tabs);
    const sync=()=>{
      tabs.querySelectorAll('.term-tab').forEach(button=>{
        const active=button.dataset.value===String(select.value);
        button.setAttribute('role','tab');button.setAttribute('aria-selected',String(active));button.setAttribute('aria-pressed',String(active));
        button.classList.toggle('is-active',active);
      });
    };
    const render=()=>{
      const options=Array.from(select.options);
      const signature=options.map(option=>option.value+'\u0000'+option.textContent).join('\u0001');
      if(tabs.dataset.termSignature===signature){sync();return;}
      tabs.dataset.termSignature=signature;
      tabs.innerHTML='';
      options.forEach(option=>{
        const button=document.createElement('button');
        button.type='button';button.className='term-tab';button.dataset.value=option.value;
        button.textContent=option.textContent;button.title=option.textContent;button.setAttribute('role','tab');button.setAttribute('aria-selected',String(option.value===select.value));button.setAttribute('aria-pressed',String(option.value===select.value));
        button.addEventListener('click',()=>{
          if(select.value===option.value)return;
          select.value=option.value;
          select.dispatchEvent(new Event('change',{bubbles:true}));
          sync();
          button.scrollIntoView({behavior:'smooth',block:'nearest',inline:'nearest'});
        });
        tabs.appendChild(button);
      });
      sync();
    };
    select.addEventListener('change',sync);
    select._gym20RenderWheel=render;
    render();
  }
  function installTermIndicatorStyles(){
    if(document.getElementById('g20TermIndicatorStyles'))return;
    const style=document.createElement('style');style.id='g20TermIndicatorStyles';
    style.textContent='      .g20-term-indicators{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;width:100%;margin:9px 0 2px;direction:rtl}      .g20-term-indicator{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:0;padding:4px 3px 3px;border:1px solid rgba(150,170,190,.13);border-radius:11px;background:linear-gradient(145deg,rgba(30,39,49,.92),rgba(17,23,31,.96));box-shadow:inset 0 1px 0 rgba(255,255,255,.035),0 5px 13px rgba(0,0,0,.13)}      .g20-term-indicator-title{font:800 9px Vazirmatn,sans-serif;line-height:1.25;margin-bottom:-2px;color:#dce4e9;white-space:nowrap}      .g20-term-indicator svg{display:block;width:min(100%,108px);height:auto;overflow:visible}      .g20-term-indicator-legend{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px 6px;min-height:0;margin-top:-2px;color:#aab6c0;font:600 7px Vazirmatn,sans-serif;line-height:1.25;text-align:center}      .g20-term-indicator-legend span{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}      .g20-term-indicator-legend i{display:inline-block;width:5px;height:5px;border-radius:50%;box-shadow:0 0 5px currentColor}      .g20-pending-exercise-dot{opacity:.42;transition:opacity .16s,filter .16s}.g20-pending-exercise-dot.g20-dot-walker-active{opacity:1;filter:drop-shadow(0 0 3px #ff405c);animation:g20ExerciseDotBlink .52s ease-out}@keyframes g20ExerciseDotBlink{0%{opacity:.35}35%{opacity:1}100%{opacity:.42}}      .g20-term-indicator-legend .done{color:#43f59a;background:#43f59a}.g20-term-indicator-legend .pending{color:#ff405c;background:#ff405c}      .g20-term-indicator-legend .elapsed{color:#43f59a;background:#43f59a}.g20-term-indicator-legend .left{color:#39c8ff;background:#39c8ff}      @media(max-width:380px){.g20-term-indicators{gap:5px;margin-top:7px}.g20-term-indicator{padding:3px 2px 2px;border-radius:9px}.g20-term-indicator-title{font-size:8px}.g20-term-indicator svg{width:min(100%,88px)}.g20-term-indicator-legend{font-size:6.5px;gap:2px 4px}}      @media(prefers-reduced-motion:reduce){.g20-term-indicator svg *{transition:none!important}}';
    document.head.appendChild(style);
  }
  function ensureTermIndicators(){
    const panel=$('termPanel');if(!panel)return null;
    let box=$('g20TermIndicators');
    if(!box){
      box=document.createElement('div');box.id='g20TermIndicators';box.className='g20-term-indicators';
      const anchor=panel.querySelector('.term-select-wrap')||$('termSelect');
      if(anchor&&anchor.parentNode)anchor.insertAdjacentElement('afterend',box);else panel.appendChild(box);
    }
    installTermIndicatorStyles();
    return box;
  }
  function termFa(value){return Number(value||0).toLocaleString('en-US');}
  function exerciseOrbitSvg(total,completed){
    const count=Math.max(0,Number(total)||0),done=Math.max(0,Math.min(count,Number(completed)||0)),pending=Math.max(0,count-done);
    const dots=[],orbitRadii=[36,32,28,24,20],perOrbit=60,dotRadius=1.08;
    for(let i=0;i<count;i++){
      const orbitIndex=Math.floor(i/perOrbit),position=i%perOrbit,radius=orbitRadii[Math.min(orbitIndex,orbitRadii.length-1)];
      const angle=(position/perOrbit)*Math.PI*2-Math.PI/2,x=55+radius*Math.cos(angle),y=55+radius*Math.sin(angle),isPending=i>=done;
      dots.push('<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="'+dotRadius+'" fill="'+(isPending?'#FF405C':'#43F59A')+'"'+(isPending?' class="g20-pending-exercise-dot"':'')+'/>');
    }
    const activeOrbitCount=Math.min(orbitRadii.length,Math.ceil(count/perOrbit));
    const tracks=orbitRadii.slice(0,activeOrbitCount).map(radius=>'<circle cx="55" cy="55" r="'+radius+'" fill="none" stroke="#34404A" stroke-width=".7" opacity=".55"/>').join('');
    const mainSize=count>999?9:count>99?11:16;
    return '<svg viewBox="0 0 110 110" role="img" aria-label="'+termFa(count)+' کل تمرینات؛ '+termFa(pending)+' تمرین انجام نشده">'+tracks+dots.join('')+'<circle cx="55" cy="55" r="15.5" fill="#17212A"/><text x="55" y="52" fill="#AEBBC3" font-size="'+mainSize+'" font-weight="800" text-anchor="middle">'+termFa(count)+'</text><text x="55" y="62.5" fill="#AEBBC3" font-size="6.2" text-anchor="middle">کل تمرینات</text></svg>';
  }
  function sessionOrbitSvg(sessions,now){
    const rows=Array.isArray(sessions)?sessions:[],count=rows.length,doneRows=rows.filter(s=>['present','absent','excused','makeup','cancelled'].includes(s.attendance)||((Number.isFinite(Date.parse(s.ends_at||'')))&&Date.parse(s.ends_at)<=now));
    const done=doneRows.length,r=37,circ=2*Math.PI*r,step=count?circ/count:0,gap=count?Math.min(5,step*.2):0,parts=[];
    if(count){
      rows.forEach((s,i)=>{const completed=['present','absent','excused','makeup','cancelled'].includes(s.attendance)||(Number.isFinite(Date.parse(s.ends_at||''))&&Date.parse(s.ends_at)<=now);parts.push('<circle cx="55" cy="55" r="'+r+'" fill="none" stroke="'+(completed?'#FF3455':'#39F99A')+'" stroke-width="7" stroke-dasharray="'+Math.max(0,step-gap).toFixed(2)+' '+Math.max(0,circ-(step-gap)).toFixed(2)+'" stroke-dashoffset="'+(-i*step).toFixed(2)+'" transform="rotate(-90 55 55)"/>');});
    }
    if(count>0&&done===count)return '<svg viewBox="0 0 110 110" role="img" aria-label="اتمام جلسات"><circle cx="55" cy="55" r="37" fill="none" stroke="#FF3455" stroke-width="7"/><circle cx="55" cy="55" r="27" fill="#17212A"/><text x="55" y="58" fill="#F5F8F9" font-size="10" font-weight="800" text-anchor="middle">اتمام جلسات</text></svg>';
    return '<svg viewBox="0 0 110 110" role="img" aria-label="'+termFa(done)+' جلسه از '+termFa(count)+' جلسه برگزارشده"><circle cx="55" cy="55" r="37" fill="none" stroke="#34404A" stroke-width="7"/>'+parts.join('')+'<circle cx="55" cy="55" r="27" fill="#17212A"/><text x="55" y="54" fill="#F5F8F9" font-size="17" font-weight="800" text-anchor="middle">'+termFa(done)+'/'+termFa(count)+'</text><text x="55" y="66" fill="#AEBBC3" font-size="7.5" text-anchor="middle">جلسه</text></svg>';
  }
  function countdownOrbitSvg(nextSession,now){
    const start=nextSession?Date.parse(nextSession.starts_at||''):NaN,remaining=Number.isFinite(start)?Math.max(0,start-now):0;
    const hourMs=3600000,perOrbit=24,mainHours=24;
    const extraHours=nextSession?Math.max(0,Math.ceil((remaining-mainHours*hourMs)/hourMs)):0;
    const extraDots=Math.min(extraHours,perOrbit*6);
    const activeOrbitCount=1+Math.ceil(extraDots/perOrbit);
    const orbitRadii=[36,32,28,24,20,16,12];
    const dots=[],tracks=orbitRadii.slice(0,activeOrbitCount).map(radius=>'<circle cx="55" cy="55" r="'+radius+'" fill="none" stroke="#34404A" stroke-width="1" opacity=".7"/>').join('');
    const dotRadius=2.05;
    const passed=nextSession&&remaining<=mainHours*hourMs?Math.min(perOrbit,Math.max(0,Math.floor((mainHours*hourMs-remaining)/hourMs))):0;
    for(let i=0;i<perOrbit;i++){
      const angle=(i/perOrbit)*Math.PI*2-Math.PI/2,x=55+36*Math.cos(angle),y=55+36*Math.sin(angle);
      const inactive=!nextSession||i<passed;
      dots.push('<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="'+dotRadius+'" fill="'+(inactive?'#26313A':'#39C8FF')+'" opacity="'+(inactive?'.9':'1')+'"/>');
    }
    for(let i=0;i<extraDots;i++){
      const orbitIndex=1+Math.floor(i/perOrbit),position=i%perOrbit,radius=orbitRadii[Math.min(orbitIndex,orbitRadii.length-1)];
      const angle=(position/perOrbit)*Math.PI*2-Math.PI/2,x=55+radius*Math.cos(angle),y=55+radius*Math.sin(angle);
      dots.push('<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="'+dotRadius+'" fill="#39C8FF"/>');
    }
    if(!nextSession)return '<svg viewBox="0 0 110 110" role="img" aria-label="جلسه آینده مشخص نشده">'+tracks+dots.join('')+'<circle cx="55" cy="55" r="24" fill="#17212A"/><text x="55" y="58" fill="#AEBBC3" font-size="17" font-weight="800" text-anchor="middle">—</text></svg>';
    let value='',unit='',fontSize=17;
    if(remaining<3600000){value=termFa(Math.max(1,Math.ceil(remaining/60000)));unit='دقیقه';}
    else if(remaining<86400000){value=termFa(Math.max(1,Math.floor(remaining/3600000)));unit='ساعت';}
    else {const hours=Math.floor(remaining/3600000),minutes=Math.floor((remaining%3600000)/60000);value=termFa(hours)+':'+String(minutes).padStart(2,'0');unit='ساعت';fontSize=12;}
    const centerRadius=activeOrbitCount>=7?9:activeOrbitCount>=6?12:activeOrbitCount>=5?15:activeOrbitCount>=4?18:activeOrbitCount>=3?21:24;
    const label=value+' '+unit+' باقی مانده';
    return '<svg viewBox="0 0 110 110" role="img" aria-label="'+label+' تا جلسه بعدی">'+tracks+dots.join('')+'<circle cx="55" cy="55" r="'+centerRadius+'" fill="#17212A"/><text x="55" y="'+(centerRadius<20?54:48)+'" fill="#39C8FF" font-size="'+(centerRadius<11?6:centerRadius<15?8:centerRadius<20?10:fontSize)+'" font-weight="800" text-anchor="middle">'+value+'</text><text x="55" y="'+(centerRadius<20?62:60)+'" fill="#AEBBC3" font-size="'+(centerRadius<11?4.5:centerRadius<15?5.5:centerRadius<20?6:7.5)+'" text-anchor="middle">'+unit+'</text><text x="55" y="'+(centerRadius<20?69:70)+'" fill="#AEBBC3" font-size="6" text-anchor="middle">باقی‌مانده</text></svg>';
  }
  function renderTermIndicators(){
    const box=ensureTermIndicators();if(!box)return;
    const term=activeIndicatorTerm,sessions=Array.isArray(term?.sessions)?term.sessions:[],now=Date.now();
    const exercises=Array.isArray(activeIndicatorExercises)?activeIndicatorExercises:[],exerciseDone=exercises.filter(item=>!!item.is_completed).length;
    const nextSession=sessions.map(session=>({session,start:Date.parse(session.starts_at||'')})).filter(item=>Number.isFinite(item.start)&&item.start>now).sort((a,b)=>a.start-b.start)[0]?.session||null;
    box.innerHTML='<section class="g20-term-indicator"><div class="g20-term-indicator-title">تمرین‌ها</div>'+exerciseOrbitSvg(exercises.length,exerciseDone)+'<div class="g20-term-indicator-legend"><span><i class="pending"></i>'+termFa(exercises.length-exerciseDone)+' تمرین انجام نشده</span></div></section>'+
      '<section class="g20-term-indicator"><div class="g20-term-indicator-title">جلسات</div>'+sessionOrbitSvg(sessions,now)+'<div class="g20-term-indicator-legend"><span><i class="pending"></i>برگزارشده</span><span><i class="done"></i>باقی‌مانده</span></div></section>'+
      '<section class="g20-term-indicator"><div class="g20-term-indicator-title">جلسه بعدی</div>'+countdownOrbitSvg(nextSession,now)+'<div class="g20-term-indicator-legend"><span><i class="left"></i>باقی‌مانده</span><span><i class="elapsed"></i>سپری‌شده</span></div></section>';
    const reportTrigger=box.querySelector('.g20-term-indicator');
    if(reportTrigger){
      reportTrigger.dataset.trainingReportTrigger='1';
      reportTrigger.setAttribute('role','button');
      reportTrigger.setAttribute('tabindex','0');
      reportTrigger.setAttribute('aria-label','باز کردن کارنامه تمرین‌ها');
      if(!reportTrigger.dataset.reportBound){
        reportTrigger.dataset.reportBound='1';
        const showTrainingReport=()=>{openTrainingReport();refreshTrainingReportData?.();};
        reportTrigger.addEventListener('click',showTrainingReport);
        reportTrigger.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showTrainingReport();}});
      }
    }
    const pendingDots=Array.from(box.querySelectorAll('.g20-pending-exercise-dot'));
    if(!pendingDots.length){
      if(exerciseWalkerTimer!==null){window.clearInterval(exerciseWalkerTimer);exerciseWalkerTimer=null;}
      exerciseWalkerIndex=0;exerciseWalkerDirection=1;
    }else{
      exerciseWalkerIndex=Math.min(exerciseWalkerIndex,pendingDots.length-1);
      pendingDots[exerciseWalkerIndex].classList.add('g20-dot-walker-active');
      if(pendingDots.length>1&&exerciseWalkerTimer===null){
        exerciseWalkerTimer=window.setInterval(()=>{
          const currentBox=ensureTermIndicators();
          const dots=currentBox?Array.from(currentBox.querySelectorAll('.g20-pending-exercise-dot')):[];
          if(dots.length<2)return;
          dots.forEach(dot=>dot.classList.remove('g20-dot-walker-active'));
          const last=dots.length-1;
          if(exerciseWalkerIndex>=last)exerciseWalkerDirection=-1;
          else if(exerciseWalkerIndex<=0)exerciseWalkerDirection=1;
          exerciseWalkerIndex+=exerciseWalkerDirection;
          dots[exerciseWalkerIndex].classList.add('g20-dot-walker-active');
        },560);
      }
    }
    if(termIndicatorTimer===null)termIndicatorTimer=window.setInterval(renderTermIndicators,30000);
  }

  async function setupPush(shortCode,client){
    const box=$("pushControls"),button=$("pushToggle"),status=$("pushStatus");
    if(!box||!button||!status||!shortCode)return;
    status.textContent="";button.disabled=true;button.textContent="فعال‌سازی اعلان کلاس‌ها";
    const ua=navigator.userAgent||"";
    const isIOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    const isStandalone=!!(navigator.standalone||(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches));
    if(isIOS&&!isStandalone){box.classList.add("hide");return;}
    if(!window.isSecureContext){box.classList.add("hide");return;}
    if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){box.classList.add("hide");return;}
    const endpoint=SUPABASE_URL+"/functions/v1/student-push";
    let registration=null,publicKey="",configReady=false;
    const paint=active=>{button.dataset.active=active?"1":"0";button.hidden=!!active;};
    const friendlyError=error=>{
      const name=String(error?.name||""),raw=String(error?.message||error||"");
      if(name==="NotAllowedError"||Notification.permission==="denied")return "اجازه اعلان برای gym20.ir مسدود است. از تنظیمات اعلان مرورگر یا گوشی، اجازه Notifications را فعال کن.";
      if(name==="SecurityError")return "مرورگر اجازه اعلان نمی‌دهد. مطمئن شو سایت با HTTPS باز شده و در حالت خصوصی مرورگر نیستی.";
      if(name==="InvalidStateError")return "اشتراک قبلی اعلان در مرورگر ناسازگار یا ناقص است. مجوز اعلان سایت را بررسی کن و دوباره تلاش کن.";
      if(/network|fetch|load failed|failed to fetch/i.test(raw))return "ارتباط با سرویس اعلان برقرار نشد. اینترنت را بررسی کن و دوباره تلاش کن.";
      return raw&&raw.length<220?raw:"فعال‌سازی اعلان انجام نشد. دوباره تلاش کن.";
    };
    const withTimeout=(promise,ms,message)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error(message)),ms);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});});
    const requestPush=async(method,body)=>{
      const response=await withTimeout(fetch(endpoint+(method==="GET"?"?code="+encodeURIComponent(shortCode):""),{method,headers:{apikey:SUPABASE_KEY,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined}),12000,"ارتباط با سرویس اعلان بیش از حد طول کشید.");
      const data=await response.json().catch(()=>({}));
      if(!response.ok||data.ok===false)throw new Error(data.error||"سرویس اعلان پاسخ معتبر نداد.");
      return data;
    };
    const ensureReady=async()=>{
      let current=await withTimeout(navigator.serviceWorker.getRegistration("/"),7000,"مهلت بررسی سرویس‌ورکر تمام شد.");
      if(!current)current=await withTimeout(navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}),9000,"ثبت سرویس‌ورکر بیش از حد طول کشید.");
      registration=current;
      const ready=await withTimeout(navigator.serviceWorker.ready,9000,"سرویس‌ورکر در زمان مجاز آماده نشد.");
      registration=await withTimeout(navigator.serviceWorker.getRegistration("/"),5000,"بررسی سرویس‌ورکر ناموفق بود.")||ready;
      if(!registration||!registration.pushManager)throw new Error("مرورگر امکان ساخت اشتراک اعلان را فراهم نکرد.");
      return registration;
    };
    const readSubscription=async()=>{
      try{return await withTimeout(registration.pushManager.getSubscription(),7000,"مهلت خواندن اشتراک اعلان تمام شد.");}
      catch(firstError){
        try{registration=await withTimeout(navigator.serviceWorker.getRegistration("/"),5000,"مهلت بررسی سرویس‌ورکر تمام شد.")||registration;try{await withTimeout(registration.update(),5000,"مهلت به‌روزرسانی سرویس‌ورکر تمام شد.");}catch(_){}await withTimeout(navigator.serviceWorker.ready,7000,"سرویس‌ورکر برای خواندن اشتراک آماده نشد.");registration=await withTimeout(navigator.serviceWorker.getRegistration("/"),5000,"مهلت بررسی سرویس‌ورکر تمام شد.")||registration;return await withTimeout(registration.pushManager.getSubscription(),7000,"مهلت خواندن اشتراک تمام شد.");}
        catch(_){throw firstError;}
      }
    };
    const saveSubscription=async subscription=>{const data=await requestPush("POST",{action:"subscribe",code:shortCode,subscription:subscription.toJSON(),user_agent:navigator.userAgent});if(!data.ok)throw new Error(data.error||"ثبت اشتراک در سرور انجام نشد.");};
    button.addEventListener("click",async()=>{
      if(button.disabled||!configReady)return;button.disabled=true;
      try{
        if(Notification.permission==="denied")throw new Error("اجازه اعلان برای gym20.ir در تنظیمات مرورگر مسدود است.");
        const hadPermission=Notification.permission==="granted";
        let permission=Notification.permission;if(permission!=="granted")permission=await Notification.requestPermission();
        if(permission!=="granted")throw new Error("اجازه نمایش اعلان داده نشد.");
        // The service worker is prepared before the user taps. Avoid extra awaits
        // between Safari iOS permission approval and subscribe(), which requires
        // a direct user gesture in an installed Home Screen web app.
        if(!registration)await ensureReady();
        if(!publicKey)throw new Error("کلید عمومی اعلان از سرور دریافت نشد.");
        let subscription=null;
        if(isIOS&&!hadPermission){
          subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodePushKey(publicKey)});
        }else{
          // Some browsers throw when reading a stale local subscription.
          // Do not let that read failure block creating a fresh subscription.
          try{subscription=await readSubscription();}catch(readError){console.warn("GYM20 old push subscription could not be read; creating a fresh subscription:",readError);}
          if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodePushKey(publicKey)});
        }
        await saveSubscription(subscription);paint(true);status.textContent="اعلان کلاس‌ها برای این دستگاه فعال شد ✓";
      }catch(error){status.textContent=friendlyError(error);paint(false);}
      finally{button.disabled=false;}
    });
    try{
      const config=await requestPush("GET");if(!config.enabled){box.classList.add("hide");return;}
      publicKey=config.public_key||"";if(!publicKey)throw new Error("کلید عمومی اعلان در سرویس ثبت نشده است.");
      await ensureReady();let existing=null;
      // Browsers may reject getSubscription() before notification permission is granted.
      // Only inspect an existing push subscription after the user has granted permission.
      if(Notification.permission==="granted"){
        try{
          existing=await readSubscription();
          if(existing){
            const bound=existing.options?.applicationServerKey;
            const actual=bound?Array.from(new Uint8Array(bound)):[];
            const expected=Array.from(decodePushKey(publicKey));
            if(actual.length!==expected.length||actual.some((value,index)=>value!==expected[index])){
              await withTimeout(existing.unsubscribe(),7000,"اشتراک قبلی اعلان آزاد نشد.");
              existing=null;
            }
          }
        }
        catch(subscriptionError){configReady=true;paint(false);button.disabled=false;button.textContent="تلاش دوباره برای فعال‌سازی اعلان";status.textContent="";box.classList.remove("hide");console.warn("GYM20 existing push subscription read failed:",subscriptionError);return;}
      }
      if(Notification.permission==="granted"&&existing){
        try{await saveSubscription(existing);paint(true);status.textContent="✓ اعلان فعال";}
        catch(saveError){paint(false);status.textContent="اشتراک مرورگر پیدا شد، اما ثبت آن در سرور انجام نشد. دوباره فعال‌سازی را بزن.";}
      }else{paint(false);status.textContent=Notification.permission==="denied"?"اجازه اعلان برای این سایت مسدود است؛ از تنظیمات مرورگر آن را فعال کن.":"";}
      configReady=true;button.disabled=false;button.textContent="فعال‌سازی اعلان کلاس‌ها";box.classList.remove("hide");
    }catch(error){configReady=true;button.disabled=false;paint(false);button.textContent="تلاش دوباره برای فعال‌سازی اعلان";status.textContent=friendlyError(error);box.classList.remove("hide");}
  }
  let terms=[];
  let termIndicatorTimer=null;
  let exerciseWalkerTimer=null;
  let exerciseWalkerIndex=0;
  let exerciseWalkerDirection=1;
  let activeIndicatorTerm=null;
  let activeIndicatorExercises=[];
  const termExerciseStats=new Map();
  let activeView="grid";
  let viewStorageKey="gym20-session-view";
  function showTerm(id){
    const t=terms.find(x=>x.id===id)||terms[0];if(!t)return;
    $('termMeta').textContent='';
    const sessions=t.sessions||[];
    activeIndicatorTerm=t;
    activeIndicatorExercises=termExerciseStats.get(String(t.id||''))||[];
    renderTermIndicators();
    if(!sessions.length){$('schedule').innerHTML='<div class="empty">برای این ترم هنوز جلسه منتشرشده‌ای ثبت نشده است.</div>';return;}
    const done=sessions.filter(s=>['present','absent','excused','makeup','cancelled'].includes(s.attendance)).length;
    const now=Date.now();
    const allPublishedSessions=terms.flatMap(term=>(Array.isArray(term.sessions)?term.sessions:[]).map(s=>({session:s,termId:String(term.id||'')})));
    const toMs=value=>{const n=Date.parse(value||'');return Number.isFinite(n)?n:NaN;};
    const allValid=allPublishedSessions.map(x=>({...x,startMs:toMs(x.session.starts_at),endMs:toMs(x.session.ends_at)})).filter(x=>Number.isFinite(x.startMs)&&Number.isFinite(x.endMs));
    const hasLiveSession=allValid.some(x=>x.startMs<=now&&now<x.endMs);
    const nextEntry=hasLiveSession?null:(allValid.filter(x=>x.startMs>now&&x.endMs>now).sort((a,b)=>a.startMs-b.startMs)[0]||null);
    const sessionIdentity=(s,termId)=>String(s.id||s.session_id||[termId,s.starts_at,s.ends_at,s.coach_name||''].join('|'));
    const upcomingIdentity=nextEntry?sessionIdentity(nextEntry.session,nextEntry.termId):'';
    $('schedule').innerHTML='<div class="session-list view-list">'+sessions.slice().sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at)).map((s,i)=>{const start=new Date(s.starts_at),end=new Date(s.ends_at),mins=Math.max(1,Math.round((end-start)/60000));const a=att[s.attendance||'pending']||att.pending;let timeClass='time-future',timeLabel='جلسه برگزار نشده';if(Number.isFinite(end.getTime())&&end.getTime()<=now){timeClass='time-past';timeLabel='جلسه برگزار شده';}else if(Number.isFinite(start.getTime())&&Number.isFinite(end.getTime())&&start.getTime()<=now&&now<end.getTime()){timeClass='time-live';timeLabel='در حال برگزاری';}else if(upcomingIdentity&&sessionIdentity(s,String(t.id||''))===upcomingIdentity){timeClass='time-next';timeLabel='جلسه آینده';}const statusText=timeClass==='time-live'?'در حال برگزاری':((s.attendance||'pending')==='pending'?timeLabel:a[0]);const date=new Date(s.starts_at),weekday=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',weekday:'long'}).format(date),dateText=latinDigits(faDate(s.starts_at));
      return '<article class="session-card session-compact-row '+timeClass+'"><div class="session-card-head"><strong>جلسه <span class="session-number">'+num(i+1)+'</span></strong><span class="status '+a[1]+' '+timeClass+'">'+statusText+'</span></div><div class="session-details-grid"><span class="session-fact"><i>روز</i><b>'+weekday+'</b></span><span class="session-fact"><i>تاریخ</i><b class="session-date">'+dateText+'</b></span><span class="session-fact"><i>ساعت کلاس</i><b class="session-time">'+faTime(s.starts_at)+'</b></span><span class="session-fact"><i>مربی</i><b>'+esc(s.coach_name||'تعیین نشده')+'</b></span></div></article>';}).join('')+'</div>';

  }
  function celebrateExercise(title){
    document.getElementById('exerciseCelebration')?.remove();
    const overlay=document.createElement('div');
    overlay.id='exerciseCelebration';overlay.className='exercise-celebration';
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-label','تمرین با موفقیت انجام شد');
    const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const flash=document.createElement('div');flash.className='achievement-flash';
    const shockwave=document.createElement('div');shockwave.className='achievement-shockwave';
    const stage=document.createElement('div');stage.className='achievement-stage';
    const halo=document.createElement('div');halo.className='achievement-halo';
    const ring=document.createElement('div');ring.className='achievement-ring';
    const medal=document.createElement('div');medal.className='achievement-medal';
    const medalFace=document.createElement('div');medalFace.className='achievement-medal-face';
    medalFace.innerHTML='<span class="achievement-cup"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="gym20CupGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3bf"/><stop offset=".28" stop-color="#f5d77b"/><stop offset=".58" stop-color="#a97828"/><stop offset=".82" stop-color="#f4d477"/><stop offset="1" stop-color="#fff0b2"/></linearGradient></defs><path d="M34 20h52v12c0 25-10 39-26 43C44 71 34 57 34 32V20Z" fill="url(#gym20CupGold)" stroke="#fff0b8" stroke-width="2"/><path d="M34 28H17v8c0 17 10 26 25 27M86 28h17v8c0 17-10 26-25 27" fill="none" stroke="url(#gym20CupGold)" stroke-width="9" stroke-linecap="round"/><path d="M60 75v14M42 91h36M35 100h50" stroke="url(#gym20CupGold)" stroke-width="8" stroke-linecap="round"/><path d="m60 34 5 10 11 1-8 7 2 11-10-5-10 5 2-11-8-7 11-1 5-10Z" fill="#fff5cf"/></svg><span class="achievement-cup-word">GYM20</span></span>';
    const medalBack=document.createElement('div');medalBack.className='achievement-medal-back';
    medal.append(medalFace,medalBack);stage.append(halo,ring,medal);
    const beams=document.createElement('div');beams.className='achievement-beams';
    const card=document.createElement('div');card.className='exercise-celebration-card';
    const kicker=document.createElement('div');kicker.className='exercise-celebration-kicker';kicker.textContent='GYM20  •  POWER IN PROGRESS';
    const heading=document.createElement('div');heading.className='exercise-celebration-title';heading.textContent='یک قدم قوی‌تر شدی!';
    const exercise=document.createElement('div');exercise.className='exercise-celebration-exercise';exercise.textContent=title;
    const message=document.createElement('div');message.className='exercise-celebration-text';message.textContent='این حسِ رضایت، نتیجه تلاش خودته. ادامه بده؛ قوی‌تر از دیروز.';
    const close=document.createElement('button');close.className='exercise-celebration-close';close.type='button';close.textContent='ادامه تمرین  ↗';
    const closeCelebration=()=>{overlay.classList.add('is-closing');window.setTimeout(()=>{overlay.remove();document.removeEventListener('keydown',onKey);},260);};
    close.addEventListener('click',closeCelebration);
    card.append(kicker,heading,exercise,message,close);
    overlay.append(flash,shockwave,stage,beams,card);
    if(!reducedMotion){
      const count=Math.min(170,Math.max(105,Math.round(window.innerWidth*window.innerHeight/7200)));
      const colors=['#f6d77a','#fff2c6','#d4a94d','#e8e0c8','#fffaf0','#b98a35'];
      for(let n=0;n<count;n++){
        const particle=document.createElement('i');particle.className='achievement-particle';
        if(Math.random()>.62)particle.classList.add('achievement-paper');
        else particle.classList.add('achievement-glitter');
        particle.style.setProperty('--p-x',(Math.random()*100-50)+'vw');
        particle.style.setProperty('--p-drift',(Math.random()*54-27)+'vw');
        particle.style.setProperty('--p-top',(-Math.random()*95-8)+'vh');
        particle.style.setProperty('--p-r',(Math.random()*1440-720)+'deg');
        particle.style.setProperty('--p-flip',(Math.random()*.9+.12).toFixed(2));
        particle.style.setProperty('--p-delay',(Math.random()*1250)+'ms');
        particle.style.setProperty('--p-duration',(4200+Math.random()*3600)+'ms');
        particle.style.setProperty('--p-color',colors[Math.floor(Math.random()*colors.length)]);
        particle.style.setProperty('--p-size',(4+Math.random()*9)+'px');
        overlay.appendChild(particle);
      }
    }
    const onKey=e=>{if(e.key==='Escape')closeCelebration();};
    overlay.addEventListener('click',e=>{if(e.target===overlay)closeCelebration();});
    document.addEventListener('keydown',onKey);
    document.body.appendChild(overlay);
    close.focus({preventScroll:true});
    window.setTimeout(()=>{if(overlay.isConnected)closeCelebration();},5200);
  }
  const tehranDateKey=value=>{
    if(!value)return '';
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return parts.year+'-'+parts.month+'-'+parts.day;
  };
  const tehranJalaliMonthKey=value=>{
    if(!value)return '';
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit'}).formatToParts(new Date(value)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return parts.year+'/'+parts.month;
  };
  const tehranTodayKey=()=>tehranDateKey(Date.now());
  const tehranDayLabel=value=>{
    const date=new Date(value);
    const weekday=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',weekday:'long'}).format(date);
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return weekday+' - '+parts.year+'/'+parts.month+'/'+parts.day;
  };
  function exerciseRowsMarkup(items){
    return items.map((item,index)=>{
      const done=!!item.is_completed;
      const stamp=Date.parse(item.created_at||'');
      const {movement,reps,seconds}=parseExerciseTitle(item.title);
      const metrics=(reps||seconds)?'<span class="exercise-metrics">'+(reps?'<span class="exercise-metric"><span class="exercise-unit">Reps&nbsp;</span><b class="exercise-number">'+esc(reps)+'</b></span>':'')+(reps&&seconds?'<span class="exercise-metric-separator">&nbsp;-&nbsp;</span>':'')+(seconds?'<span class="exercise-metric"><span class="exercise-unit">Sec&nbsp;</span><b class="exercise-number">'+esc(seconds)+'</b></span>':'')+'</span>':'';
      return '<label class="exercise-row '+(done?'completed':'')+'" data-exercise-row="'+esc(item.id)+'" data-created-at="'+(Number.isFinite(stamp)?stamp:0)+'" style="display:flex!important;flex-direction:row!important;direction:ltr!important;justify-content:flex-start!important;align-items:center;gap:6px;width:100%;min-width:0"><input type="checkbox" data-exercise-id="'+esc(item.id)+'" '+(done?'checked':'')+' style="order:-1!important;position:static!important;float:none!important;flex:0 0 auto;margin:0!important;margin-inline:0!important;align-self:center"><span class="exercise-line" style="order:1;display:flex;align-items:center;gap:4px;flex:1 1 auto;min-width:0;white-space:nowrap;direction:ltr;overflow:hidden"><b class="exercise-day-number" style="flex:0 0 auto;color:#d7c28e;font:800 10px Montserrat,Vazirmatn,sans-serif">'+new Intl.NumberFormat('en-US').format(index+1)+'.</b>'+metrics+'<span class="exercise-title" style="display:block;flex:1 1 auto;min-width:0;margin:0;font-size:10px;color:#fff;line-height:1.5;text-align:left;direction:ltr;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">&nbsp;'+esc(movement)+'</span></span><span class="exercise-checkmark" style="order:2;flex:0 0 auto">'+(done?'✓':'')+'</span></label>';
    }).join('');
  }
  function updateIndividualExerciseProgress(progress,total,done){
    if(!progress)return;
    const percent=total?Math.round(done/total*100):0;
    const fa=value=>new Intl.NumberFormat('fa-IR').format(value);
    const percentNode=progress.querySelector('[data-progress-percent]');
    const fill=progress.querySelector('[data-progress-fill]');
    const track=progress.querySelector('.g20-individual-progress-track');
    const count=progress.querySelector('[data-progress-count]');
    const remaining=progress.querySelector('[data-progress-remaining]');
    if(percentNode)percentNode.textContent=fa(percent)+'٪';
    if(fill)fill.style.width=percent+'%';
    if(track)track.setAttribute('aria-valuenow',String(percent));
    if(count)count.textContent=fa(done)+' از '+fa(total)+' تمرین تکمیل‌شده';
    if(remaining)remaining.textContent=total-done?fa(total-done)+' باقی‌مانده':'تکمیل شد ✓';
  }
  function renderIndividualExerciseProgress(total,done){
    const list=$('exerciseList');if(!list||!list.parentNode)return;
    let progress=$('individualExerciseProgress');
    if(!progress){
      progress=document.createElement('div');
      progress.id='individualExerciseProgress';
      progress.innerHTML='<div class="g20-individual-progress-head"><span>مسیر پیشرفت</span><strong data-progress-percent>۰٪</strong></div><div class="g20-individual-progress-track" role="progressbar" aria-label="پیشرفت تمرین‌های انفرادی" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="g20-individual-progress-fill" data-progress-fill></span></div><div class="g20-individual-progress-foot"><span data-progress-count></span><span data-progress-remaining></span></div>';
      list.parentNode.insertBefore(progress,list);
    }
    progress.hidden=total<=0||done>=total;
    progress.dataset.total=String(total);
    updateIndividualExerciseProgress(progress,total,done);
  }

  function reportDateSerial(day){
    const match=String(day||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match?Math.floor(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3]))/86400000):NaN;
  }
  function reportDateFromSerial(serial){
    const date=new Date(serial*86400000);
    return date.getUTCFullYear()+'-'+String(date.getUTCMonth()+1).padStart(2,'0')+'-'+String(date.getUTCDate()).padStart(2,'0');
  }
  function buildTrainingDayMetrics(items,reportTerms){
    const rows=Array.isArray(reportTerms)?reportTerms.filter(Boolean):[];
    const reportItems=Array.isArray(items)?items:[];
    const sentDays=new Set(reportItems.map(item=>tehranDateKey(item.created_at)).filter(Boolean));
    const completedDays=new Set(reportItems.filter(item=>!!item.is_completed).map(item=>tehranDateKey(item.created_at)).filter(Boolean));
    const starts=rows.map(term=>String(term.start_date||'').slice(0,10)).filter(day=>Number.isFinite(reportDateSerial(day))).sort();
    const ends=rows.map(term=>String(term.end_date||'').slice(0,10)).filter(day=>Number.isFinite(reportDateSerial(day))).sort();
    const sentSorted=Array.from(sentDays).sort();
    let start=starts[0]||sentSorted[0]||'';
    let end=ends[ends.length-1]||sentSorted[sentSorted.length-1]||'';
    if(!start&&!end){
      const today=tehranDateKey(Date.now())||'2026-01-01';
      const serial=reportDateSerial(today);
      start=reportDateFromSerial(serial-29);
      end=today;
    }else if(start&&!end){
      end=reportDateFromSerial(reportDateSerial(start)+29);
    }else if(!start&&end){
      start=reportDateFromSerial(reportDateSerial(end)-29);
    }
    const first=reportDateSerial(start),last=reportDateSerial(end);
    const periodDays=Number.isFinite(first)&&Number.isFinite(last)&&last>=first?Math.min(366,Math.max(0,last-first)):30;
    const dayKeys=Array.from({length:periodDays},(_,index)=>reportDateFromSerial(first+index));
    const inPeriodSent=new Set(sentSorted.filter(day=>day>=start&&day<=end));
    const inPeriodCompleted=new Set(Array.from(completedDays).filter(day=>day>=start&&day<=end));
    // Published calendar rows are selected sessions; ignore stale total_sessions and out-of-term rows.
    const sessionRows=rows.flatMap(term=>Array.isArray(term.sessions)?term.sessions:[]);
    const selectedSessionRows=sessionRows.filter(session=>{
      const day=tehranDateKey(session.starts_at);
      return !!day&&day>=start&&day<=end;
    }).sort((a,b)=>{
      const numberA=Number(a.session_number)||0,numberB=Number(b.session_number)||0;
      if(numberA&&numberB&&numberA!==numberB)return numberA-numberB;
      return String(a.starts_at||'').localeCompare(String(b.starts_at||''));
    });
    const sessionCount=Math.min(periodDays,selectedSessionRows.length);
    const classDays=new Set(selectedSessionRows.map(session=>tehranDateKey(session.starts_at)).filter(Boolean));
    const nonClassDays=dayKeys.filter(day=>!classDays.has(day));
    const classSentDays=dayKeys.filter(day=>classDays.has(day)&&inPeriodSent.has(day));
    // Keep total pieces fixed at elapsed Jalali days (end minus start) minus selected calendar sessions.
    // A class-day exercise may occupy one of those pieces, but never increase the total.
    const targetSegmentCount=Math.max(0,periodDays-sessionCount);
    const includedClassDays=classSentDays.slice(0,targetSegmentCount);
    const baseCount=Math.max(0,targetSegmentCount-includedClassDays.length);
    const baseSegments=nonClassDays.slice(0,baseCount).map(day=>({day,active:inPeriodCompleted.has(day),kind:'base'}));
    const segments=baseSegments
      .concat(includedClassDays.map(day=>({day,active:inPeriodCompleted.has(day),kind:'class-exercise'})))
      .sort((a,b)=>a.day.localeCompare(b.day));
    let bestStreak=0,currentStreak=0,previousSerial=null,bestStreakDays=[];
    const activeSorted=Array.from(inPeriodCompleted).sort();
    activeSorted.forEach((day,index)=>{
      const serial=reportDateSerial(day);
      currentStreak=previousSerial!==null&&serial===previousSerial+1?currentStreak+1:1;
      if(currentStreak>bestStreak){
        bestStreak=currentStreak;
        bestStreakDays=activeSorted.slice(index-currentStreak+1,index+1);
      }
      previousSerial=serial;
    });
    return {
      startDate:start,endDate:end,periodDays,sessionCount,activeDays:inPeriodCompleted.size,bestStreak,
      bestStreakDays,segments,
      untrainedDays:segments.filter(segment=>!segment.active).length,
      sentClassDays:includedClassDays.length
    };
  }
  function reportRingSvg(segments,centerValue,centerLabel,ariaLabel){
    const count=Math.max(1,segments.length),radius=37,circumference=2*Math.PI*radius;
    const step=circumference/count,gap=Math.min(5,step*.2),dash=Math.max(.7,step-gap);
    const parts=segments.map((segment,index)=>{
      const color=segment.active?'#39F99A':'#FF3455';
      return '<circle cx="50" cy="50" r="'+radius+'" fill="none" stroke="'+color+'" stroke-width="7" stroke-linecap="butt" stroke-dasharray="'+dash.toFixed(2)+' '+(circumference-dash).toFixed(2)+'" stroke-dashoffset="'+(-index*step).toFixed(2)+'" transform="rotate(-90 50 50)"/>';
    }).join('');
    return '<svg class="g20-report-ring" viewBox="0 0 100 100" role="img" aria-label="'+ariaLabel+'"><circle cx="50" cy="50" r="'+radius+'" fill="none" stroke="#34404A" stroke-width="7"/>'+parts+'<circle cx="50" cy="50" r="27" fill="#17212A"/><text x="50" y="54" text-anchor="middle" dominant-baseline="middle" fill="#F4F7F3" font-family="Montserrat,Vazirmatn,sans-serif" font-size="17" font-weight="900">'+centerValue+'</text></svg>';
  }
  function openTrainingReport(){
    let overlay=$('g20TrainingReport');
    const isNew=!overlay;
    if(!overlay){
      overlay=document.createElement('div');overlay.id='g20TrainingReport';overlay.className='g20-training-report-overlay';
      overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','کارنامه عملکرد');
    }
    const existingCard=overlay.querySelector('.g20-training-report-card');
    const previousScroll=existingCard?.scrollTop||0;
    const previousDetailsExpanded=existingCard?.querySelector('.g20-report-details-toggle')?.getAttribute('aria-expanded')==='true';
    const isCourseMode=trainingReportMode==='course';
    const items=Array.isArray(isCourseMode?activeCourseReportItems:activeTermReportItems)?(isCourseMode?activeCourseReportItems:activeTermReportItems):[];
    const reportData=isCourseMode?activeCourseTrainingReport:activeTrainingReport;
    const plancheGroups=isCourseMode?activeCoursePlancheGroups:activePlancheGroups;
    const reportTerms=isCourseMode?terms:(activeReportTerm?[activeReportTerm]:[]);
    const dayMetrics=buildTrainingDayMetrics(items,reportTerms);
    const total=items.length,done=items.filter(item=>!!item.is_completed).length,pending=Math.max(0,total-done);
    const percent=total?Math.round(done/total*100):0;
    const fa=value=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(Number(value)||0);
    const completedVolume=items.filter(item=>!!item.is_completed).reduce((sum,item)=>{const volume=reportExerciseVolume(parseExerciseTitle(item.title));sum.reps+=volume.reps;sum.seconds+=volume.seconds;return sum;},{reps:0,seconds:0});
    const movementStats=new Map();
    const movementKey=value=>{const key=String(value||'').normalize('NFKC').toLocaleLowerCase().replace(/[\s\p{P}\p{S}_-]/gu,'');return key==='forearmplank'?'plank':key;};
    items.forEach(item=>{
      const parsed=parseExerciseTitle(item.title),rawName=String(parsed.movement||'تمرین').trim(),key=movementKey(rawName),name=key==='plank'?'Plank':rawName;
      if(!key)return;
      const entry=movementStats.get(key)||{key,name,total:0,done:0,reps:0,seconds:0};
      entry.total++;
      if(item.is_completed){entry.done++;const volume=reportExerciseVolume(parsed);entry.reps+=volume.reps;entry.seconds+=volume.seconds;}
      movementStats.set(key,entry);
    });
    const movementEntries=Array.from(movementStats.values());
    // Aggregate the nine pull-up family movements only for the main report row.
    // Keep movementEntries untouched so the detailed report still lists every
    // original movement and its own completed count and volume.
    const pullUpVariantKeys=new Set([
      'pullup','widegrippullup','neutralgrippullup','explosivepullup',
      'scapularpullup','chinup','closegripchinup','commandopullup',
      'australianpullup'
    ]);
    const pullUpVariants=movementEntries.filter(entry=>pullUpVariantKeys.has(entry.key));
    const pullUpAggregate=pullUpVariants.length?pullUpVariants.reduce((sum,entry)=>{
      sum.total+=entry.total;
      sum.done+=entry.done;
      sum.reps+=entry.reps;
      sum.seconds+=entry.seconds;
      return sum;
    },{key:'pullup',name:'Pull-Up',total:0,done:0,reps:0,seconds:0,isPullUpAggregate:true}):null;
    const reportGoalMetrics=Array.isArray(reportData?.metrics)?reportData.metrics:[];
    const goalIdByMovementKey={pullup:'pullups',pushup:'pushups',handstandpushup:'handstand_pushups',squat:'squats',handstand:'handstand',plank:'plank'};
    const goalMetricForMovement=entry=>{
      const key=entry.key,goalId=goalIdByMovementKey[key];
      return reportGoalMetrics.find(metric=>(goalId&&String(metric.id)===goalId)||movementKey(metric.name)===key)||null;
    };
    const renderMovementProgress=entry=>{
      const goalMetric=goalMetricForMovement(entry);
      const hasTarget=!!goalMetric&&Number(goalMetric.target)>0;
      const movementPercent=hasTarget
        ?Math.min(100,Math.max(0,Number(goalMetric.percent)||0))
        :(entry.total?Math.round(entry.done/entry.total*100):0);
      const isMartialMovement=['nunchaku','bo','katana','box'].includes(entry.key);
      const volumeParts=[];
      if(!entry.isPullUpAggregate&&entry.key!=='plank'&&entry.key!=='handstand'&&entry.reps>0)volumeParts.push(fa(entry.reps)+' REPS');
      if(entry.seconds>0){
        const minutes=(entry.seconds/60).toFixed(2).replace(/\.?0+$/,'');
        volumeParts.push(fa(entry.seconds)+' SEC ('+minutes+' MIN)');
      }
      const volumeMarkup=volumeParts.length?'<small>'+volumeParts.join(' · ')+'</small>':'';
      const headlineMetric=entry.isPullUpAggregate?fa(entry.reps)+' REPS':fa(entry.done)+' انجام‌شده';
      if(isMartialMovement)return '<article class="g20-report-progress-row"><div class="g20-report-metric-head"><strong>'+esc(entry.name)+'</strong><b>'+headlineMetric+'</b></div>'+volumeMarkup+'</article>';
      return '<article class="g20-report-progress-row"><div class="g20-report-metric-head"><strong>'+esc(entry.name)+'</strong><b>'+headlineMetric+'</b></div><div class="g20-report-track movement-progress"><span style="width:'+movementPercent+'%"></span></div>'+volumeMarkup+'</article>';
    };
    const findMovement=names=>names.map(name=>movementKey(name)==='pullup'?pullUpAggregate:movementEntries.find(entry=>entry.key===movementKey(name))).filter(Boolean);
    const mainMovementNames=['Pull-Up','Push-Up','Handstand','Handstand Push-Up','Handstand Hold','Plank','Superman / Prone Back Extension','Squat'];
    const martialMovementNames=['Nunchaku','Bo','Katana','Box'];
    const mainMovementRows=findMovement(mainMovementNames).map(renderMovementProgress).join('');
    const martialEntries=findMovement(martialMovementNames);
    const martialMovementRows=martialEntries.map(renderMovementProgress).join('');
    const danceEntries=movementEntries.filter(entry=>entry.key==='windmill'||entry.key.includes('dance')||entry.key.includes('shuffle')).sort((a,b)=>a.name.localeCompare(b.name));
    const danceRows=danceEntries.map(renderMovementProgress).join('');
    const allMovementRows=movementEntries.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(renderMovementProgress).join('');
    const detailsMovementCount=movementEntries.length;
    const activeDays=dayMetrics.activeDays;
    const bestStreak=dayMetrics.bestStreak;
    const faText=value=>new Intl.NumberFormat('fa-IR',{maximumFractionDigits:0}).format(Number(value)||0);
    const jalaliReportDate=value=>{if(!value)return '—';const [year,month,day]=String(value).slice(0,10).split('-').map(Number);const date=new Date(Date.UTC(year,month-1,day,12));return new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(date).replace(/\u200e/g,'');};
    const reportPeriodLabel='از '+jalaliReportDate(dayMetrics.startDate)+' تا '+jalaliReportDate(dayMetrics.endDate)+' · تقویم شمسی، ساعت تهران';
    const streakDaySet=new Set(dayMetrics.bestStreakDays);
    const streakSegments=Array.from({length:dayMetrics.periodDays},(_,index)=>{
      const day=reportDateFromSerial(reportDateSerial((reportTerms.map(term=>String(term.start_date||'').slice(0,10)).filter(Boolean).sort()[0])||dayMetrics.bestStreakDays[0]||tehranDateKey(Date.now()))+index);
      return {day,active:streakDaySet.has(day),kind:'streak'};
    });
    const dayRing=reportRingSvg(dayMetrics.segments,faText(dayMetrics.segments.length),'روز پایه',faText(dayMetrics.segments.length)+' قطعه؛ '+faText(activeDays)+' روز تمرین تکمیل‌شده و '+faText(dayMetrics.untrainedDays)+' روز بدون تمرین');
    const streakRing=reportRingSvg(streakSegments,faText(streakSegments.length),'روز متوالی',faText(streakSegments.length)+' قطعه؛ بهترین استمرار '+faText(bestStreak)+' روز');
    const plancheRows=plancheGroups.map(group=>{
      const groupPercent=group.total?Math.round(group.done/group.total*100):0;
      return '<article class="g20-report-planche"><div class="g20-report-metric-head"><strong>'+esc(group.name)+'</strong><b>'+fa(groupPercent)+'٪</b></div><div class="g20-report-track planche"><span style="width:'+groupPercent+'%"></span></div><small>'+fa(group.done)+' از '+fa(group.total)+' تمرین انجام‌شده</small></article>';
    }).join('');

    const nextTarget=total&&percent<80?Math.max(0,Math.ceil(total*.8)-done):0;
    const nextText=total?(percent>=100?'تمام تمرین‌های این ترم را تکمیل کردی؛ فوق‌العاده‌ای!':percent>=80?'از 80٪ عبور کردی؛ به همین قدرت ادامه بده.':'فقط '+fa(nextTarget)+' تمرین تا رسیدن به 80٪ باقی مانده.'):'با ثبت تمرین‌ها، کارنامه‌ات ساخته می‌شود.';
    const card=existingCard||document.createElement('section');card.className='g20-training-report-card';
    card.innerHTML='<div class="g20-report-kicker">GYM20 · PERFORMANCE</div><div class="g20-report-title-row"><h2><span class="g20-report-trophy" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M7 3.5h10v3h3v4.1c0 2.7-1.8 4.6-4.6 4.9-.6.7-1.3 1.1-2.4 1.3v2.1h3v2H8v-2h3v-2.1c-1.1-.2-1.8-.6-2.4-1.3C5.8 15.2 4 13.3 4 10.6V6.5h3v-3zm0 8.2c.3 1.2 1 1.8 2.2 2.1-.8-1-1.3-2.2-1.7-3.8H6v.6c0 .4 0 .8.1 1.1H7zm10-1.7c-.4 1.6-.9 2.8-1.7 3.8 1.2-.3 1.9-.9 2.2-2.1.1-.3.1-.7.1-1.1V10h-.6z"/></svg></span>کارنامه عملکرد</h2><button type="button" class="g20-report-close" aria-label="بستن">×</button></div>'+
      '<div class="g20-report-mode-switch" role="tablist" aria-label="نوع کارنامه"><button type="button" role="tab" data-report-mode="term" aria-selected="'+(!isCourseMode)+'" class="'+(!isCourseMode?'active':'')+'">کارنامه ترم '+esc($('termSelect')?.selectedOptions?.[0]?.textContent?.trim()||'انتخاب‌شده')+'</button><button type="button" role="tab" data-report-mode="course" aria-selected="'+isCourseMode+'" class="'+(isCourseMode?'active':'')+'">کارنامه کل دوره</button></div>'+
      
      '<div class="g20-report-period">'+reportPeriodLabel+'</div>'+
      '<div class="g20-report-overall"><strong>'+fa(percent)+'٪</strong><span>'+(isCourseMode?'پیشرفت کل دوره':'پیشرفت این ترم')+'</span><small>'+fa(done)+' انجام‌شده · '+fa(pending)+' باقی‌مانده</small><div class="g20-report-track"><span style="width:'+percent+'%"></span></div></div>'+ 
      '<div class="g20-report-orbits"><div class="g20-report-orbit"><strong>روزهای تمرین · '+faText(activeDays)+'</strong>'+dayRing+'<small>'+faText(dayMetrics.segments.filter(segment=>segment.active).length)+' روز تمرین · '+faText(dayMetrics.untrainedDays)+' روز بدون تمرین</small></div><div class="g20-report-orbit"><strong>بهترین استمرار · '+faText(bestStreak)+' روز</strong>'+streakRing+'<small>از '+faText(dayMetrics.periodDays)+' روز بازه ترم</small></div></div>'+
      '<div class="g20-report-volume"><div><small>مجموع REPS انجام‌شده</small><strong>'+fa(completedVolume.reps)+'</strong></div><div><small>مجموع زمان نگه‌داری</small><strong>'+fa(completedVolume.seconds)+' <i>SEC</i></strong><em class="g20-report-total-minutes">('+((completedVolume.seconds/60).toFixed(2).replace(/\.?0+$/,''))+' MIN)</em></div></div>'+
      '<div class="g20-report-section-title"><span>حرکات اصلی</span><small>حجم واقعی انجام‌شده</small></div><div class="g20-report-progress-list">'+(mainMovementRows||'<div class="g20-report-empty">هنوز حرکتی ثبت نشده است.</div>')+'</div>'+
      '<div class="g20-report-section-title"><span>رزمی</span><small>'+fa(martialEntries.length)+' حرکت</small></div><div class="g20-report-progress-list">'+(martialMovementRows||'<article class="g20-report-progress-row"><div class="g20-report-metric-head"><strong>رزمی</strong><b>۰٪</b></div><div class="g20-report-track movement-progress"><span style="width:0%"></span></div></article>')+'</div>'+
      '<div class="g20-report-section-title"><span>دنس</span><small>'+fa(danceEntries.length)+' حرکت</small></div><div class="g20-report-progress-list">'+(danceRows||'<article class="g20-report-progress-row"><div class="g20-report-metric-head"><strong>دنس</strong><b>۰٪</b></div><div class="g20-report-track movement-progress"><span style="width:0%"></span></div></article>')+'</div>'+
      '<button type="button" class="g20-report-details-toggle" aria-expanded="'+String(previousDetailsExpanded)+'">'+(previousDetailsExpanded?'بستن جزئیات تمرینات':'جزئیات همه تمرینات · '+fa(detailsMovementCount)+' حرکت')+'</button>'+
      '<div class="g20-report-details-panel" hidden><div class="g20-report-section-title"><span>تمام حرکات ثبت‌شده</span><small>'+fa(detailsMovementCount)+' حرکت مستقل</small></div><div class="g20-report-progress-list">'+(allMovementRows||'<div class="g20-report-empty">تمرینی ثبت نشده است.</div>')+'</div></div>'+
      '<div class="g20-report-next"><b>هدف بعدی</b><span>'+nextText+'</span></div>'+
      '<button type="button" class="g20-report-done">ادامه مسیر قدرت</button>';
    const restoredDetailsPanel=card.querySelector('.g20-report-details-panel');
    if(restoredDetailsPanel)restoredDetailsPanel.hidden=!previousDetailsExpanded;
    if(!existingCard)overlay.appendChild(card);
    if(isNew){
      overlay._g20Close=()=>{overlay.remove();document.removeEventListener('keydown',overlay._g20KeyHandler);};
      overlay._g20KeyHandler=e=>{if(e.key==='Escape')overlay._g20Close();};
      overlay.addEventListener('click',e=>{if(e.target===overlay)overlay._g20Close();});
      document.body.appendChild(overlay);
      document.addEventListener('keydown',overlay._g20KeyHandler);
    }else{
      card.scrollTop=previousScroll;
    }
    overlay.querySelectorAll('.g20-report-close,.g20-report-done').forEach(button=>button.addEventListener('click',()=>overlay._g20Close()));
    const detailsToggle=overlay.querySelector('.g20-report-details-toggle');
    const detailsPanel=overlay.querySelector('.g20-report-details-panel');
    if(detailsToggle&&detailsPanel)detailsToggle.addEventListener('click',()=>{
      const expanded=detailsToggle.getAttribute('aria-expanded')!=='true';
      detailsToggle.setAttribute('aria-expanded',String(expanded));
      detailsPanel.hidden=!expanded;
      detailsToggle.textContent=expanded?'بستن جزئیات تمرینات':'جزئیات همه تمرینات · '+fa(detailsMovementCount)+' حرکت';
      if(expanded)detailsPanel.scrollTop=0;
    });
    overlay.querySelectorAll('[data-report-mode]').forEach(button=>button.addEventListener('click',()=>{const nextMode=button.dataset.reportMode;if(nextMode!=='term'&&nextMode!=='course')return;if(trainingReportMode===nextMode)return;trainingReportMode=nextMode;openTrainingReport();}));
    if(isNew)overlay.querySelector('.g20-report-close')?.focus({preventScroll:true});
  }
  function buildPlancheGroups(items){
    const groups=new Map();
    items.filter(item=>/planche|پلنچ/i.test(String(item.title||''))).forEach(item=>{
      const movement=parseExerciseTitle(item.title).movement||'Planche';
      const key=movement.toLocaleLowerCase();
      if(!groups.has(key))groups.set(key,{name:movement,total:0,done:0});
      const group=groups.get(key);group.total++;if(item.is_completed)group.done++;
    });
    return Array.from(groups.values()).sort((a,b)=>a.name.localeCompare(b.name));
  }
  function syncIndividualExerciseProgress(){
    const progress=$('individualExerciseProgress'),list=$('exerciseList');
    if(!progress||!list)return;
    const inputs=Array.from(list.querySelectorAll('input[data-exercise-id]'));
    const total=inputs.length,done=inputs.filter(input=>input.checked).length;
    progress.hidden=total<=0||done>=total;
    progress.dataset.total=String(total);
    updateIndividualExerciseProgress(progress,total,done);
  }
  function groupExerciseRowsMarkup(items){
    return items.map(item=>{
      const members=Array.isArray(item.members)?item.members:[];
      const memberMarkup=members.map(member=>{
        const name=esc(member.full_name||'هنرجو');
        if(member.is_self)return '<label class="group-member-self"><input type="checkbox" data-group-exercise-id="'+esc(item.id)+'" '+(member.is_completed?'checked':'')+'><span>'+name+' (شما)</span></label>';
        return '<span class="group-member-status '+(member.is_completed?'done':'pending')+'"><i>'+(member.is_completed?'✓':'×')+'</i><span>'+name+'</span></span>';
      }).join('');
      return '<article class="group-exercise-card"><div class="group-exercise-title"><strong>'+esc(latinDigits(item.title))+'</strong></div><div class="group-exercise-members">'+memberMarkup+'</div></article>';
    }).join('');
  }
  function groupExerciseDayMarkup(items){
    const byGroup=new Map();
    items.forEach(item=>{const key=String(item.group_name||'گروه');if(!byGroup.has(key))byGroup.set(key,[]);byGroup.get(key).push(item);});
    return Array.from(byGroup.entries()).map(([name,rows])=>'<section class="group-exercise-set"><div class="group-exercise-set-title">تمرین گروهی · '+esc(name)+' · '+esc(tehranDayLabel(rows[0].created_at))+'</div>'+groupExerciseRowsMarkup(rows)+'</section>').join('');
  }
  async function loadStudentExercises(shortCode,token,client,selectedTerm){
    const panel=$('exercisePanel'),list=$('exerciseList'),archive=$('exerciseArchive'),feedback=$('exerciseFeedback'),groupList=$('groupExerciseList');
    if(!panel||!list||!archive)return;
    const loadSequence=++studentExerciseLoadSequence;
    const selectedTermId=$('termSelect')?.value||'';
    activeReportTerm=selectedTerm||terms.find(term=>String(term.id||'')===String(selectedTermId))||null;
    if(list.dataset.loaded!=='1'){panel.classList.remove('hide');list.innerHTML='<div class="exercise-loading">در حال دریافت تمرین‌ها…</div>';}
    try{
      const exerciseResult=shortCode
        ?await client.rpc('get_student_exercises_by_code',{p_code:shortCode})
        :await client.schema('gym20').rpc('get_student_exercises_by_token',{p_token:token});
      const {data,error}=exerciseResult;
      if(error)throw error;
      if(loadSequence!==studentExerciseLoadSequence)return;
      const allItems=Array.isArray(data)?data:[];
      const termStart=selectedTerm?.start_date?String(selectedTerm.start_date).slice(0,10):'';
      const termEnd=selectedTerm?.end_date?String(selectedTerm.end_date).slice(0,10):'';
      // Assign each exercise to the newest published term that had started on its Tehran-local creation date.
      // This keeps overlapping term ranges and stale stored term_id values from mixing archive periods.
      const effectiveTermIdForExercise=item=>{
        const day=tehranDateKey(item.created_at);
        if(!day)return String(item.term_id||'');
        const matchingTerms=(Array.isArray(terms)?terms:[])
          .filter(term=>term?.id&&term?.start_date&&String(term.start_date).slice(0,10)<=day)
          .sort((a,b)=>String(b.start_date).localeCompare(String(a.start_date)));
        return matchingTerms.length?String(matchingTerms[0].id):String(item.term_id||'');
      };
      const items=selectedTermId?allItems.filter(item=>
        item.kind!=='group'&&effectiveTermIdForExercise(item)===String(selectedTermId)
      ):[];
      // Goal/report RPCs are optional secondary data. Start them in the background
      // so a slow or failing report request can never block the exercise list.
      activeTrainingReport=null;
      activeCourseTrainingReport=null;
      if(shortCode){
        const courseItems=allItems.filter(item=>item.kind!=='group');
        Promise.all([
          client.rpc('get_student_training_goals_by_code_for_exercises',{
            p_code:shortCode,
            p_exercise_ids:items.map(item=>item.id)
          }),
          client.rpc('get_student_training_goals_by_code_for_exercises',{
            p_code:shortCode,
            p_exercise_ids:courseItems.map(item=>item.id)
          })
        ]).then(([goalResult,courseGoalResult])=>{
          if(loadSequence!==studentExerciseLoadSequence)return;
          if(goalResult?.error)console.warn('GYM20 term training report unavailable:',goalResult.error);
          else activeTrainingReport=goalResult?.data||null;
          if(courseGoalResult?.error)console.warn('GYM20 course training report unavailable:',courseGoalResult.error);
          else activeCourseTrainingReport=courseGoalResult?.data||null;
          if($('g20TrainingReport'))openTrainingReport();
          individualBox?.classList.toggle('hide',items.length===0&&!activeTrainingReport?.configured);
          panel.classList.toggle('hide',items.length===0&&groupItems.length===0&&!activeTrainingReport?.configured);
        }).catch(reportError=>console.warn('GYM20 optional training report load failed:',reportError));
      }
      // Exercise rows and report metrics must come from the same newest refresh and same archive rows.
      if(loadSequence!==studentExerciseLoadSequence)return;
      activeCourseReportItems=allItems.filter(item=>item.kind!=='group');
      activeCoursePlancheGroups=buildPlancheGroups(activeCourseReportItems);
      termExerciseStats.set(String(selectedTermId),items);
      if(String(activeIndicatorTerm?.id||'')===String(selectedTermId)){activeIndicatorExercises=items;try{renderTermIndicators();}catch(indicatorError){console.warn('GYM20 term indicators could not be refreshed:',indicatorError);}}
      const groupItems=selectedTermId?allItems.filter(item=>{if(item.kind!=='group')return false;const day=tehranDateKey(item.created_at);return !!day&&(!termStart||day>=termStart)&&(!termEnd||day<=termEnd);}):[];
      const groupBox=$('groupExerciseBox');
      const individualBox=$('individualExerciseBox');
      const openDays=new Set(Array.from(archive.querySelectorAll('details[open]')).map(node=>node.dataset.day||''));
      const nowMs=Date.now();
      const todayKey=tehranDateKey(nowMs);
      const isIndividualArchived=item=>{
        const day=tehranDateKey(item.created_at);
        return !!day&&day<todayKey;
      };
      const mainItems=items.filter(item=>!isIndividualArchived(item));
      const archivedItems=items.filter(isIndividualArchived);
      mainItems.sort((a,b)=>{const ao=Number(a.sort_order),bo=Number(b.sort_order);return Number.isFinite(ao)&&Number.isFinite(bo)&&ao!==bo?ao-bo:Date.parse(a.created_at||0)-Date.parse(b.created_at||0);});
      list.innerHTML=!selectedTermId?'':(mainItems.length?exerciseRowsMarkup(mainItems):'<div class="empty">برای امروز تمرین در انتظاری ندارید.</div>');
      // Mark the core exercise list as rendered before optional archive/report UI work.
      // A later secondary-render error must never erase successfully fetched exercises.
      list.dataset.loaded='1';
      const groups=new Map();
      archivedItems.forEach(item=>{
        const key=tehranDateKey(item.created_at);
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(item);
      });
      archive.innerHTML=Array.from(groups.entries()).sort((a,b)=>b[0].localeCompare(a[0])).map(([day,rows])=>{
        rows.sort((a,b)=>{const ao=Number(a.sort_order),bo=Number(b.sort_order);return Number.isFinite(ao)&&Number.isFinite(bo)&&ao!==bo?ao-bo:Date.parse(a.created_at||0)-Date.parse(b.created_at||0);});
        const opened=openDays.has(day)?' open':'';
        const pendingCount=rows.filter(item=>!item.is_completed).length;
        const pendingLabel=pendingCount?' <span class="exercise-archive-pending" style="color:#ff6262;font-weight:700">('+pendingCount.toLocaleString('fa-IR')+' تمرین انجام نشده)</span>':'';
        return '<details class="exercise-archive-day" data-day="'+day+'"'+opened+'><summary>تمرینات من ـ '+tehranDayLabel(rows[0].created_at)+pendingLabel+'</summary><div class="exercise-archive-list">'+exerciseRowsMarkup(rows)+'</div></details>';
      }).join('');
      if(!items.length&&selectedTermId){list.innerHTML='<div class="empty">برای این ترم تمرینی ثبت نشده است.</div>';}
      renderIndividualExerciseProgress(mainItems.length,mainItems.filter(item=>!!item.is_completed).length);
      activeTermReportItems=items.slice();
      activePlancheGroups=buildPlancheGroups(items);
      // Keep an already-open report in sync with the freshly fetched exercise and goal data.
      if($('g20TrainingReport'))openTrainingReport();
      const mainRows=Array.from(list.querySelectorAll('.exercise-row'));
      list.style.display='flex';list.style.flexDirection='column';list.style.gap='7px';
      mainRows.forEach(row=>{row.style.flex='0 0 auto';});
      // Keep every current individual exercise visible in normal page flow.
      // Do not cap the list to the first four rows or create an inner scrollbar.
      list.style.height='auto';list.style.maxHeight='none';list.style.overflow='visible';list.style.overflowY='visible';list.style.overscrollBehavior='auto';list.style.webkitOverflowScrolling='auto';
      archive.classList.toggle('hide',groups.size===0);
      // Reuse nowMs from the individual-exercise archive calculation above.

      const isGroupArchived=item=>{const stamp=Date.parse(item.created_at||'');return Number.isFinite(stamp)&&nowMs-stamp>=24*60*60*1000;};
      const todayGroupItems=groupItems.filter(item=>!isGroupArchived(item));
      const numberFa=value=>new Intl.NumberFormat('fa-IR').format(value);
      const individualDone=items.filter(item=>!!item.is_completed).length;
      const individualPending=items.length-individualDone;
      const individualCountHint=$('individualExerciseCount');
      if(individualCountHint){
        individualCountHint.textContent=individualPending
          ?numberFa(individualPending)+' تمرین باقی مانده برای انجام 💪🏻'
          :numberFa(items.length)+' تمرین';
      }
      const ownGroupItems=groupItems.filter(item=>(Array.isArray(item.members)?item.members:[]).some(member=>member.is_self));
      const groupDone=ownGroupItems.filter(item=>(item.members||[]).some(member=>member.is_self&&member.is_completed)).length;
      const groupPending=Math.max(0,ownGroupItems.length-groupDone);
      const groupCountHint=$('groupExerciseCount');
      if(groupCountHint){
        groupCountHint.textContent=groupPending?numberFa(groupPending)+' تمرین باقی مانده برای انجام 💪🏻':'همه تمرین‌ها انجام شده‌اند ✓';
      }
      const syncSection=(buttonId,contentId,pending)=>{
        const button=$(buttonId),content=$(contentId);
        if(!button||!content)return;
        button.dataset.pendingCount=String(pending);
        const manualUntil=Number(button.dataset.manualOpenUntil||0);
        const expanded=manualUntil>Date.now()||pending>0;
        button.setAttribute('aria-expanded',String(expanded));
        content.hidden=!expanded;
      };
      syncSection('groupExerciseToggle','groupExerciseContent',groupPending);
      syncSection('individualExerciseToggle','individualExerciseContent',individualPending);
      const oldGroupDays=new Map();
      groupItems.filter(isGroupArchived).forEach(item=>{
        const day=tehranDateKey(item.created_at);if(!oldGroupDays.has(day))oldGroupDays.set(day,[]);oldGroupDays.get(day).push(item);
      });
      const archivedGroupCount=groupItems.filter(isGroupArchived).length;
      const openGroupArchiveDays=new Set(Array.from(groupList?.querySelectorAll('.group-exercise-archive-day[open]')||[]).map(node=>node.dataset.groupDay||''));
      const groupArchiveMarkup=Array.from(oldGroupDays.entries()).sort((a,b)=>b[0].localeCompare(a[0])).map(([day,rows])=>
        '<details class="group-exercise-archive-day" data-group-day="'+esc(day)+'"'+(openGroupArchiveDays.has(day)?' open':'')+'><summary>'+esc(tehranDayLabel(rows[0].created_at))+' <span>'+rows.length.toLocaleString('fa-IR')+' تمرین</span></summary>'+groupExerciseDayMarkup(rows)+'</details>'
      ).join('');
      if(groupList){
        groupList.innerHTML=(todayGroupItems.length?'<div class="group-exercise-today">'+groupExerciseDayMarkup(todayGroupItems)+'</div>':'')+groupArchiveMarkup;
      }
      groupBox?.classList.toggle('hide',groupItems.length===0);
      individualBox?.classList.toggle('hide',items.length===0&&!activeTrainingReport?.configured);
      panel.classList.toggle('hide',items.length===0&&groupItems.length===0&&!activeTrainingReport?.configured);
      list.dataset.loaded='1';if(feedback)feedback.textContent='';
      if(!panel.dataset.bound){
        panel.dataset.bound='1';
        panel.addEventListener('change',async e=>{
          const groupInput=e.target.closest('input[data-group-exercise-id]');
          if(groupInput){
            const id=groupInput.dataset.groupExerciseId,completed=groupInput.checked;groupInput.disabled=true;
            try{
              const {data,error}=await client.rpc('set_student_group_exercise_completion',{p_code:shortCode,p_exercise_id:id,p_completed:completed});
              if(error)throw error;if(data!==true)throw new Error('ثبت وضعیت تمرین گروهی انجام نشد.');
              if(feedback)feedback.textContent=completed?'آفرین! انجام تمرین گروهی ثبت شد 💪':'وضعیت تمرین گروهی به‌روزرسانی شد.';
              if(completed){
                const title=groupInput.closest('.group-exercise-card')?.querySelector('.group-exercise-title strong')?.textContent||'تمرین گروهی';
                celebrateExercise(title);
                client.functions.invoke('student-push',{body:{action:'exercise-completed',code:shortCode,exercise_id:id}})
                  .then(({data,error})=>{if(error||!data?.ok)console.warn('GYM20 group exercise notification was not delivered:',error||data?.error||'unknown error');})
                  .catch(err=>console.warn('GYM20 group exercise notification failed:',err));
              }
              await loadStudentExercises(shortCode,token,client,selectedTerm);
            }catch(err){groupInput.checked=!completed;if(feedback)feedback.textContent='ثبت تمرین گروهی انجام نشد؛ دوباره تلاش کن.';console.warn('GYM20 group exercise update failed:',err);}
            finally{groupInput.disabled=false;}
            return;
          }
          const input=e.target.closest('input[data-exercise-id]');if(!input)return;
          const row=input.closest('[data-exercise-row]'),id=input.dataset.exerciseId,completed=input.checked;
          input.disabled=true;row.classList.toggle('completed',completed);
          const mark=row.querySelector('.exercise-checkmark');if(mark)mark.textContent=completed?'✓':'';
          syncIndividualExerciseProgress();
          feedback.textContent=completed?'در حال ثبت انجام تمرین…':'در حال به‌روزرسانی…';
          try{
            const updateResult=shortCode
              ?await client.rpc('set_student_exercise_completion',{p_code:shortCode,p_exercise_id:id,p_completed:completed})
              :await client.schema('gym20').rpc('set_student_exercise_completion_by_token',{p_token:token,p_exercise_id:id,p_completed:completed});
            const {data,error}=updateResult;
            if(error)throw error;
            if(data!==true)throw new Error('ثبت وضعیت تمرین انجام نشد.');
            feedback.textContent=completed?'آفرین! تمرینت ثبت شد 💪':'وضعیت تمرین به‌روزرسانی شد.';
            if(completed){
              const exerciseTitle=row.querySelector('.exercise-title')?.textContent||'تمرین';
              celebrateExercise(exerciseTitle);
              if(shortCode){
                client.functions.invoke('student-push',{body:{action:'exercise-completed',code:shortCode,exercise_id:id}})
                  .then(({data,error})=>{if(error||!data?.ok)console.warn('GYM20 admin exercise notification was not delivered:',error||data?.error||'unknown error');})
                  .catch(err=>console.warn('GYM20 admin exercise notification failed:',err));
              }
            }
            await loadStudentExercises(shortCode,token,client,selectedTerm);
          }catch(err){
            input.checked=!completed;row.classList.toggle('completed',!completed);
            if(mark)mark.textContent=!completed?'✓':'';
            syncIndividualExerciseProgress();
            feedback.textContent='ثبت تغییر انجام نشد؛ دوباره تلاش کن.';
            console.warn('GYM20 exercise update failed:',err);
          }finally{input.disabled=false;}
        });
      }
    }catch(err){
      if(loadSequence!==studentExerciseLoadSequence)return;
      panel.classList.remove('hide');
      if(list.dataset.loaded!=='1')list.innerHTML='<div class="empty">در حال تلاش دوباره برای دریافت تمرین‌ها…</div>';
      feedback.textContent='اتصال موقتاً برقرار نشد؛ دریافت تمرین‌ها دوباره تلاش می‌شود.';
      console.warn('GYM20 exercise load failed:',{message:err?.message||String(err),code:err?.code||null,details:err?.details||null,hint:err?.hint||null,status:err?.status||null});
    }
  }
  async function init(){
    const bindExerciseToggle=(buttonId,contentId)=>{
      const button=$(buttonId),content=$(contentId);
      if(!button||!content||button.dataset.bound)return;
      button.dataset.bound='1';
      button.addEventListener('click',()=>{
        const expanded=button.getAttribute('aria-expanded')==='true';
        if(expanded){
          button.dataset.manualOpenUntil='0';
          button.setAttribute('aria-expanded','false');
          content.hidden=true;
          return;
        }
        const until=Date.now()+60000;
        button.dataset.manualOpenUntil=String(until);
        button.setAttribute('aria-expanded','true');
        content.hidden=false;
        window.setTimeout(()=>{
          if(Number(button.dataset.manualOpenUntil||0)!==until)return;
          button.dataset.manualOpenUntil='0';
          const pending=Number(button.dataset.pendingCount||0);
          const shouldStayOpen=pending>0;
          button.setAttribute('aria-expanded',String(shouldStayOpen));
          content.hidden=!shouldStayOpen;
        },60000);
      });
    };
    bindExerciseToggle('groupExerciseToggle','groupExerciseContent');
    bindExerciseToggle('individualExerciseToggle','individualExerciseContent');
    const params=new URLSearchParams(location.search);
    const token=params.get('t');
    const pathCode=(location.pathname.match(/\/s\/([0-9a-f]{12})\/?$/i)||[])[1]||'';
    let shortCode=pathCode||params.get('c')||'';
    try{
      if(/^[0-9a-f]{12}$/i.test(shortCode)){
        shortCode=shortCode.toLowerCase();
        localStorage.setItem('gym20_student_launch_code',shortCode);
      }else{
        const savedCode=localStorage.getItem('gym20_student_launch_code')||'';
        if(/^[0-9a-f]{12}$/i.test(savedCode))shortCode=savedCode.toLowerCase();
      }
    }catch(_){}
    viewStorageKey='gym20-session-view-'+(shortCode||'token');
    try{const saved=localStorage.getItem(viewStorageKey);if(['grid','list'].includes(saved))activeView=saved;}catch(_){}
    if((!token||!/^[0-9a-f]{64}$/.test(token))&&(!shortCode||!/^[0-9a-f]{12}$/.test(shortCode))){$('studentName').textContent='لینک معتبر نیست یا ناقص است.';$('schedule').textContent='لطفاً لینک اختصاصی را از مربی دریافت کنید.';return;}
    const cacheKey='gym20-student-schedule-v1-'+(shortCode||('token-'+token.slice(0,16)));
    let cachedData=null,hasRenderedData=false,pushStarted=false,pickerReady=false;
    try{
      const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');
      if(cached&&cached.student&&Array.isArray(cached.terms))cachedData=cached;
    }catch(_){}
    try{
      const client=createStudentClient();
      const getSchedule=async()=>{
        const result=shortCode
          ?await client.rpc('get_student_public_schedule_by_code',{p_code:shortCode})
          :await client.schema('gym20').rpc('get_student_public_schedule',{p_token:token});
        if(result.error)throw result.error;
        if(!result.data||!result.data.student)throw Error('لینک برنامه معتبر نیست یا غیرفعال شده است.');
        return result.data;
      };
      let exerciseRefreshInFlight=false;
      const refreshStudentExercises=async()=>{
        if(exerciseRefreshInFlight||document.visibilityState==='hidden')return;
        exerciseRefreshInFlight=true;
        try{await loadStudentExercises(shortCode,token,client,terms.find(term=>String(term.id)===String($('termSelect')?.value||''))||null);}
        finally{exerciseRefreshInFlight=false;}
      };
      refreshTrainingReportData=refreshStudentExercises;
      // Exercise loading starts after the schedule has selected the active term.
      // This avoids an initial request with no term ID, which used to delay individual tasks.
      const updateTermOptions=(selectedId)=>{
        const select=$('termSelect');
        const orderedTerms=[...terms].sort((a,b)=>{const aDate=Date.parse(a.start_date||'');const bDate=Date.parse(b.start_date||'');return Number.isFinite(aDate)&&Number.isFinite(bDate)?aDate-bDate:0;});
        select.innerHTML=orderedTerms.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.term_name)+'</option>').join('');
        select.value=terms.some(t=>String(t.id)===String(selectedId))?selectedId:terms[0].id;
        select._gym20RenderWheel?.();
      };
      const applyScheduleData=(data)=>{
        if(!data||!data.student)throw Error('اطلاعات برنامه معتبر نیست.');
        $('studentName').textContent='هنرجو: '+data.student.full_name;
        if(shortCode&&!pushStarted){pushStarted=true;setupPush(shortCode,client);}

        const selectedId=$('termSelect')?.value||terms[0]?.id;
        terms=Array.isArray(data.terms)?data.terms:[];
        if(!terms.length){
          $('termPanel').classList.add('hide');
          $('schedule').textContent='هنوز برنامه‌ای برای شما منتشر نشده است.';
          hasRenderedData=true;
          return;
        }
        $('termPanel').classList.remove('hide');
        updateTermOptions(selectedId);
        if(!pickerReady){
          enhanceTermPicker($('termSelect'));
          $('termSelect').addEventListener('change',e=>{trainingReportMode='term';showTerm(e.target.value);refreshStudentExercises();});
          pickerReady=true;
        }
        showTerm($('termSelect').value||terms[0].id);
        refreshStudentExercises();
        hasRenderedData=true;
      };
      let lastAppliedScheduleSnapshot='';
      const applyScheduleIfChanged=(data)=>{
        const snapshot=JSON.stringify(data);
        if(snapshot===lastAppliedScheduleSnapshot)return false;
        applyScheduleData(data);
        lastAppliedScheduleSnapshot=snapshot;
        return true;
      };
      // Show the last successfully loaded schedule immediately, then refresh it from the server.
      if(cachedData){
        try{applyScheduleIfChanged(cachedData);}catch(cacheError){console.warn('GYM20 cached schedule could not be rendered:',cacheError);}
      }
      const data=await getSchedule();
      try{localStorage.setItem(cacheKey,JSON.stringify(data));}catch(_){}
      applyScheduleData(data);
      // Start periodic exercise refresh only after the active term is available.
      // Keep the student exercise card close to real time without requiring a page reload.
      window.setInterval(refreshStudentExercises,5000);
      // While the performance report is open, check for changes more frequently.
      // loadStudentExercises updates the existing dialog in place, without a page reload.
      window.setInterval(()=>{if($('g20TrainingReport'))refreshStudentExercises();},2500);
      document.addEventListener('visibilitychange',()=>{
        if(document.visibilityState==='visible')refreshStudentExercises();
      });

      let refreshInFlight=false,lastRefreshAt=Date.now();
      const refreshPublishedSchedule=async(force=false)=>{
        if(refreshInFlight||document.visibilityState==='hidden')return;
        if(!force&&Date.now()-lastRefreshAt<4000)return;
        refreshInFlight=true;
        try{
          const fresh=await getSchedule();
          try{localStorage.setItem(cacheKey,JSON.stringify(fresh));}catch(_){}
          applyScheduleIfChanged(fresh);
          lastRefreshAt=Date.now();
        }catch(err){console.warn('GYM20 student schedule live refresh failed:',err);}
        finally{refreshInFlight=false;}
      };
      // Keep the published schedule and exercises close to real time without requiring a manual reload.
      window.setInterval(()=>refreshPublishedSchedule(false),15000)
      document.addEventListener('visibilitychange',()=>{
        if(document.visibilityState==='visible'){
          refreshPublishedSchedule(true);
          refreshStudentExercises();
        }
      });
      window.addEventListener('focus',()=>{
        refreshPublishedSchedule(true);
        refreshStudentExercises();
      });
      window.addEventListener('pageshow',()=>{
        refreshPublishedSchedule(true);
        refreshStudentExercises();
      });
    }catch(e){
      console.error(e);
      if(!hasRenderedData){
        $('studentName').textContent='دریافت برنامه با خطا مواجه شد.';
        $('schedule').textContent='بارگذاری برنامه ناموفق بود. لطفاً صفحه را دوباره باز کنید؛ اگر مشکل ادامه داشت به مربی اطلاع دهید.';
      }
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();