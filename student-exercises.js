(() => {
  'use strict';
  window.gym20ExerciseModuleMounted = false;
  window.gym20ExerciseModuleError = '';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function canonicalExerciseMovement(rawMovement){
    const clean=String(rawMovement??'').normalize('NFKC').trim();
    const key=clean.toLocaleLowerCase().replace(/[\s\p{P}\p{S}_-]/gu,'');
    const aliases={
      elbowlever:'Elbow Lever Full',elbowleverfull:'Elbow Lever Full',
      elbowleverstraddle:'Elbow Lever Straddle',straddleelbowlever:'Elbow Lever Straddle',
      handstandpresswithjump:'Handstand Jump Press',handstandjumppress:'Handstand Jump Press',
      parallelbarhandstand:'Handstand on Parallettes',handstandonparallettes:'Handstand on Parallettes',
      windmill:'Windmill',windmills:'Windmill',abs:'ABS',
      bridge:'Back Bridge',backbridge:'Back Bridge',backbridgepushup:'Back Bridge Push-Up',
      handstandspushup:'Handstand Push-Up',pullupend:'Pull-Up',pushupend:'Push-Up',
      supermanextensions:'Superman / Prone Back Extension'
    };
    return aliases[key]||clean;
  }
  function formatCatalogExerciseTitle(movement,repsValue,secondsValue){
    const normalize=value=>String(value??'').replace(/[۰-۹٠-٩]/g,ch=>{const fa='۰۱۲۳۴۵۶۷۸۹',ar='٠١٢٣٤٥٦٧٨٩';return String(fa.indexOf(ch)>=0?fa.indexOf(ch):ar.indexOf(ch));}).replace(/[^0-9]/g,'').slice(0,4);
    const reps=normalize(repsValue),seconds=normalize(secondsValue);
    const cleanMovement=formatExerciseTitle(String(movement??'').trim(),'input')||'تمرین';
    if(reps&&seconds)return '[G20V2] Reps '+Number(reps)+' - Sec '+Number(seconds)+' '+cleanMovement;
    return formatExerciseTitle(cleanMovement+(reps?' — '+reps+' Reps':'')+(seconds?' — '+seconds+' Sec':''),'storage');
  }
  function formatExerciseTitle(rawTitle, mode='display'){
    const normalizeDigits=value=>String(value??'').replace(/[۰-۹٠-٩]/g,ch=>{const fa='۰۱۲۳۴۵۶۷۸۹',ar='٠١٢٣٤٥٦٧٨٩';return String(fa.indexOf(ch)>=0?fa.indexOf(ch):ar.indexOf(ch));});
    const raw=String(rawTitle??'');
    const isV2=/^\s*\[G20V2\]\s*/i.test(raw);
    let text=normalizeDigits(raw.replace(/^\s*\[G20V2\]\s*/i,'')).replace(/[–—]/g,' ').replace(/\s+/g,' ').trim();
    let reps='',seconds='';
    const setReps=value=>{if(!reps&&Number(value)>0)reps=String(Number(value));};
    const setSeconds=value=>{if(!seconds&&Number(value)>0)seconds=String(Number(value));};
    const take=(pattern,assign)=>{text=text.replace(pattern,(_,value)=>{assign(value);return ' ';});};
    take(/هر\s*تکرار\s*(\d+(?:\.\d+)?)\s*(?:ثانیه‌ای|ثانیه|secs?|seconds?)/gi,setSeconds);
    take(/(?<![0-9])(?:reps?|repetitions?)\s*[:：= -]?\s*(\d+(?:\.\d+)?)/gi,setReps);
    take(/(\d+(?:\.\d+)?)\s*(?:reps?|repetitions?)(?![a-z])/gi,setReps);
    take(/(?:تکرار|بار)\s*[:：= -]?\s*(\d+(?:\.\d+)?)/g,setReps);
    take(/(\d+(?:\.\d+)?)\s*(?:تکرار|بار)/g,setReps);
    take(/(?<![0-9])(?:secs?|seconds?)\s*[:：= -]?\s*(\d+(?:\.\d+)?)/gi,setSeconds);
    take(/(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)(?![a-z])/gi,setSeconds);
    take(/(?:ثانیه‌ای|ثانیه)\s*[:：= -]?\s*(\d+(?:\.\d+)?)/g,setSeconds);
    take(/(\d+(?:\.\d+)?)\s*(?:ثانیه‌ای|ثانیه)/g,setSeconds);
    take(/\b(?:mins?|minutes?)\s*[:：= -]?\s*(\d+(?:\.\d+)?)/gi,value=>setSeconds(Number(value)*60));
    take(/(\d+(?:\.\d+)?)\s*(?:mins?|minutes?)(?![a-z])/gi,value=>setSeconds(Number(value)*60));
    take(/دقیقه\s*[:：= -]?\s*(\d+(?:\.\d+)?)/g,value=>setSeconds(Number(value)*60));
    take(/(\d+(?:\.\d+)?)\s*دقیقه/g,value=>setSeconds(Number(value)*60));
    text=text.replace(/\b(?:each|every|per|hold|reps?|repetitions?|secs?|seconds?|mins?|minutes?)\b|هر|به\s*مدت|تکرار|بار|ثانیه‌ای|ثانیه|دقیقه/g,' ');
    text=text.replace(/\s+/g,' ').trim();
    if(!reps&&!seconds){
      const trailing=text.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*$/);
      if(trailing){setReps(trailing[1]);text=text.slice(0,trailing.index).trim();}
    }
    const movement=canonicalExerciseMovement(text.replace(/[|,:;()[\]{}]+/g,' ').replace(/\s+/g,' ').replace(/^[\s\-–—]+|[\s\-–—]+$/g,'').trim()||'تمرین');
    // Preserve the labeled order: Reps always means repetitions and Sec always means seconds.
    if(reps&&seconds){
      if(mode==='storage')return '[G20V2] Reps '+reps+' - Sec '+seconds+' '+movement;
      return 'Reps '+reps+' - Sec '+seconds+' '+movement;
    }
    return (reps?'Reps '+reps+' ':'')+(seconds?'Sec '+seconds+' ':'')+movement;
  }
  function highlightExerciseTitle(rawTitle){
    const source=String(rawTitle??'').trim();
    const parsed=source.match(/^(?:Reps\s+(\d+(?:\.\d+)?)\s*)?(?:(?:-\s*)?Sec\s+(\d+(?:\.\d+)?)\s*)?(.*)$/i);
    if(!parsed)return esc(source);
    let reps=parsed[1]||'',seconds=parsed[2]||'';const movement=(parsed[3]||'').trim();
    // formatExerciseTitle already normalizes the legacy paired values; do not swap them again here.
    const metric=(unit,value)=>'<span class="gym20-ex-admin-metric"><span class="gym20-ex-admin-unit">'+unit+'&nbsp;</span><b class="gym20-ex-admin-number">'+esc(value)+'</b></span>';
    const parts=[];
    if(reps)parts.push(metric('Reps',reps));
    if(seconds)parts.push(metric('Sec',seconds));
    const metrics=parts.length?'<span class="gym20-ex-admin-metrics">'+parts.join('<span class="gym20-ex-admin-separator">&nbsp;-&nbsp;</span>')+'</span>':'';
    return metrics+(movement?'<span class="gym20-ex-admin-movement">&nbsp;'+esc(movement)+'</span>':'');
  }
  let students = [];
  let studentTerms = [];
  let currentStudentId = '';
  let currentTermId = '';
  let mounted = false;
  let groupManagerLoaded = false;
  let selectedGroupId = '';
  let groupMembers = [];
  let selectionRevision = 0;
  let CUSTOM_EXERCISE_CATALOG = [];
  const EXERCISE_CATALOG = [["Arms","Chin-Up",0],["Arms","Close-Grip Chin-Up",0],["Arms","Commando Pull-Up",0],["Arms","Ring Biceps Curl",0],["Arms","Underhand Row",0],["Arms","Dip",0],["Arms","Bench Dip",0],["Arms","Diamond Push-Up",0],["Arms","Bodyweight Triceps Extension",0],["Arms","Tiger Bend Push-Up",0],["Chest & Shoulders","Push-Up",0],["Chest & Shoulders","Wide-Grip Push-Up",0],["Chest & Shoulders","Decline Push-Up",0],["Chest & Shoulders","Pike Push-Up",0],["Chest & Shoulders","Handstand",1],["Chest & Shoulders","Handstand Push-Up",0],["Chest & Shoulders","Planche",1],["Chest & Shoulders","Tuck Planche",1],["Chest & Shoulders","Planche Lean",1],["Chest & Shoulders","Elbow Lever Full",1],["Chest & Shoulders","Elbow Lever Straddle",1],["Chest & Shoulders","One-Arm Handstand",1],["Chest & Shoulders","Handstand on Parallettes",1],["Chest & Shoulders","Handstand Walk",0],["Chest & Shoulders","Single-Leg Handstand Press",0],["Chest & Shoulders","Handstand Jump Press",0],["Chest & Shoulders","Tuck Planche Push-Up",0],["Back","Pull-Up",0],["Back","Wide-Grip Pull-Up",0],["Back","Neutral-Grip Pull-Up",0],["Back","Explosive Pull-Up",0],["Back","Scapular Pull-Up",0],["Back","Australian Pull-Up",0],["Back","Muscle-Up",0],["Back","Front Lever",1],["Back","Tuck Front Lever",1],["Back","Superman / Prone Back Extension",0],["Back","Back Bridge",1],["Back","Back Bridge Push-Up",0],["Back","Backbend Kickover",0],["Abs & Core","Forearm Plank",1],["Abs & Core","High Plank",1],["Abs & Core","Side Plank",1],["Abs & Core","Hollow Body Hold",1],["Abs & Core","Straight-Leg Sit-Up",0],["Abs & Core","Bent-Knee Sit-Up",0],["Abs & Core","Lying Leg Raise",0],["Abs & Core","Toes to Bar",0],["Abs & Core","L-Sit",1],["Abs & Core","V-Sit",1],["Abs & Core","ABS",0],["Abs & Core","Partner Stomach Stand",1],["Legs & Glutes","Squat",0],["Legs & Glutes","Jump Squat",0],["Legs & Glutes","Pistol Squat",0],["Legs & Glutes","Assisted Pistol Squat",0],["Legs & Glutes","Reverse Lunge",0],["Legs & Glutes","Walking Lunge",0],["Legs & Glutes","Bulgarian Split Squat",0],["Legs & Glutes","Glute Bridge",0],["Legs & Glutes","Calf Raise",0],["Legs & Glutes","Deep Squat",0],["Dance","Windmill",0],["Dance","Shuffle Dance",1],["Martial Arts","Nunchaku",0],["Martial Arts","Katana",0],["Martial Arts","Bo",0]];
  const EXERCISE_PERSIAN_NAMES = {
    'Chin-Up':'بارفیکس دست برعکس','Close-Grip Chin-Up':'بارفیکس دست جمع برعکس','Commando Pull-Up':'بارفیکس کماندویی','Ring Biceps Curl':'جلو بازو با حلقه','Underhand Row':'زیربغل قایقی دست برعکس','Dip':'پارالل','Bench Dip':'دیپ روی نیمکت','Diamond Push-Up':'شنا الماسی','Bodyweight Triceps Extension':'پشت بازو با وزن بدن','Tiger Bend Push-Up':'شنا تایگر بند',
    'Push-Up':'شنا','Wide-Grip Push-Up':'شنا دست باز','Decline Push-Up':'شنا پا بالا','Pike Push-Up':'شنا پایک','Handstand':'تعادل روی دست','Handstand Push-Up':'شنا روی دست','Planche':'پلنچ','Tuck Planche':'پلنچ جمع','Planche Lean':'خم‌شدن به جلو در حالت پلنچ','Elbow Lever Full':'اهرم آرنج کامل','Elbow Lever Straddle':'اهرم آرنج باز',
    'Pull-Up':'بارفیکس','Wide-Grip Pull-Up':'بارفیکس دست باز','Neutral-Grip Pull-Up':'بارفیکس دست موازی','Explosive Pull-Up':'بارفیکس انفجاری','Scapular Pull-Up':'جمع‌کردن کتف در بارفیکس','Australian Pull-Up':'بارفیکس استرالیایی','Muscle-Up':'ماسل‌آپ','Front Lever':'فرانت لور (اهرم افقی جلو)','Tuck Front Lever':'فرانت لور جمع','Superman / Prone Back Extension':'سوپرمن / بازکردن پشت در حالت دمر',
    'Forearm Plank':'پلانک ساعد','High Plank':'پلانک دست صاف','Side Plank':'پلانک پهلو','Hollow Body Hold':'نگه‌داشتن بدن قایقی','Straight-Leg Sit-Up':'درازونشست پا صاف','Bent-Knee Sit-Up':'درازونشست زانو خم','Lying Leg Raise':'بالا آوردن پا در حالت خوابیده','Toes to Bar':'بالا آوردن پنجه پا تا میله','L-Sit':'ال‌سیت','V-Sit':'وی‌سیت',
    'Squat':'اسکوات','Jump Squat':'اسکوات پرشی','Pistol Squat':'اسکوات تک‌پا','Assisted Pistol Squat':'اسکوات تک‌پا کمکی','Reverse Lunge':'لانج معکوس','Walking Lunge':'لانج راه‌رفتنی','Bulgarian Split Squat':'اسکوات بلغاری','Glute Bridge':'پل باسن','Calf Raise':'ساق پا ایستاده','Deep Squat':'اسکوات عمیق','One-Arm Handstand':'تعادل روی یک دست','Handstand on Parallettes':'تعادل روی دست با پارالل','Handstand Walk':'راه‌رفتن روی دست','Single-Leg Handstand Press':'پرس هندستند تک‌پا','Handstand Jump Press':'پرس هندستند پرشی','Tuck Planche Push-Up':'شنا پلنچ جمع','Back Bridge':'پل پشت','Back Bridge Push-Up':'شنا در پل پشت','Backbend Kickover':'کیک‌اور از پل','ABS':'درازونشست','Partner Stomach Stand':'ایستادن دونفره روی شکم','Windmill':'ویندمیل بریک‌دنس','Shuffle Dance':'شافل دنس','Nunchaku':'نانچیکو','Katana':'کاتانا','Bo':'چوب بو'
  };
  function buildExerciseCatalogMarkup() {
    const categoryNames = {'Arms':'دست و بازو','Chest & Shoulders':'سینه و سرشانه','Back':'پشت و زیربغل','Abs & Core':'شکم و میان‌تنه','Legs & Glutes':'پا و باسن','Dance':'دنس','Martial Arts':'رزمی'};
    let currentCategory = '';
    const categoryOrder=['Arms','Chest & Shoulders','Back','Abs & Core','Legs & Glutes','Dance','Martial Arts'];
    const catalogItems=[...EXERCISE_CATALOG,...CUSTOM_EXERCISE_CATALOG]
      .map((item,index)=>({item,index}))
      .sort((a,b)=>{
        const aCategory=categoryOrder.indexOf(a.item[0]);
        const bCategory=categoryOrder.indexOf(b.item[0]);
        const aOrder=aCategory<0?categoryOrder.length:aCategory;
        const bOrder=bCategory<0?categoryOrder.length:bCategory;
        return aOrder-bOrder||a.index-b.index;
      })
      .map(entry=>entry.item);
    const rows = catalogItems.map(item => {
      const category=item[0], name=item[1], timeDefault=!!item[2];
      const heading=category!==currentCategory?'<div class="gym20-ex-catalog-category">'+esc(categoryNames[category]||category)+'</div>':'';
      currentCategory=category;
      const persianName=item[3]||EXERCISE_PERSIAN_NAMES[name]||'';
      return heading+'<div class="gym20-ex-catalog-row"><input type="checkbox" data-catalog-exercise value="'+esc(name)+'"><span class="gym20-ex-catalog-name"><span class="gym20-ex-catalog-english">'+esc(name)+'</span><span class="gym20-ex-catalog-persian">'+esc(persianName)+'</span></span><input class="gym20-ex-catalog-value gym20-ex-reps" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Reps" aria-label="Repetitions for '+esc(name)+'"><input class="gym20-ex-catalog-value gym20-ex-hold" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Sec" aria-label="Seconds for '+esc(name)+'"></div>';
    }).join('');
    const categoryOptions=[...new Set([...EXERCISE_CATALOG,...CUSTOM_EXERCISE_CATALOG].map(item=>item[0]))]
      .map(category=>'<option value="'+esc(category)+'">'+esc(categoryNames[category]||category)+'</option>').join('');
    return '<section id="gym20ExerciseCatalog" class="gym20-ex-catalog" aria-label="فهرست حرکات"><div class="gym20-ex-catalog-tools"><button type="button" class="gym20-ex-catalog-add-toggle">＋ افزودن حرکت جدید</button><div class="gym20-ex-catalog-add-form" hidden><select class="gym20-ex-catalog-category" aria-label="دسته حرکت">'+categoryOptions+'<option value="__new__">＋ دسته جدید</option></select><input class="gym20-ex-catalog-new-category" maxlength="50" placeholder="نام دسته جدید" aria-label="نام دسته جدید" hidden><input class="gym20-ex-catalog-new-name" maxlength="70" placeholder="Exercise name (English)" aria-label="نام انگلیسی حرکت"><input class="gym20-ex-catalog-new-fa" maxlength="70" placeholder="نام فارسی (اختیاری)" aria-label="نام فارسی حرکت"><button type="button" class="gym20-ex-catalog-save">ذخیره حرکت</button><small class="gym20-ex-catalog-add-feedback" aria-live="polite"></small></div></div><div class="gym20-ex-catalog-scroll">'+rows+'</div></section>';
  }

  function authContext() {
    let authorized = false, client = null;
    try { if (typeof gym20OwnerAuthorized !== 'undefined') authorized = !!gym20OwnerAuthorized; } catch (_) {}
    try { if (typeof gym20AdminClient !== 'undefined') client = gym20AdminClient; } catch (_) {}
    authorized = authorized || !!window.gym20OwnerAuthorized;
    client = client || window.gym20AdminClient || null;
    return {authorized, client};
  }
  function db() {
    const auth = authContext();
    if (!auth.authorized || !auth.client) throw new Error('ابتدا با حساب مدیر وارد شوید.');
    return auth.client.schema('gym20');
  }
  function say(message, error = false) {
    const el = $('gym20ExerciseFeedback');
    if (!el) return;
    el.textContent = message || '';
    el.style.color = error ? '#e47777' : '#55c58a';
  }
  function tehranDateKey(value) {
    if (!value) return '';
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return parts.year + '-' + parts.month + '-' + parts.day;
  }
  function tehranJalaliMonthKey(value) {
    if (!value) return '';
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {timeZone:'Asia/Tehran',year:'numeric',month:'2-digit'}).formatToParts(new Date(value)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return parts.year + '/' + parts.month;
  }
  function tehranDayLabel(value) {
    const date = new Date(value);
    const weekday = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {timeZone:'Asia/Tehran',weekday:'long'}).format(date);
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return weekday + ' - ' + parts.year + '/' + parts.month + '/' + parts.day;
  }
  function formatCompletedAt(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    try {
      const day = tehranDayLabel(date);
      const time = new Intl.DateTimeFormat('fa-IR', {timeZone:'Asia/Tehran',hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).format(date);
      return {day, time};
    } catch (_) { return {day:date.toLocaleDateString('fa-IR'), time:date.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})}; }
  }
  function getIntegratedStudentContext() {
    const context=window.gym20SelectedStudentContext||{};
    const selectedNode=$('stStudentSelected');
    if(!selectedNode)return {...context,studentId:String(context.studentId||''),pending:false};
    const domStudentId=String(selectedNode.dataset.studentId||'');
    const contextStudentId=String(context.studentId||'');
    const pending=!!domStudentId&&domStudentId!==contextStudentId;
    return {...context,studentId:domStudentId,pending,termId:pending?'':String(context.termId||''),terms:pending?null:context.terms};
  }
  function ensureExerciseStudentOption(select,studentId,studentName='') {
    if(!select||!studentId)return;
    if(!Array.from(select.options).some(option=>String(option.value)===String(studentId))){
      const context=getIntegratedStudentContext();
      const label=String(studentName||context.studentName||$('stStudentSelected')?.textContent||'هنرجوی انتخاب‌شده').trim();
      select.add(new Option(label,studentId));
    }
    select.value=String(studentId);
  }
  function renderExerciseStudentOptions(select) {
    const context=getIntegratedStudentContext();
    const selected=context.studentId||currentStudentId||select.value;
    const options=students.slice();
    if(selected&&!options.some(s=>String(s.id)===String(selected))){
      options.unshift({id:selected,full_name:context.studentName||'هنرجوی انتخاب‌شده',is_active:true});
    }
    select.innerHTML = '<option value="">انتخاب هنرجو…</option>' + options.map(s =>
      '<option value="' + esc(s.id) + '">' + esc(s.full_name) + (s.is_active ? '' : ' · غیرفعال') + '</option>'
    ).join('');
    if(selected){currentStudentId=String(selected);select.value=currentStudentId;}
    else if (options.length === 1) { currentStudentId = String(options[0].id); select.value = currentStudentId; }
    else {currentStudentId='';select.value = '';}
  }
  async function loadExerciseStudents() {
    const select = $('gym20ExerciseStudentSelect');
    if (!select) return;
    select.innerHTML = '<option value="">در حال دریافت فهرست هنرجویان…</option>';
    try {
      const {data, error} = await db().from('students').select('id,full_name,is_active').order('full_name');
      if (error) throw error;
      students = Array.isArray(data) ? data : [];
      if (!students.length && Array.isArray(window.gym20Students) && window.gym20Students.length) students = window.gym20Students;
      renderExerciseStudentOptions(select);
      if (groupManagerLoaded) renderGroupStudentChecklist(groupMembers.map(x=>x.student_id));
      // Student selection is hydrated once by syncCurrentStudentContext() after this
      // list request resolves. Loading terms here as well caused overlapping requests
      // with the integrated student-selected event and could leave the list stale.
      if (!select.value) {
        currentStudentId = '';
        currentTermId = '';
        $('gym20ExerciseList').innerHTML = '';
        say('');
      }
    } catch (e) {
      students = Array.isArray(window.gym20Students) ? window.gym20Students : [];
      if (students.length) {
        renderExerciseStudentOptions(select);
        say('فهرست هنرجویان از پرونده‌های مدیریت دریافت شد.');
      } else {
        select.innerHTML = '<option value="">دریافت فهرست هنرجویان ناموفق بود</option>';
        say(e.message || 'دریافت فهرست هنرجویان ناموفق بود.', true);
      }
    }
  }
  function syncIndividualExerciseCardVisibility(studentId) {
    const card=$('gym20ExerciseIndividualToggle')?.closest('.gym20-exercise-individual-card');
    const panel=$('gym20ExerciseIndividualPanel'),toggle=$('gym20ExerciseIndividualToggle');
    const hasStudent=!!String(studentId||'');
    if(card)card.hidden=!hasStudent;
    if(!hasStudent&&panel){
      panel.hidden=true;
      if(toggle){toggle.setAttribute('aria-expanded','false');const chevron=toggle.querySelector('.gym20-exercise-panel-chevron');if(chevron)chevron.textContent='⌄';}
    }
  }
  function syncGroupExerciseCardVisibility(studentId) {
    const groupCard=$('gym20ExerciseGroupToggle')?.closest('.gym20-exercise-group-card');
    const groupPanel=$('gym20ExerciseGroupPanel'),groupToggle=$('gym20ExerciseGroupToggle');
    const hasStudent=!!String(studentId||'');
    if(groupCard)groupCard.hidden=hasStudent;
    if(hasStudent&&groupPanel){groupPanel.hidden=true;if(groupToggle)groupToggle.setAttribute('aria-expanded','false');}
  }

  async function syncIntegratedStudent(detail={}) {
    const select=$('gym20ExerciseStudentSelect'),termSelect=$('gym20ExerciseTermSelect'),list=$('gym20ExerciseList');
    if(!select||!termSelect||!list)return;
    const studentId=String(detail.studentId||''),termId=String(detail.termId||'');
    syncGroupExerciseCardVisibility(studentId);
    // Reveal the individual entry immediately; term loading is asynchronous.
    syncIndividualExerciseCardVisibility(studentId);
    const revision=++selectionRevision;
    currentStudentId=studentId;
    ensureExerciseStudentOption(select,studentId,detail.studentName);
    if(revision!==selectionRevision)return;
    currentTermId='';
    if(!studentId){
      syncGroupExerciseCardVisibility('');
      select.value='';
      termSelect.innerHTML='<option value="">ابتدا هنرجو را از بخش بالا انتخاب کنید</option>';
      termSelect.disabled=true;list.innerHTML='';say('');
      const individual=$('gym20ExerciseIndividualPanel'),toggle=$('gym20ExerciseIndividualToggle'),card=toggle?.closest('.gym20-exercise-individual-card');
      if(individual)individual.hidden=true;
      if(toggle){toggle.setAttribute('aria-expanded','false');const chevron=toggle.querySelector('.gym20-exercise-panel-chevron');if(chevron)chevron.textContent='⌄';}
      if(card)card.hidden=true;
      return;
    }
    await loadStudentTermsForExercises(studentId,detail.terms);
    if(revision!==selectionRevision)return;
    const hasTopTerm=!!termId&&Array.from(termSelect.options).some(option=>String(option.value)===termId);
    const preferredTerm=hasTopTerm?termId:String(termSelect.value||'');
    termSelect.value=preferredTerm;
    currentTermId=preferredTerm;
    const individual=$('gym20ExerciseIndividualPanel'),toggle=$('gym20ExerciseIndividualToggle'),card=toggle?.closest('.gym20-exercise-individual-card');
    syncIndividualExerciseCardVisibility(studentId);
    if(individual)individual.hidden=true;
    if(toggle){toggle.setAttribute('aria-expanded','false');const chevron=toggle.querySelector('.gym20-exercise-panel-chevron');if(chevron)chevron.textContent='⌄';}
    if(preferredTerm)await loadStudentExercisesAdmin();
    else{list.innerHTML='<p class="hint">برای این هنرجو ترمی ثبت نشده است.</p>';say('');}
  }
  async function syncIntegratedTerm(detail={}) {
    const studentId=String(detail.studentId||''),termId=String(detail.termId||'');
    const select=$('gym20ExerciseStudentSelect'),termSelect=$('gym20ExerciseTermSelect'),list=$('gym20ExerciseList');
    if(!select||!termSelect||!list||!studentId||studentId!==String(select.value||currentStudentId||''))return;
    const revision=++selectionRevision;
    const exists=!!termId&&Array.from(termSelect.options).some(option=>String(option.value)===termId);
    termSelect.value=exists?termId:'';
    currentStudentId=studentId;currentTermId=exists?termId:'';
    if(exists)await loadStudentExercisesAdmin();
    else{list.innerHTML='<p class="hint">ابتدا ترم موردنظر را از بخش بالای صفحه انتخاب کنید.</p>';say('');}
    if(revision!==selectionRevision)return;
  }

  async function loadStudentTermsForExercises(studentId, preloadedTerms=null) {
    const requestedStudentId=String(studentId||'');
    const termSelect = $('gym20ExerciseTermSelect');
    if (!termSelect) return;
    currentTermId = '';
    if (!studentId) {
      termSelect.innerHTML = '<option value="">ابتدا هنرجو را از بخش بالا انتخاب کنید</option>';
      termSelect.disabled = true;
      return;
    }
    termSelect.innerHTML = '<option value="">در حال آماده‌سازی ترم‌ها…</option>';
    termSelect.disabled = true;
    try {
      let terms;
      if(Array.isArray(preloadedTerms)) terms=preloadedTerms;
      else {
        const {data,error} = await db().from('student_terms')
          .select('id,term_name,start_date,end_date,status,created_at')
          .eq('student_id',studentId).order('created_at',{ascending:false});
        if(error) throw error;
        terms=data||[];
      }
      if(String($('gym20ExerciseStudentSelect')?.value||currentStudentId)!==requestedStudentId)return;
      // Use the database row ID as identity: repeated copies of the same row must never create repeated options.
      const uniqueTerms=Array.from(new Map((Array.isArray(terms)?terms:[]).filter(t=>t&&t.id).map(t=>[String(t.id),t])).values());
      termSelect.innerHTML = uniqueTerms.length ? uniqueTerms.map(t =>
        '<option value="'+esc(t.id)+'">'+esc(t.term_name)+(t.status==='active'?' · فعال':'')+'</option>'
      ).join('') : '<option value="">ترمی برای این هنرجو ثبت نشده</option>';
      studentTerms = uniqueTerms;
      const integratedTermId=String($('stTerm')?.value||window.gym20SelectedStudentContext?.termId||'');
      const preferred = uniqueTerms.find(t=>String(t.id)===integratedTermId) || uniqueTerms.find(t=>t.status==='active') || uniqueTerms[0];
      currentTermId = preferred ? String(preferred.id) : '';
      termSelect.value = currentTermId;
      termSelect.disabled = !uniqueTerms.length;
      if(!uniqueTerms.length) say('برای این هنرجو هنوز ترمی ثبت نشده است.',true);
    } catch(e) {
      termSelect.innerHTML = '<option value="">دریافت ترم‌ها ناموفق بود</option>';
      termSelect.disabled = true;
      currentTermId = '';
      say(e.message || 'دریافت ترم‌های هنرجو ناموفق بود.',true);
    }
  }
  async function loadStudentExercisesAdmin() {
    const select = $('gym20ExerciseStudentSelect'), list = $('gym20ExerciseList');
    if (!select || !list) return;
    const context=getIntegratedStudentContext();
    if(context.pending){say('پرونده هنرجو هنوز در حال بارگذاری است…');return;}
    const requestedStudentId=String(context.studentId||select.value||currentStudentId||'');
    if(requestedStudentId)ensureExerciseStudentOption(select,requestedStudentId,context.studentName);
    const contextTermId=String(context.termId||'');
    const termSelect=$('gym20ExerciseTermSelect');
    const integratedTermSelect=$('stTerm');
    // The visible student-term picker is authoritative. The exercise module's
    // legacy selector can otherwise retain a previous term and show its archive.
    const authoritativeTermId=String(integratedTermSelect?.value||contextTermId||'');
    const revision=selectionRevision;
    if(authoritativeTermId&&termSelect&&!Array.from(termSelect.options).some(option=>String(option.value)===authoritativeTermId)){
      await loadStudentTermsForExercises(requestedStudentId,Array.isArray(context.terms)?context.terms:null);
      if(revision!==selectionRevision||String(select.value||'')!==requestedStudentId)return;
    }
    if(authoritativeTermId){
      if(Array.from(termSelect?.options||[]).some(option=>String(option.value)===authoritativeTermId))termSelect.value=authoritativeTermId;
      else{
        currentTermId='';
        list.innerHTML='<p class="hint">ترم انتخاب‌شده در فهرست تمرین‌ها پیدا نشد؛ ترم‌ها را دوباره بارگذاری کنید.</p>';
        say('ترم انتخاب‌شده با فهرست تمرین‌ها همگام نیست.',true);
        return;
      }
    }else if(contextTermId&&Array.from(termSelect?.options||[]).some(option=>String(option.value)===contextTermId))termSelect.value=contextTermId;
    const requestedTermId=String(termSelect?.value||'');
    currentStudentId = requestedStudentId;
    if (!currentStudentId) {
      list.innerHTML = '';
      say('');
      return;
    }
    say('در حال دریافت تمرین‌ها…');
    try {
      currentTermId = requestedTermId;
      if (!currentTermId) {
        list.innerHTML = '<p class="hint">برای این هنرجو ترمی وجود ندارد؛ ابتدا ترم او را ایجاد کنید.</p>';
        say('');
        return;
      }
      // Load this student's exercise history once. Current-term metrics stay scoped
      // to the selected term, while the archive is assigned by each exercise's own
      // Tehran Jalali month so cross-month term boundaries cannot hide records.
      const {data, error} = await db().from('student_exercises')
        .select('id,term_id,title,is_completed,completed_at,created_at,sort_order')
        .eq('student_id', currentStudentId).order('sort_order', {ascending:true}).order('created_at', {ascending:true});
      if (error) throw error;
      if(revision!==selectionRevision||String(select.value||'')!==requestedStudentId||String($('gym20ExerciseTermSelect')?.value||'')!==requestedTermId)return;
      const allRows = data || [];
      const rows = allRows.filter(item => String(item.term_id) === requestedTermId);
      const today = tehranDateKey(Date.now());
      const openDays = new Set(Array.from(list.querySelectorAll('details[data-exercise-day][open]')).map(node => node.dataset.exerciseDay || ''));
      // Archive individual exercises as soon as their Tehran calendar date has passed.
      const isArchived = item => {
        const day = tehranDateKey(item.created_at);
        return !!day && day < today;
      };
      const currentRows = rows.filter(item => !isArchived(item));
      currentRows.sort((a,b)=>{const ao=Number(a.sort_order),bo=Number(b.sort_order);return Number.isFinite(ao)&&Number.isFinite(bo)&&ao!==bo?ao-bo:Date.parse(a.created_at||0)-Date.parse(b.created_at||0);});
      // The archive is the student's full history, independent of the selected term.
      // Every past exercise is grouped under its own Tehran-local Jalali month and day.
      const archivedRows = allRows.filter(item => isArchived(item));
      const pendingCount = rows.filter(item => !item.is_completed).length;
      const completedCount = rows.length - pendingCount;
      const renderExercise = (x,index,total,allowMove=false) => {
        const completed = !!x.is_completed, stamp = completed ? formatCompletedAt(x.completed_at) : null;
        const overdue = !completed && !!x.created_at && tehranDateKey(x.created_at) < today;
        const statusClass = completed ? 'is-completed' : overdue ? 'is-overdue' : 'is-pending';
        const statusColor = completed ? '#22c55e' : overdue ? '#ef4444' : '#eab308';
        const statusLabel = completed ? '✓ انجام‌شده' : overdue ? 'انجام‌نشده' : 'در انتظار انجام';
        const titleMarkup=highlightExerciseTitle(formatExerciseTitle(x.title));

        return '<article class="gym20-ex-admin-row" data-exercise-id="'+esc(x.id)+'" data-exercise-sortable="'+(allowMove?'true':'false')+'"><div class="gym20-ex-info"><div style="display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;direction:ltr!important;unicode-bidi:isolate!important;justify-content:flex-start!important;align-items:center!important;gap:5px;min-width:0;width:100%"><span class="gym20-ex-day-number" dir="ltr" style="order:0!important;display:inline-block!important;flex:0 0 auto!important;width:auto!important;direction:ltr!important;unicode-bidi:isolate!important;text-align:left!important;color:#d7c28e;font:800 10px Montserrat,Arial,sans-serif">'+new Intl.NumberFormat('en-US').format(index+1)+'.</span>'+'<strong class="gym20-ex-title" dir="ltr" style="order:1!important;display:inline-block!important;flex:1 1 auto!important;width:auto!important;min-width:0!important;direction:ltr!important;unicode-bidi:isolate!important;text-align:left!important;white-space:normal!important">'+titleMarkup+'</strong>' +
          '</div>' +
          '<span class="gym20-ex-status ' + statusClass + '" data-toggle-exercise="' + esc(x.id) + '" data-completed="' + completed + '" role="button" tabindex="0" aria-label="' + (completed ? 'بازگردانی تمرین' : 'ثبت انجام تمرین') + '" title="' + (completed ? 'بازگردانی' : 'انجام شد') + '">' + statusLabel + '</span>' +
          (stamp ? '<small class="gym20-ex-date">' + esc(stamp.day) + '</small><small class="gym20-ex-time">ساعت ' + esc(stamp.time) + '</small>' : '') +
          '</div><div class="gym20-ex-actions">' +
          (completed ? '<button type="button" class="gym20-ex-restore" data-toggle-exercise="' + esc(x.id) + '" data-completed="true" aria-label="بازگردانی تمرین" title="بازگردانی"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7v5h5"/><path d="M4.5 12a8 8 0 1 0 2.2-5.5L3 12"/></svg></button>' : '') +
          '<button type="button" data-edit-exercise="' + esc(x.id) + '" data-title="' + esc(formatExerciseTitle(x.title)) + '" aria-label="ویرایش تمرین" title="ویرایش تمرین"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button>' +
          '<button type="button" data-delete-exercise="' + esc(x.id) + '" aria-label="حذف تمرین" title="حذف تمرین"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></div></article>';
      };
      // Archive by each exercise's own Jalali month, then by its exact day.
      const monthGroups = new Map();
      archivedRows.forEach(item => {
        const day = tehranDateKey(item.created_at);
        if (!day) return;
        const month = tehranJalaliMonthKey(item.created_at);
        if (!monthGroups.has(month)) monthGroups.set(month, new Map());
        const days = monthGroups.get(month);
        if (!days.has(day)) days.set(day, []);
        days.get(day).push(item);
      });
      const archiveDays = Array.from(monthGroups.values())
        .flatMap(days => Array.from(days.entries()))
        .sort((a,b)=>b[0].localeCompare(a[0]));
      const archiveMarkup = archiveDays.map(([day,items]) => {
        items.sort((a,b)=>{const ao=Number(a.sort_order),bo=Number(b.sort_order);return Number.isFinite(ao)&&Number.isFinite(bo)&&ao!==bo?ao-bo:Date.parse(a.created_at||0)-Date.parse(b.created_at||0);});
        const opened = openDays.has(day) ? ' open' : '';
        const archivedPending = items.filter(item => !item.is_completed).length;
        const pendingLabel = archivedPending
          ? ' <span class="gym20-ex-archive-pending">(' + archivedPending.toLocaleString('fa-IR') + ' تمرین انجام نشده)</span>'
          : '';
        return '<details class="gym20-ex-archive-day" data-exercise-day="' + esc(day) + '"' + opened + '><summary>تمرینات من ـ ' + esc(tehranDayLabel(items[0].created_at)) + pendingLabel + '</summary><div class="gym20-ex-archive-list">' + items.map(renderExercise).join('') + '</div></details>';
      }).join('');
      const completedRatio = rows.length ? Math.max(0, Math.min(100, completedCount / rows.length * 100)) : 0;
      list.innerHTML = rows.length
        ? '<div class="gym20-ex-term-progress" dir="ltr" style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:14px;margin:5px 0 12px;padding:2px 0">' +
          '<div dir="rtl" style="min-width:102px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:3px;text-align:right">' +
          '<strong style="display:block;color:#c7cdd2;font-size:10px;font-weight:900;line-height:1.35">' + rows.length.toLocaleString('fa-IR') + ' · کل تمرین</strong>' +
          '<strong style="display:block;color:#9cff35;font-size:9px;font-weight:900;line-height:1.35;text-shadow:0 0 7px rgba(156,255,53,.38)">✓ انجام‌شده: ' + completedCount.toLocaleString('fa-IR') + '</strong>' +
          '<strong style="display:block;color:#ff1744;font-size:9px;font-weight:900;line-height:1.35;text-shadow:0 0 7px rgba(255,23,68,.5)">● تمرین مانده: ' + pendingCount.toLocaleString('fa-IR') + '</strong>' +
          '</div>' +
          '<svg role="img" aria-label="' + completedCount.toLocaleString('fa-IR') + ' تمرین انجام‌شده، ' + pendingCount.toLocaleString('fa-IR') + ' تمرین مانده" viewBox="0 0 45 45" width="45" height="45" style="flex:0 0 45px;display:block;overflow:visible">' +
          '<defs>' +
          '<linearGradient id="g20ProgressTeal" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0b9f9b"/><stop offset="52%" stop-color="#42ded2"/><stop offset="100%" stop-color="#16b9b2"/></linearGradient>' +
          '<linearGradient id="g20ProgressRed" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#d9475e"/><stop offset="55%" stop-color="#f05b6e"/><stop offset="100%" stop-color="#c83c55"/></linearGradient>' +
          '</defs>' +
          '<circle cx="22.5" cy="22.5" r="19" fill="none" stroke="rgba(150,163,171,.19)" stroke-width="3.25"/>' +
          (pendingCount>0 ? '<circle cx="22.5" cy="22.5" r="19" pathLength="100" fill="none" stroke="url(#g20ProgressRed)" stroke-width="3.25" stroke-linecap="round" stroke-dasharray="' + (100-completedRatio).toFixed(3) + ' 100" stroke-dashoffset="' + (-completedRatio).toFixed(3) + '" transform="rotate(-90 22.5 22.5)"/>' : '') +
          (completedCount>0 ? '<circle cx="22.5" cy="22.5" r="19" pathLength="100" fill="none" stroke="url(#g20ProgressTeal)" stroke-width="3.25" stroke-linecap="round" stroke-dasharray="' + completedRatio.toFixed(3) + ' 100" transform="rotate(-90 22.5 22.5)"/>' : '') +
          '<circle cx="22.5" cy="22.5" r="16.9" fill="none" stroke="rgba(255,255,255,.07)" stroke-width=".45"/>' +
          '</svg>' +
          '</div>' +
          (currentRows.length ? currentRows.map((item,index)=>renderExercise(item,index,currentRows.length,true)).join('') : '<p class="hint">برای امروز تمرین در انتظاری ندارید.</p>') +
          (monthGroups.size ? '<div class="gym20-ex-archive-days">' + archiveMarkup + '</div>' : '')
        : '<p class="hint">برای این هنرجو هنوز تمرینی ثبت نشده است.</p>';
      say('');
    } catch (e) {
      if(revision!==selectionRevision)return;
      list.innerHTML = '<p class="hint">دریافت تمرین‌ها ناموفق بود.</p>';
      say(e.message || 'دریافت تمرین‌ها ناموفق بود.', true);
    }
  }
  async function addExercise() {
    const input=$('gym20ExerciseInput'),button=$('gym20ExerciseAdd'),picker=$('gym20ExerciseCatalog');
    const selectedRows=picker?Array.from(picker.querySelectorAll('[data-catalog-exercise]:checked')).sort((a,b)=>Number(a.dataset.selectionOrder||Number.MAX_SAFE_INTEGER)-Number(b.dataset.selectionOrder||Number.MAX_SAFE_INTEGER)):[];
    const titles=selectedRows.length?selectedRows.map(check=>{
      const row=check.closest('.gym20-ex-catalog-row'),reps=row?.querySelector('.gym20-ex-reps')?.value||'',hold=row?.querySelector('.gym20-ex-hold')?.value||'';
      return formatCatalogExerciseTitle(check.value,reps,hold);
    }):((input?.value||'').trim()?[(input.value||'').trim()]:[]);
    for(let i=0;i<titles.length;i++)if(!/^\\s*\\[G20V2\\]/i.test(titles[i]))titles[i]=formatExerciseTitle(titles[i],'storage');
    const context=getIntegratedStudentContext();
    const selectedStudentId=String(context.studentId||$('gym20ExerciseStudentSelect')?.value||currentStudentId||'');
    if(!selectedStudentId){say('ابتدا هنرجو را از بخش هنرجویان و ترم‌ها انتخاب کنید.',true);$('gym20ExerciseStudentSelect')?.focus();return;}
    if(context.pending){say('پرونده هنرجو هنوز در حال بارگذاری است؛ چند لحظه بعد دوباره تلاش کنید.',true);return;}
    ensureExerciseStudentOption($('gym20ExerciseStudentSelect'),selectedStudentId,context.studentName);
    currentStudentId=selectedStudentId;
    if(!titles.length){say('یک حرکت از فهرست انتخاب کنید یا عنوان تمرین را وارد کنید.',true);input?.focus();return;}
    if(titles.some(title=>title.length>120)){say('عنوان هر تمرین حداکثر ۱۲۰ نویسه باشد.',true);return;}
    button.disabled=true;
    try{
      const termSelect=$('gym20ExerciseTermSelect');
      if(!String(termSelect?.value||currentTermId||''))await loadStudentTermsForExercises(selectedStudentId,Array.isArray(context.terms)?context.terms:null);
      if(context.termId&&Array.from(termSelect?.options||[]).some(option=>String(option.value)===String(context.termId)))termSelect.value=String(context.termId);
      currentTermId=String(termSelect?.value||currentTermId||'');
      if(!currentTermId){say('برای این هنرجو ترم تمرین پیدا نشد؛ ابتدا ترم او را بررسی کنید.',true);return;}
      const rows=titles.map(title=>({student_id:currentStudentId,term_id:currentTermId,title}));
      const {error}=await db().from('student_exercises').insert(rows);
      if(error)throw error;
      if(input)input.value='';
      if(picker)picker.querySelectorAll('[data-catalog-exercise]:checked').forEach(check=>{
        check.checked=false;delete check.dataset.selectionOrder;const row=check.closest('.gym20-ex-catalog-row');
        row?.querySelectorAll('.gym20-ex-catalog-value').forEach(value=>value.value='');row?.classList.remove('is-selected');
      });
      await loadStudentExercisesAdmin();
      say(titles.length>1?titles.length.toLocaleString('fa-IR')+' تمرین با موفقیت اضافه شد ✓':'تمرین با موفقیت اضافه شد ✓');
      try{
        const auth=authContext();
        const {data:pushData,error:pushError}=await auth.client.functions.invoke('student-push-admin',{body:{student_id:currentStudentId,message:titles.length>1?'تمرین‌های جدیدت به برنامه اضافه شد. آماده‌ای؟ 💪':'امروز وقت قوی‌تر شدنه. آماده‌ای؟'}});
        if(pushError)throw pushError;
        if(!pushData?.ok)throw new Error(pushData?.error||'ارسال اعلان انجام نشد.');
        if(Number(pushData.total||0)>0&&Number(pushData.sent||0)>0)say('تمرین ثبت شد ✓ · اعلان به '+Number(pushData.sent).toLocaleString('fa-IR')+' دستگاه ارسال شد.');
        else say('تمرین ثبت شد ✓ · برای این هنرجو دستگاه اعلان فعالی پیدا نشد.',true);
      }catch(pushError){say('تمرین ثبت شد ✓ · ارسال اعلان ناموفق بود: '+(pushError.message||'خطای اعلان'),true);}
    }catch(e){say(e.message||'افزودن تمرین ناموفق بود.',true);}
    finally{button.disabled=false;}
  }
  async function moveExercise(id,direction) {
    if(!currentStudentId||!currentTermId)return;
    const controls=Array.from(($('gym20ExerciseList')||document).querySelectorAll('[data-move-exercise]'));
    controls.forEach(button=>button.disabled=true);
    try{
      const {data,error}=await db().rpc('move_student_exercise',{
        p_student_id:currentStudentId,p_term_id:currentTermId,p_exercise_id:id,p_direction:direction
      });
      if(error)throw error;
      if(data!==true)throw new Error('این تمرین در این جهت قابل جابه‌جایی نیست.');
      await loadStudentExercisesAdmin();
      say('ترتیب تمرین‌ها ذخیره شد ✓');
    }catch(error){
      controls.forEach(button=>button.disabled=false);
      say(error.message||'ذخیره ترتیب تمرین‌ها ناموفق بود.',true);
    }
  }
  async function moveExerciseToPosition(id,targetPosition) {
    if(!currentStudentId||!currentTermId)return;
    const list=$('gym20ExerciseList');
    const controls=Array.from((list||document).querySelectorAll('[data-move-exercise],.gym20-ex-drag-handle'));
    controls.forEach(button=>button.disabled=true);
    try{
      const {data,error}=await db().rpc('move_student_exercise_to_position',{
        p_student_id:currentStudentId,p_term_id:currentTermId,p_exercise_id:id,p_target_position:targetPosition
      });
      if(error)throw error;
      if(data!==true)throw new Error('ذخیره ترتیب جدید انجام نشد.');
      await loadStudentExercisesAdmin();
      say('ترتیب تمرین‌ها ذخیره شد ✓');
    }catch(error){
      await loadStudentExercisesAdmin();
      say(error.message||'ذخیره ترتیب تمرین‌ها ناموفق بود.',true);
    }
  }
  async function toggleExercise(id, completed) {
    if (!currentStudentId) return;
    try {
      const next = !completed;
      const {error} = await db().from('student_exercises').update({
        is_completed:next, completed_at:next ? new Date().toISOString() : null
      }).eq('id',id).eq('student_id',currentStudentId);
      if (error) throw error;
      await loadStudentExercisesAdmin();
      say(next ? 'تمرین انجام‌شده ثبت شد ✓' : 'تمرین به فهرست در انتظار بازگشت.');
    } catch (e) { say(e.message || 'به‌روزرسانی وضعیت تمرین ناموفق بود.', true); }
  }
  async function editExercise(id,currentTitle) {
    if(!currentStudentId||document.getElementById('gym20ExerciseEditOverlay'))return;
    const overlay=document.createElement('div');
    overlay.id='gym20ExerciseEditOverlay';
    overlay.className='gym20-ex-edit-overlay';
    overlay.innerHTML='<section class="gym20-ex-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="gym20ExerciseEditTitle"><div class="gym20-ex-edit-top"><span class="gym20-ex-edit-mark">✎</span><div><strong id="gym20ExerciseEditTitle">ویرایش عنوان تمرین</strong><small>GYM20 · EXERCISE EDITOR</small></div><button type="button" class="gym20-ex-edit-close" data-edit-cancel aria-label="بستن">×</button></div><p class="gym20-ex-edit-hint">عنوان تمرین را اصلاح کن؛ قالب Reps و Sec هنگام ذخیره مرتب می‌شود.</p><label class="gym20-ex-edit-label" for="gym20ExerciseEditInput">عنوان تمرین</label><input id="gym20ExerciseEditInput" class="gym20-ex-edit-input" type="text" maxlength="120" autocomplete="off" spellcheck="false"><div class="gym20-ex-edit-preview"><span>پیش‌نمایش قالب</span><strong id="gym20ExerciseEditPreview"></strong></div><div class="gym20-ex-edit-actions"><button type="button" data-edit-cancel class="gym20-ex-edit-cancel">انصراف</button><button type="button" data-edit-save class="gym20-ex-edit-save">ذخیره تغییرات <span>✓</span></button></div></section>';
    document.body.appendChild(overlay);
    const field=overlay.querySelector('#gym20ExerciseEditInput');
    const preview=overlay.querySelector('#gym20ExerciseEditPreview');
    field.value=String(currentTitle||'');
    const updatePreview=()=>{preview.textContent=formatExerciseTitle(field.value.trim(),'input')||'—';};
    updatePreview();
    const edited=await new Promise(resolve=>{
      let settled=false;
      const finish=value=>{if(settled)return;settled=true;document.removeEventListener('keydown',onKey);overlay.remove();resolve(value);};
      const onKey=event=>{if(event.key==='Escape')finish(null);};
      overlay.addEventListener('click',event=>{if(event.target===overlay||event.target.closest('[data-edit-cancel]'))finish(null);});
      overlay.querySelector('[data-edit-save]').addEventListener('click',()=>finish(field.value));
      field.addEventListener('input',updatePreview);
      document.addEventListener('keydown',onKey);
      requestAnimationFrame(()=>{field.focus();field.select();});
    });
    if(edited===null)return;
    if(!edited.trim()){say('عنوان تمرین نمی‌تواند خالی باشد.',true);return;}
    const title=formatExerciseTitle(edited.trim(),'storage');
    if(title.length>120){say('عنوان تمرین حداکثر ۱۲۰ نویسه باشد.',true);return;}
    try{
      const {error}=await db().from('student_exercises').update({title}).eq('id',id).eq('student_id',currentStudentId);
      if(error)throw error;
      await loadStudentExercisesAdmin();
      say('عنوان تمرین ویرایش شد ✓');
    }catch(e){say(e.message||'ویرایش تمرین ناموفق بود.',true);}
  }
  async function deleteExercise(id) {
    if (!currentStudentId || !confirm('این تمرین از برنامه هنرجو حذف شود؟')) return;
    try {
      const {error} = await db().from('student_exercises').delete().eq('id',id).eq('student_id',currentStudentId);
      if (error) throw error;
      await loadStudentExercisesAdmin();
      say('تمرین حذف شد.');
    } catch (e) { say(e.message || 'حذف تمرین ناموفق بود.', true); }
  }
  function setExercisePushButtonState(button,active){
    if(!button)return;
    button.dataset.active=active?'1':'0';
    button.textContent=active?'اعلان فعال':'اعلان خاموش';
    button.style.setProperty('border-color',active?'rgba(85,197,138,.75)':'rgba(248,90,105,.72)','important');
    button.style.setProperty('background',active?'rgba(85,197,138,.16)':'rgba(248,90,105,.16)','important');
    button.style.setProperty('color',active?'#55c58a':'#ff7b86','important');
  }
  function exercisePushStatus(message,bad=false){
    const el=$('gym20ExercisePushStatus');if(el){el.textContent=message||'';el.style.color=bad?'#fda4af':'#9aa6b6';}
  }
  async function invokeExercisePush(body){
    const auth=authContext();
    if(!auth.authorized||!auth.client)throw new Error('ابتدا با حساب مدیر وارد شوید.');
    const {data,error}=await auth.client.functions.invoke('student-push',{body});
    if(error)throw error;
    if(!data?.ok)throw new Error(data?.error||'سرویس اعلان پاسخ معتبری نداد.');
    return data;
  }
  function pushKeyBytes(value){
    const base64=String(value||'').replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-String(value||'').length%4)%4);
    const raw=atob(base64),out=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
    return out;
  }
  async function syncExercisePushStatus(){
    const button=$('gym20ExercisePushToggle');
    if(!button||!authContext().authorized)return;
    if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)){
      button.disabled=true;exercisePushStatus('اعلان گوشی در این مرورگر پشتیبانی نمی‌شود.',true);return;
    }
    try{
      const registration=await navigator.serviceWorker.register('/sw.js',{scope:'/'});
      await navigator.serviceWorker.ready;
      const subscription=await registration.pushManager.getSubscription();
      if(!subscription){
        setExercisePushButtonState(button,false);
        exercisePushStatus(Notification.permission==='denied'?'اجازه اعلان برای سایت مسدود است. از تنظیمات مرورگر فعالش کن.':'برای دریافت گزارش انجام تمرین، اعلان این گوشی را فعال کن.');
        return;
      }
      const state=await invokeExercisePush({action:'admin-status',endpoint:subscription.endpoint});
      setExercisePushButtonState(button,!!state.active);
      exercisePushStatus(state.active?'اعلان انجام تمرین برای این گوشی فعال است.':'اشتراک اعلان این گوشی هنوز برای مدیر فعال نشده است.');
    }catch(e){
      button.dataset.active='0';button.textContent='اعلان خاموش';
      exercisePushStatus('بررسی وضعیت اعلان ناموفق بود: '+(e.message||'خطای ارتباط'),true);
    }
  }
  async function toggleExercisePush(){
    const button=$('gym20ExercisePushToggle');
    if(!button)return;
    const wasActive=button.dataset.active==='1';
    button.disabled=true;
    const old=wasActive?'اعلان فعال':'اعلان خاموش';
    try{
      const registration=await navigator.serviceWorker.register('/sw.js',{scope:'/'});
      await navigator.serviceWorker.ready;
      let subscription=await registration.pushManager.getSubscription();
      if(wasActive){
        if(subscription)await invokeExercisePush({action:'admin-unsubscribe',endpoint:subscription.endpoint});
        button.dataset.active='0';button.textContent='اعلان خاموش';
        exercisePushStatus('اعلان انجام تمرین برای این گوشی غیرفعال شد.');
      }else{
        if(!('Notification' in window)||!('PushManager' in window))throw new Error('این مرورگر از اعلان گوشی پشتیبانی نمی‌کند.');
        let permission=Notification.permission;
        if(permission!=='granted')permission=await Notification.requestPermission();
        if(permission!=='granted')throw new Error('اجازه نمایش اعلان داده نشد.');
        const config=await invokeExercisePush({action:'admin-config'});
        if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKeyBytes(config.public_key)});
        await invokeExercisePush({action:'admin-subscribe',subscription:subscription.toJSON(),user_agent:navigator.userAgent});
        setExercisePushButtonState(button,true);
        const test=await invokeExercisePush({action:'admin-test',endpoint:subscription.endpoint});
        exercisePushStatus(test.sent>0?'اعلان فعال شد؛ پیام آزمایشی هم به این گوشی ارسال شد.':'اشتراک ثبت شد، اما پیام آزمایشی به گوشی نرسید.',test.sent<=0);
      }
    }catch(e){
      setExercisePushButtonState(button,wasActive);
      exercisePushStatus(e.message||'فعال‌سازی اعلان ناموفق بود.',true);
    }finally{button.disabled=false;}
  }

  function renderGroupStudentChecklist(selectedIds=[]) {
    const host=$('gym20ExerciseGroupStudents');
    if(!host)return;
    const selected=new Set((selectedIds||[]).map(String));
    host.innerHTML=students.length?students.map(student=>
      '<label class="gym20-group-student"><input type="checkbox" data-group-student value="'+esc(student.id)+'" '+(selected.has(String(student.id))?'checked':'')+'><span>'+esc(student.full_name)+(student.is_active?'':' · غیرفعال')+'</span></label>'
    ).join(''):'<div class="gym20-group-empty">فهرست هنرجویان هنوز بارگذاری نشده است.</div>';
    const count=$('gym20ExerciseGroupSelectedCount');
    if(count)count.textContent=selected.size.toLocaleString('fa-IR')+' هنرجو انتخاب‌شده';
  }
  function selectedGroupStudentIds(){
    return Array.from(document.querySelectorAll('#gym20ExerciseGroupStudents [data-group-student]:checked')).map(x=>x.value);
  }
  function renderGroupExerciseRows(rows){
    const host=$('gym20ExerciseGroupExercises');
    if(!host)return;
    host.innerHTML=rows.length?rows.map(row=>
      '<div class="gym20-group-exercise-row"><div class="gym20-group-exercise-info"><strong>'+esc(row.title)+'</strong><small>'+esc(tehranDayLabel(row.created_at))+'</small></div><button type="button" class="gym20-group-icon-delete" data-delete-group-exercise="'+esc(row.id)+'" aria-label="حذف تمرین '+esc(row.title)+'" title="حذف تمرین"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg></button></div>'
    ).join(''):'<div class="gym20-group-empty">برای این گروه هنوز تمرینی ثبت نشده است.</div>';
  }
  async function deleteGroupExercise(id){
    if(!selectedGroupId||!id||!confirm('این تمرین از گروه انتخاب‌شده حذف شود؟'))return;
    try{
      const {error}=await db().from('group_exercises').delete().eq('id',id).eq('group_id',selectedGroupId);
      if(error)throw error;
      await loadSelectedExerciseGroup();
      say('تمرین گروهی حذف شد.');
    }catch(e){say(e.message||'حذف تمرین گروهی ناموفق بود.',true);}
  }
  async function deleteSelectedExerciseGroup(){
    if(!selectedGroupId)return;
    const select=$('gym20ExerciseGroupSelect');
    const groupName=select?.selectedOptions?.[0]?.textContent||'این گروه';
    if(!confirm('گروه «'+groupName+'» و تمرین‌ها و عضویت‌های آن حذف شوند؟'))return;
    try{
      const id=selectedGroupId;
      const exerciseDelete=await db().from('group_exercises').delete().eq('group_id',id);
      if(exerciseDelete.error)throw exerciseDelete.error;
      const memberDelete=await db().from('exercise_group_members').delete().eq('group_id',id);
      if(memberDelete.error)throw memberDelete.error;
      const groupDelete=await db().from('exercise_groups').delete().eq('id',id);
      if(groupDelete.error)throw groupDelete.error;
      selectedGroupId='';
      await loadExerciseGroups();
      say('گروه و تمرین‌های آن حذف شدند.');
    }catch(e){say(e.message||'حذف گروه ناموفق بود.',true);}
  }
  async function loadSelectedExerciseGroup(){
    const select=$('gym20ExerciseGroupSelect'),summary=$('gym20ExerciseGroupMembersSummary');
    if(!select)return;
    selectedGroupId=select.value||'';
    if(!selectedGroupId){
      groupMembers=[];
      renderGroupStudentChecklist([]);
      if(summary)summary.textContent='ابتدا گروه را انتخاب کنید.';
      renderGroupExerciseRows([]);
      return;
    }
    const [membersResult,exercisesResult]=await Promise.all([
      db().from('exercise_group_members').select('student_id').eq('group_id',selectedGroupId),
      db().from('group_exercises').select('id,title,created_at').eq('group_id',selectedGroupId).order('created_at',{ascending:false})
    ]);
    if(membersResult.error)throw membersResult.error;
    if(exercisesResult.error)throw exercisesResult.error;
    groupMembers=membersResult.data||[];
    renderGroupStudentChecklist(groupMembers.map(x=>x.student_id));
    if(summary)summary.textContent=groupMembers.length.toLocaleString('fa-IR')+' هنرجو در این گروه عضو هستند.';
    renderGroupExerciseRows(exercisesResult.data||[]);
  }
  async function loadExerciseGroups(preferredId=''){
    const select=$('gym20ExerciseGroupSelect');
    if(!select)return;
    select.innerHTML='<option value="">در حال دریافت گروه‌ها…</option>';
    const {data,error}=await db().from('exercise_groups').select('id,name').order('created_at',{ascending:false});
    if(error)throw error;
    const groups=data||[];
    select.innerHTML='<option value=""></option>'+groups.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join('');
    const desired=preferredId||selectedGroupId;
    selectedGroupId=groups.some(g=>String(g.id)===String(desired))?String(desired):(groups[0]?.id||'');
    select.value=selectedGroupId;
    const deleteButton=$('gym20ExerciseGroupDelete');if(deleteButton)deleteButton.disabled=!selectedGroupId;
    await loadSelectedExerciseGroup();
  }
  async function createExerciseGroup(){
    const name=($('gym20ExerciseGroupName')?.value||'').trim();
    const memberIds=selectedGroupStudentIds();
    if(!name){say('نام گروه را وارد کنید.',true);$('gym20ExerciseGroupName')?.focus();return;}
    if(name.length>80){say('نام گروه حداکثر ۸۰ نویسه باشد.',true);return;}
    if(!memberIds.length){say('حداقل یک هنرجو برای گروه انتخاب کنید.',true);return;}
    const button=$('gym20ExerciseGroupCreate');button.disabled=true;
    try{
      const auth=authContext();
      const {data:userData,error:userError}=await auth.client.auth.getUser();
      if(userError||!userData?.user)throw userError||new Error('نشست مدیر معتبر نیست.');
      const {data:group,error}=await db().from('exercise_groups').insert({name,created_by:userData.user.id}).select('id,name').single();
      if(error)throw error;
      const {error:membersError}=await db().from('exercise_group_members').insert(memberIds.map(student_id=>({group_id:group.id,student_id})));
      if(membersError){
        await db().from('exercise_groups').delete().eq('id',group.id);
        throw membersError;
      }
      $('gym20ExerciseGroupName').value='';
      groupManagerLoaded=true;
      await loadExerciseGroups(group.id);
      say('گروه «'+group.name+'» با '+memberIds.length.toLocaleString('fa-IR')+' هنرجو ساخته شد ✓');
    }catch(e){say(e.message||'ساخت گروه ناموفق بود.',true);}
    finally{button.disabled=false;}
  }
  let groupMembersSaveInFlight=false;
  async function saveExerciseGroupMembers(){
    if(!selectedGroupId||groupMembersSaveInFlight)return;
    groupMembersSaveInFlight=true;
    try{
      let changed=false;
      while(selectedGroupId){
        const next=selectedGroupStudentIds(),previous=groupMembers.map(x=>String(x.student_id));
        if(!next.length){say('گروه باید حداقل یک هنرجو داشته باشد.',true);return;}
        const added=next.filter(id=>!previous.includes(String(id)));
        const removed=previous.filter(id=>!next.includes(String(id)));
        if(!added.length&&!removed.length)break;
        if(removed.length){
          const {error}=await db().from('exercise_group_members').delete().eq('group_id',selectedGroupId).in('student_id',removed);
          if(error)throw error;
        }
        if(added.length){
          const {error}=await db().from('exercise_group_members').insert(added.map(student_id=>({group_id:selectedGroupId,student_id})));
          if(error)throw error;
        }
        changed=true;
        const {data,error}=await db().from('exercise_group_members').select('student_id').eq('group_id',selectedGroupId);
        if(error)throw error;
        // Keep the live checkbox selection intact while coalescing rapid taps.
        groupMembers=data||[];
        const summary=$('gym20ExerciseGroupMembersSummary');
        if(summary)summary.textContent=groupMembers.length.toLocaleString('fa-IR')+' هنرجو در این گروه عضو هستند.';
      }
      if(changed)say('اعضای گروه ذخیره شدند ✓');
    }catch(e){say(e.message||'ذخیره خودکار اعضای گروه ناموفق بود.',true);}
    finally{groupMembersSaveInFlight=false;}
  }
  async function addGroupExercise(){
    const title=($('gym20ExerciseGroupInput')?.value||'').trim();
    if(!selectedGroupId){say('ابتدا گروه را انتخاب کنید.',true);return;}
    if(!title){say('عنوان تمرین گروهی را وارد کنید.',true);$('gym20ExerciseGroupInput')?.focus();return;}
    if(title.length>120){say('عنوان تمرین حداکثر ۱۲۰ نویسه باشد.',true);return;}
    const button=$('gym20ExerciseGroupAdd');button.disabled=true;
    try{
      const {error}=await db().from('group_exercises').insert({group_id:selectedGroupId,title});
      if(error)throw error;
      $('gym20ExerciseGroupInput').value='';
      await loadSelectedExerciseGroup();
      const message='تمرین گروهی «'+title+'» برای گروه شما ثبت شد. آماده‌ای؟ 💪';
      const results=await Promise.allSettled(groupMembers.map(member=>authContext().client.functions.invoke('student-push-admin',{body:{student_id:member.student_id,message}})));
      const sent=results.filter(x=>x.status==='fulfilled'&&!x.value.error&&x.value.data?.ok&&Number(x.value.data.sent)>0).length;
      say('تمرین گروهی ثبت شد ✓ · اعلان برای '+sent.toLocaleString('fa-IR')+' نفر ارسال شد.');
    }catch(e){say(e.message||'افزودن تمرین گروهی ناموفق بود.',true);}
    finally{button.disabled=false;}
  }
  async function toggleGroupManager(){
    const panel=$('gym20ExerciseGroupPanel'),button=$('gym20ExerciseGroupToggle');
    if(!panel||!button)return;
    const open=panel.hidden;
    panel.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    if(open&&!groupManagerLoaded){
      try{groupManagerLoaded=true;renderGroupStudentChecklist([]);await loadExerciseGroups();}
      catch(e){groupManagerLoaded=false;say(e.message||'دریافت گروه‌ها ناموفق بود.',true);}
    }
  }

  function syncCurrentStudentContext() {
    const context=getIntegratedStudentContext();
    // The visible picker is authoritative while the shared context catches up.
    // getIntegratedStudentContext() clears term data when pending, so syncing now
    // safely reveals the individual card and loads the selected student's terms.

    const integratedPicker=$('stStudentSelected');
    // The standalone admin page has no integrated student picker; there the
    // exercise student select is the authoritative selection.
    const studentId=String(integratedPicker?context.studentId:($('gym20ExerciseStudentSelect')?.value||''));
    if(!studentId){
      syncGroupExerciseCardVisibility('');
      currentStudentId='';
      currentTermId='';
      const list=$('gym20ExerciseList');
      const toggle=$('gym20ExerciseIndividualToggle'),card=toggle?.closest('.gym20-exercise-individual-card'),individual=$('gym20ExerciseIndividualPanel');
      if(list)list.innerHTML='';
      if(individual)individual.hidden=true;
      if(toggle){toggle.setAttribute('aria-expanded','false');const chevron=toggle.querySelector('.gym20-exercise-panel-chevron');if(chevron)chevron.textContent='⌄';}
      if(card)card.hidden=true;
      return Promise.resolve();
    }
    return syncIntegratedStudent({
      ...context,
      studentId,
      termId:String(context.termId||$('stTerm')?.value||''),
      studentName:String(context.studentName||integratedPicker?.textContent||$('gym20ExerciseStudentSelect')?.selectedOptions?.[0]?.textContent||'')
    });
  }

  function mountCore() {
    if (mounted) return;
    const embedded = !!document.querySelector('#adminModal .admin-tabs');
    const panel = embedded ? $('exercisesTab') : $('view-exercises');
    const select = $('gym20ExerciseStudentSelect'), add = $('gym20ExerciseAdd');
    const input = $('gym20ExerciseInput'), list = $('gym20ExerciseList');
    if (!panel || !select || !add || !input || !list) {
      const missing=['panel: '+!!panel,'student: '+!!select,'add: '+!!add,'input: '+!!input,'list: '+!!list].join(', ');
      window.gym20ExerciseModuleError='اجزای لازم برای نمایش تمرین‌ها پیدا نشدند ('+missing+').';
      console.error('[GYM20] Canonical exercise panel or controls are missing:',missing);
      return;
    }
    mounted = true;
    const exerciseInputField=input.closest('.admin-input-group');
    let exerciseInputLabel=exerciseInputField?.querySelector('label[for="gym20ExerciseInput"]')||exerciseInputField?.querySelector('label');
    if(exerciseInputField){
      exerciseInputField.style.display='block';
      if(!exerciseInputLabel){
        exerciseInputLabel=document.createElement('label');
        exerciseInputField.insertBefore(exerciseInputLabel,input);
      }
      exerciseInputLabel.htmlFor='gym20ExerciseInput';
      exerciseInputLabel.textContent='عنوان تمرین';
      exerciseInputLabel.style.display='block';
      input.placeholder='مثلاً پوش‌آپ ۳۰ تکرار';
      input.setAttribute('aria-label','عنوان تمرین');
    }
    const pushBar=document.createElement('div');
    pushBar.id='gym20ExercisePushBar';
    pushBar.innerHTML='<button type="button" id="gym20ExercisePushToggle" aria-live="polite" data-active="0">اعلان خاموش</button>';
    const pushHost=embedded?$('gym20ExercisesTab'):panel;
    const pushHeading=pushHost?.querySelector('.admin-section-subhead');
    if(pushHeading){
      pushHeading.classList.add('gym20-exercise-heading-row');
      pushHeading.appendChild(pushBar);
    }else pushHost?.prepend(pushBar);
    const pushStyle=document.createElement('style');
    pushStyle.id='gym20ExercisePushStyle';
    pushStyle.textContent='.gym20-exercise-heading-row{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;flex-wrap:wrap!important;min-width:0}.gym20-exercise-heading-row>*{min-width:0}#gym20ExercisePushBar{display:flex;align-items:center;justify-content:flex-end;gap:5px;margin:0;padding:0;border:0;background:transparent;min-width:0;flex:0 0 auto}#gym20ExercisePushBar button{box-sizing:border-box;min-height:23px;height:23px;padding:0 7px;border:1px solid rgba(248,90,105,.58);border-radius:6px;background:rgba(248,90,105,.12);color:#ff7b86;font:800 8px Vazirmatn,sans-serif;white-space:nowrap}#gym20ExercisePushBar button[data-active="0"]{border-color:rgba(248,90,105,.58);background:rgba(248,90,105,.12);color:#ff7b86}#gym20ExercisePushBar button[data-active="1"]{border-color:rgba(85,197,138,.55);background:rgba(85,197,138,.10);color:#55c58a}#gym20ExercisePushBar button:disabled{opacity:.65}@media(max-width:420px){#gym20ExercisePushBar button{padding:0 6px;font-size:7px;min-height:22px;height:22px}.gym20-exercise-heading-row{gap:5px!important}}';
    document.head.appendChild(pushStyle);
    const groupToggle=document.createElement('button');
    groupToggle.type='button';groupToggle.id='gym20ExerciseGroupToggle';groupToggle.className='gym20-group-toggle';
    groupToggle.setAttribute('aria-expanded','false');groupToggle.textContent='👥 تمرین گروهی';
    const groupPanel=document.createElement('div');
    groupPanel.id='gym20ExerciseGroupPanel';groupPanel.className='gym20-group-panel';groupPanel.hidden=true;
    groupPanel.innerHTML='<div class="gym20-group-field"><input id="gym20ExerciseGroupName" maxlength="80" aria-label="نام گروه جدید" placeholder="نام گروه جدید"></div><div class="gym20-group-field"><button type="button" id="gym20ExerciseGroupMembersToggle" class="gym20-group-members-toggle" aria-expanded="false">اعضا <span id="gym20ExerciseGroupSelectedCount">۰ هنرجو انتخاب‌شده</span> <span aria-hidden="true">⌄</span></button><div id="gym20ExerciseGroupStudentsWrap" hidden><div id="gym20ExerciseGroupStudents" class="gym20-group-students"></div></div><button type="button" id="gym20ExerciseGroupCreate" class="gym20-group-action">ثبت گروه</button></div><div class="gym20-group-divider"></div><div class="gym20-group-field"><label for="gym20ExerciseGroupSelect">گروه‌های ثبت‌شده</label><div class="gym20-group-select-row"><select id="gym20ExerciseGroupSelect"><option value="">انتخاب گروه…</option></select><button type="button" id="gym20ExerciseGroupDelete" class="gym20-group-icon-delete" aria-label="حذف گروه انتخاب‌شده" title="حذف گروه" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg></button></div><small id="gym20ExerciseGroupMembersSummary" class="gym20-group-summary">ابتدا گروه را انتخاب کنید.</small></div><div class="gym20-group-field"><label for="gym20ExerciseGroupInput">عنوان تمرین گروهی</label><input id="gym20ExerciseGroupInput" maxlength="120" placeholder="مثلاً Push up 30"></div><button type="button" id="gym20ExerciseGroupAdd" class="gym20-group-action">＋ افزودن تمرین به همه اعضای گروه</button><div id="gym20ExerciseGroupExercises" class="gym20-group-exercises"></div>';

    // Keep the notification header, group tools, and individual tools in three
    // distinct cards so their controls never visually blend together.
    const exerciseHost=embedded?$('gym20ExercisesTab'):panel;
    const exerciseCardsStyle=document.createElement('style');
    exerciseCardsStyle.id='gym20ExerciseCardsStyle';
    exerciseCardsStyle.textContent='.gym20-exercise-individual-card[hidden],.gym20-exercise-group-card[hidden]{display:none!important}.gym20-exercise-card{--border:rgba(148,163,184,.20);--surface:#191c23;--surface-card:#232732;--text-primary:#f8fafc;--text-secondary:#94a3b8;--neon-blue:#e2e8f0;--neon-shadow:0 0 12px rgba(226,232,240,.15);--btn-active:linear-gradient(135deg,#cbd5e1,#64748b);box-sizing:border-box;display:flex;flex-direction:column;gap:8px;min-width:0;margin:0 0 10px;padding:10px;border:1px solid var(--border);border-radius:var(--radius-md,10px);background:var(--surface);box-shadow:0 5px 16px rgba(0,0,0,.10);color:var(--text-primary)}.gym20-exercise-card-title{margin:0;color:#e2e8f0;font:800 10px Vazirmatn,sans-serif;line-height:1.7}.gym20-exercise-notify-card{flex-direction:row;align-items:center;justify-content:space-between;gap:8px}.gym20-exercise-notify-card .admin-section-subhead{flex:1;min-width:0;margin:0!important}.gym20-exercise-group-card .gym20-group-toggle,.gym20-exercise-individual-card .gym20-group-toggle{box-sizing:border-box;display:flex;width:100%;height:32px;min-height:32px;margin:0;align-self:stretch;padding:0 10px;line-height:1.2}.gym20-exercise-individual-heading{display:flex;align-items:center;gap:8px;min-width:0;width:100%}.gym20-exercise-individual-heading #gym20ExerciseIndividualToggle{flex:1 1 auto;width:auto;min-width:0}.gym20-exercise-persian-toggle{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex:0 0 auto;white-space:nowrap;color:#d7dce4;font:700 8px Vazirmatn,sans-serif;cursor:pointer}.gym20-exercise-persian-toggle input{width:14px;height:14px;margin:0;accent-color:#d7c28e}.gym20-exercise-individual-card .admin-grid-2{margin:0}.gym20-exercise-individual-card #gym20ExerciseList{width:calc(100% + 18px)!important;max-width:none!important;box-sizing:border-box!important;margin:2px -9px 0!important}.gym20-exercise-individual-card .gym20-group-panel{border:0!important;box-shadow:none!important}.gym20-exercise-individual-card #gym20ExerciseIndividualToggle{justify-content:space-between!important;text-align:right!important}#gym20ExerciseCatalog .gym20-ex-catalog-row .gym20-ex-catalog-name{display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:0;overflow:hidden;white-space:normal}#gym20ExerciseCatalog .gym20-ex-catalog-row .gym20-ex-catalog-english{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;text-align:left;color:#e2e8f0;font:8px Montserrat,Vazirmatn,sans-serif}#gym20ExerciseCatalog .gym20-ex-catalog-row .gym20-ex-catalog-persian{display:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:rtl;text-align:right;color:#d7c28e;font:700 7px Vazirmatn,sans-serif}#gym20ExerciseCatalog.gym20-show-persian-names .gym20-ex-catalog-row .gym20-ex-catalog-persian{display:block}.gym20-exercise-panel-chevron{flex:0 0 auto;color:#d7c28e;font:700 13px Arial,sans-serif}#gym20ExerciseList .gym20-ex-archive-pending{color:#ff6262!important;font-weight:700!important}#gym20ExerciseList .gym20-ex-archive-list{max-height:238px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}';

    /* Admin archive: no internal height cap; apply to every selected student and term. */
    exerciseCardsStyle.textContent += `
      #gym20ExerciseList .gym20-ex-archive-list{
        display:flex!important;flex-direction:column!important;gap:6px!important;
        max-height:none!important;height:auto!important;overflow:visible!important;
        overflow-y:visible!important;overscroll-behavior:auto!important;
      }
      #gym20ExerciseList .gym20-ex-archive-day{
        width:100%!important;max-width:100%!important;height:auto!important;
        max-height:none!important;overflow:visible!important;
      }
      #gym20ExerciseList .gym20-ex-archive-day>summary{
        display:flex!important;flex-wrap:wrap!important;align-items:center!important;
        justify-content:flex-start!important;gap:4px 7px!important;
        min-width:0!important;white-space:normal!important;overflow:visible!important;
        overflow-wrap:anywhere!important;line-height:1.7!important;
      }
      #gym20ExerciseList .gym20-ex-admin-row,
      #gym20ExerciseList .gym20-ex-info,
      #gym20ExerciseList .gym20-ex-title,
      #gym20ExerciseList .gym20-ex-date,
      #gym20ExerciseList .gym20-ex-time{
        min-width:0!important;max-width:100%!important;
      }
      @media(max-width:600px){
        #gym20ExerciseList .gym20-ex-admin-row{
          display:flex!important;flex-wrap:wrap!important;align-items:flex-start!important;
          width:100%!important;height:auto!important;min-height:0!important;
          overflow:visible!important;gap:5px!important;padding:7px 8px!important;
        }
        #gym20ExerciseList .gym20-ex-info{
          display:flex!important;flex:1 1 100%!important;flex-direction:column!important;
          align-items:flex-start!important;width:100%!important;overflow:visible!important;
          white-space:normal!important;gap:3px!important;
        }
        #gym20ExerciseList .gym20-ex-title{
          display:flex!important;flex-wrap:wrap!important;width:100%!important;
          white-space:normal!important;overflow:visible!important;text-overflow:clip!important;
          overflow-wrap:anywhere!important;word-break:normal!important;line-height:1.65!important;
        }
        #gym20ExerciseList .gym20-ex-status,
        #gym20ExerciseList .gym20-ex-date,
        #gym20ExerciseList .gym20-ex-time{
          display:block!important;width:auto!important;max-width:100%!important;
          white-space:normal!important;overflow:visible!important;text-overflow:clip!important;
          overflow-wrap:anywhere!important;line-height:1.65!important;
        }
        #gym20ExerciseList .gym20-ex-actions{
          display:flex!important;flex:0 0 auto!important;flex-direction:row!important;
          align-items:center!important;justify-content:flex-end!important;margin-inline-start:auto!important;
        }
      }
    `;
    document.head.appendChild(exerciseCardsStyle);
    const notifyCard=document.createElement('section');
    notifyCard.className='gym20-exercise-card gym20-exercise-notify-card';
    const groupCard=document.createElement('section');
    groupCard.className='gym20-exercise-card gym20-exercise-group-card';
    const individualCard=document.createElement('section');
    individualCard.className='gym20-exercise-card gym20-exercise-individual-card';
    const individualToggle=document.createElement('button');
    individualToggle.type='button';individualToggle.id='gym20ExerciseIndividualToggle';individualToggle.className='gym20-group-toggle';
    individualToggle.setAttribute('aria-expanded','false');individualToggle.innerHTML='<span>🤸🏻‍♂️ تمرین‌های انفرادی</span><span class="gym20-exercise-panel-chevron" aria-hidden="true">⌄</span>';
    const individualHeading=document.createElement('div');individualHeading.className='gym20-exercise-individual-heading';
    const persianNamesLabel=document.createElement('label');persianNamesLabel.className='gym20-exercise-persian-toggle';persianNamesLabel.htmlFor='gym20ExercisePersianNamesToggle';
    const persianNamesCheckbox=document.createElement('input');persianNamesCheckbox.type='checkbox';persianNamesCheckbox.id='gym20ExercisePersianNamesToggle';persianNamesCheckbox.setAttribute('aria-label','نمایش نام فارسی حرکات');
    const persianNamesText=document.createElement('span');persianNamesText.textContent='نام فارسی';
    persianNamesLabel.append(persianNamesCheckbox,persianNamesText);individualHeading.append(individualToggle,persianNamesLabel);
    individualCard.hidden=true;
    const individualPanel=document.createElement('div');
    individualPanel.id='gym20ExerciseIndividualPanel';individualPanel.className='gym20-group-panel';individualPanel.hidden=true;
    const catalogHost=document.createElement('div');catalogHost.innerHTML=buildExerciseCatalogMarkup();
    const catalogPicker=catalogHost.firstElementChild;
    const individualGrid=exerciseHost.querySelector('.admin-grid-2,.field-grid');
    if(catalogPicker)individualPanel.appendChild(catalogPicker);
    const feedback=$('gym20ExerciseFeedback');
    if(pushHeading)notifyCard.appendChild(pushHeading);
    notifyCard.appendChild(pushBar);
    groupCard.append(groupToggle,groupPanel);
    individualCard.append(individualHeading,individualPanel);
    if(individualGrid)individualPanel.appendChild(individualGrid);
    if(add)individualPanel.appendChild(add);
    if(feedback)individualPanel.appendChild(feedback);
    if(list)individualPanel.appendChild(list);
    exerciseHost.prepend(individualCard);
    exerciseHost.prepend(groupCard);
    exerciseHost.prepend(notifyCard);
    const integrationStyle=document.createElement('style');
    integrationStyle.id='gym20StudentExercisesIntegratedStyle';
    integrationStyle.textContent='#gym20StudentExercisesIntegrated{box-sizing:border-box!important;display:flex!important;visibility:visible!important;flex-direction:column;gap:7px;min-width:0;width:100%;margin:10px 0 14px;padding:10px;border:1px solid rgba(148,163,184,.20);border-radius:10px;background:#191c23;color:#f8fafc;position:relative;z-index:1}#gym20StudentExercisesIntegrated .gym20-exercise-integration-title{font:800 10px Vazirmatn,sans-serif;color:#e2e8f0;line-height:1.8;margin:0 0 2px}#gym20StudentExercisesIntegrated .gym20-exercise-card{margin:0!important}#gym20StudentExercisesIntegrated .gym20-exercise-individual-card .admin-grid-2>.admin-input-group:nth-child(-n+2){display:none!important}';
    document.head.appendChild(integrationStyle);
    const attachExerciseSection=()=>{
      const integratedTab=$('studentTermsTab');
      if(!integratedTab)return false;
      let integratedSection=$('gym20StudentExercisesIntegrated');
      if(!integratedSection){
        integratedSection=document.createElement('section');
        integratedSection.id='gym20StudentExercisesIntegrated';
        integratedSection.className='gym20-exercise-integration';
        integratedSection.setAttribute('aria-label','تمرین‌های اختصاصی هنرجویان');
      }
      integratedSection.replaceChildren(notifyCard,groupCard,individualCard);
      integratedTab.appendChild(integratedSection);
      const goalsCard=$('stTrainingGoalsCard');
      if(goalsCard)integratedTab.appendChild(goalsCard);
      // Re-apply visibility after the cards reach their final DOM location. The
      // student-selected event can arrive before this lazy integration is attached.
      const selectedStudentId=String($('stStudentSelected')?.dataset.studentId||'');
      syncGroupExerciseCardVisibility(selectedStudentId);
      syncIndividualExerciseCardVisibility(selectedStudentId);
      const legacyCard=panel.querySelector('.gym20-exercises-panel');
      if(legacyCard)legacyCard.hidden=true;
      panel.hidden=true;
      return true;
    };
    if(!attachExerciseSection()){
      // If the student/term workspace is still being created, attach as soon as it exists.
      const integrationObserver=new MutationObserver(()=>{
        if(attachExerciseSection())integrationObserver.disconnect();
      });
      integrationObserver.observe(document.body,{childList:true,subtree:true});
      window.setTimeout(()=>integrationObserver.disconnect(),15000);
    }
    const catalogScroll=catalogPicker?.querySelector('.gym20-ex-catalog-scroll');
    const renderCatalogRows=(preferredCategory)=>{if(!catalogScroll)return;const html=buildExerciseCatalogMarkup();const temp=document.createElement('div');temp.innerHTML=html;catalogScroll.innerHTML=temp.querySelector('.gym20-ex-catalog-scroll')?.innerHTML||'';const categorySelect=catalogPicker?.querySelector('.gym20-ex-catalog-category'),freshSelect=temp.querySelector('.gym20-ex-catalog-category');if(categorySelect&&freshSelect){const selected=preferredCategory||categorySelect.value;categorySelect.innerHTML=freshSelect.innerHTML;if([...categorySelect.options].some(option=>option.value===selected))categorySelect.value=selected;}};
    const catalogAddToggle=catalogPicker?.querySelector('.gym20-ex-catalog-add-toggle');
    const catalogAddForm=catalogPicker?.querySelector('.gym20-ex-catalog-add-form');
    catalogAddToggle?.addEventListener('click',()=>{catalogAddForm.hidden=!catalogAddForm.hidden;});
    catalogPicker?.querySelector('.gym20-ex-catalog-category')?.addEventListener('change',event=>{
      const input=catalogPicker.querySelector('.gym20-ex-catalog-new-category');
      const isNew=event.target.value==='__new__';
      if(input){input.hidden=!isNew;if(isNew)input.focus();}
    });
    catalogPicker?.querySelector('.gym20-ex-catalog-save')?.addEventListener('click',async()=>{
      const name=catalogPicker.querySelector('.gym20-ex-catalog-new-name')?.value.trim()||'';
      const persianName=catalogPicker.querySelector('.gym20-ex-catalog-new-fa')?.value.trim()||'';
      const categorySelect=catalogPicker.querySelector('.gym20-ex-catalog-category');
      const newCategoryInput=catalogPicker.querySelector('.gym20-ex-catalog-new-category');
      const feedback=catalogPicker.querySelector('.gym20-ex-catalog-add-feedback');
      let category=categorySelect?.value||'Abs & Core';
      if(category==='__new__'){
        const requestedCategory=(newCategoryInput?.value||'').trim();
        if(!requestedCategory){if(feedback)feedback.textContent='نام دسته جدید را وارد کنید.';newCategoryInput?.focus();return;}
        if(requestedCategory.length>50){if(feedback)feedback.textContent='نام دسته حداکثر ۵۰ نویسه باشد.';return;}
        category=[...EXERCISE_CATALOG,...CUSTOM_EXERCISE_CATALOG].map(x=>x[0]).find(x=>x.toLocaleLowerCase()===requestedCategory.toLocaleLowerCase())||requestedCategory;
      }
      if(!/^[A-Za-z][A-Za-z0-9 &'()/+-]{1,68}$/.test(name)){if(feedback)feedback.textContent='نام انگلیسی معتبر وارد کنید.';return;}
      if([...EXERCISE_CATALOG,...CUSTOM_EXERCISE_CATALOG].some(x=>x[1].toLowerCase()===name.toLowerCase())){if(feedback)feedback.textContent='این حرکت از قبل وجود دارد.';return;}
      const next=[...CUSTOM_EXERCISE_CATALOG,[category,name,0]];
      try{const {error}=await db().from('site_settings').upsert({key:'exercise_catalog',value:next.map(x=>({category:x[0],name:x[1],persianName:x[1]===name?persianName:(CUSTOM_EXERCISE_CATALOG.find(y=>y[1]===x[1])?.[3]||'')}))},{onConflict:'key'});if(error)throw error;
        CUSTOM_EXERCISE_CATALOG=next.map(x=>[x[0],x[1],0,x[1]===name?persianName:(CUSTOM_EXERCISE_CATALOG.find(y=>y[1]===x[1])?.[3]||'')]);renderCatalogRows(category);categorySelect.value=category;if(newCategoryInput){newCategoryInput.value='';newCategoryInput.hidden=true;}catalogPicker.querySelector('.gym20-ex-catalog-new-name').value='';catalogPicker.querySelector('.gym20-ex-catalog-new-fa').value='';if(feedback)feedback.textContent='حرکت ذخیره شد ✓';
      }catch(e){if(feedback)feedback.textContent=e.message||'ذخیره حرکت ناموفق بود.';}
    });
    (async()=>{try{const {data,error}=await db().from('site_settings').select('value').eq('key','exercise_catalog').maybeSingle();if(error)throw error;const list=Array.isArray(data?.value)?data.value:[];CUSTOM_EXERCISE_CATALOG=list.filter(x=>x&&typeof x.name==='string'&&typeof x.category==='string').map(x=>[x.category,x.name,0,String(x.persianName||'')]);renderCatalogRows();}catch(e){console.warn('GYM20 custom exercise catalog unavailable',e);}})();
    catalogPicker?.addEventListener('change',event=>{
      const check=event.target.closest('[data-catalog-exercise]');if(!check)return;
      const row=check.closest('.gym20-ex-catalog-row');
      row?.classList.toggle('is-selected',check.checked);
      if(check.checked)row?.querySelector('.gym20-ex-reps')?.focus({preventScroll:true});
    });
    catalogPicker?.addEventListener('input',event=>{
      if(!event.target.matches('.gym20-ex-reps,.gym20-ex-hold'))return;
      const row=event.target.closest('.gym20-ex-catalog-row'),check=row?.querySelector('[data-catalog-exercise]');
      if(check&&!check.checked){check.checked=true;row.classList.add('is-selected');}
    });
    // Keep the group card synchronized with the actual integrated picker, not
    // only with the async student-selected event (which may race DOM attachment).
    const selectedStudentNode=$('stStudentSelected');
    if(selectedStudentNode&&!window.gym20ExerciseGroupVisibilityObserver){
      const visibilityObserver=new MutationObserver(()=>{
        const selectedStudentId=String(selectedStudentNode.dataset.studentId||'');
        syncGroupExerciseCardVisibility(selectedStudentId);
        syncIndividualExerciseCardVisibility(selectedStudentId);
      });
      visibilityObserver.observe(selectedStudentNode,{attributes:true,attributeFilter:['data-student-id']});
      window.gym20ExerciseGroupVisibilityObserver=visibilityObserver;
    }
    groupToggle.addEventListener('click',toggleGroupManager);
    persianNamesCheckbox.addEventListener('change',()=>catalogPicker?.classList.toggle('gym20-show-persian-names',persianNamesCheckbox.checked));
    individualToggle.addEventListener('click',()=>{
      const open=individualPanel.hidden;
      individualPanel.hidden=!open;
      individualToggle.setAttribute('aria-expanded',String(open));const chevron=individualToggle.querySelector('.gym20-exercise-panel-chevron');if(chevron)chevron.textContent=open?'⌃':'⌄';
    });
    groupPanel.querySelector('#gym20ExerciseGroupMembersToggle').addEventListener('click',()=>{
      const button=$('gym20ExerciseGroupMembersToggle'),wrap=$('gym20ExerciseGroupStudentsWrap');
      const open=wrap.hidden;wrap.hidden=!open;button.setAttribute('aria-expanded',String(open));
      button.querySelector('[aria-hidden="true"]').textContent=open?'⌃':'⌄';
    });
    groupPanel.querySelector('#gym20ExerciseGroupStudents').addEventListener('change',()=>{
      const count=selectedGroupStudentIds().length;
      $('gym20ExerciseGroupSelectedCount').textContent=count.toLocaleString('fa-IR')+' هنرجو انتخاب‌شده';
      // New group members are saved together by «ثبت گروه».
      // Existing group membership changes are persisted immediately.
      if(selectedGroupId&&!$('gym20ExerciseGroupName').value.trim())saveExerciseGroupMembers();
    });
    groupPanel.querySelector('#gym20ExerciseGroupCreate').addEventListener('click',createExerciseGroup);
    groupPanel.querySelector('#gym20ExerciseGroupAdd').addEventListener('click',addGroupExercise);
    groupPanel.querySelector('#gym20ExerciseGroupSelect').addEventListener('change',()=>{const del=$('gym20ExerciseGroupDelete');if(del)del.disabled=!groupPanel.querySelector('#gym20ExerciseGroupSelect').value;loadSelectedExerciseGroup().catch(e=>say(e.message||'دریافت گروه ناموفق بود.',true));});
    groupPanel.querySelector('#gym20ExerciseGroupDelete').addEventListener('click',deleteSelectedExerciseGroup);
    groupPanel.querySelector('#gym20ExerciseGroupExercises').addEventListener('click',e=>{const button=e.target.closest('[data-delete-group-exercise]');if(button)deleteGroupExercise(button.dataset.deleteGroupExercise);});
    const groupStyle=document.createElement('style');
    groupStyle.id='gym20ExerciseGroupStyle';
    groupStyle.textContent='.gym20-group-members-toggle{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:29px;padding:4px 8px;border:1px solid var(--border);border-radius:var(--radius-sm,6px);background:var(--surface-card);color:var(--neon-blue);font:800 9px Vazirmatn,sans-serif;text-align:right;cursor:pointer;transition:.2s}.gym20-group-members-toggle:hover,.gym20-group-members-toggle[aria-expanded=true]{border-color:var(--neon-blue);box-shadow:0 0 8px var(--neon-shadow)}.gym20-group-members-toggle span{color:var(--text-secondary);font-size:8px}.gym20-group-toggle{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:27px;height:27px;margin:0 0 7px;padding:0 10px;border:1px solid var(--border);border-radius:var(--radius-sm,6px);background:var(--surface-card);color:var(--text-primary);font:800 9px Vazirmatn,sans-serif;cursor:pointer;transition:all .2s ease}.gym20-group-toggle[aria-expanded=true]{background:var(--btn-active);color:var(--text-primary);border-color:transparent;box-shadow:var(--neon-shadow)}.gym20-group-toggle:active,.gym20-group-action:active{transform:scale(.98)}.gym20-group-toggle:focus-visible,.gym20-group-action:focus-visible,.gym20-group-members-toggle:focus-visible{outline:2px solid var(--neon-blue);outline-offset:2px}.gym20-group-panel{display:flex;flex-direction:column;gap:7px;margin:0;padding:9px;border:1px solid var(--border);border-radius:var(--radius-md,10px);background:var(--surface);box-shadow:inset 0 1px 0 rgba(255,255,255,.025);color:var(--text-primary)}#gym20ExerciseIndividualPanel{border:0!important;box-shadow:none!important}.gym20-group-panel[hidden]{display:none!important}.gym20-group-select-row{display:flex;align-items:center;gap:5px}.gym20-group-select-row select{flex:1;min-width:0}.gym20-group-icon-delete{display:inline-flex;align-items:center;justify-content:center;flex:0 0 27px;width:27px;height:27px;min-height:27px;padding:0;border:1px solid rgba(248,90,105,.28);border-radius:6px;background:rgba(248,90,105,.07);color:#f08089;cursor:pointer;transition:background .18s,border-color .18s,color .18s}.gym20-group-icon-delete svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.gym20-group-icon-delete:hover:not(:disabled){background:rgba(248,90,105,.16);border-color:rgba(248,90,105,.6);color:#ff9aa2}.gym20-group-icon-delete:disabled{opacity:.3;cursor:not-allowed}.gym20-group-icon-delete:focus-visible{outline:2px solid var(--neon-blue);outline-offset:2px}.gym20-group-exercise-row{display:flex;align-items:center;justify-content:space-between;gap:8px}.gym20-group-exercise-info{display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}.gym20-group-exercise-row .gym20-group-icon-delete{flex-basis:25px;width:25px;height:25px;min-height:25px}.gym20-group-field{display:flex;flex-direction:column;gap:4px}.gym20-group-field label{color:#cbd5e1;font-size:9px;font-weight:800}.gym20-group-field input,.gym20-group-field select{box-sizing:border-box;width:100%;height:30px;min-height:30px;padding:4px 8px;border:1px solid var(--border);border-radius:var(--radius-sm,6px);background:var(--surface);color:var(--text-primary);font:10px Vazirmatn,sans-serif;outline:none;transition:border-color .2s,box-shadow .2s}.gym20-group-field input:focus,.gym20-group-field select:focus{border-color:var(--neon-blue);box-shadow:0 0 8px var(--neon-shadow)}.gym20-group-field input::placeholder{color:var(--text-secondary);opacity:.85}#gym20ExerciseGroupStudentsWrap[hidden]{display:none!important}#gym20ExerciseGroupStudentsWrap{padding-top:5px}.gym20-group-students{display:flex;flex-direction:column;align-items:stretch;gap:6px;width:100%;max-height:260px;overflow-x:hidden;overflow-y:auto;padding:7px;border:1px solid var(--border);border-radius:10px;background:linear-gradient(145deg,rgba(18,24,33,.96),rgba(27,33,43,.82));direction:rtl;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.38) transparent;-webkit-overflow-scrolling:touch}.gym20-group-students::-webkit-scrollbar{width:4px}.gym20-group-students::-webkit-scrollbar-track{background:transparent}.gym20-group-students::-webkit-scrollbar-thumb{background:rgba(148,163,184,.38);border-radius:8px}.gym20-group-student{box-sizing:border-box;display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:38px;padding:7px 10px;border:1px solid rgba(148,163,184,.14);border-radius:8px;background:linear-gradient(110deg,rgba(255,255,255,.045),rgba(255,255,255,.018));color:var(--text-primary);font:700 10px Vazirmatn,sans-serif;cursor:pointer;white-space:normal;transition:border-color .18s,background .18s,transform .18s}.gym20-group-student:has(input:checked){border-color:rgba(34,197,94,.48);background:linear-gradient(110deg,rgba(34,197,94,.13),rgba(255,255,255,.025));color:#d9fbe5}.gym20-group-student input{appearance:none;-webkit-appearance:none;box-sizing:border-box;display:grid;place-content:center;flex:0 0 17px;width:17px;height:17px;min-width:17px;margin:0;border:1.5px solid #718096;border-radius:5px;background:#111923;cursor:pointer;transition:background .16s,border-color .16s,box-shadow .16s}.gym20-group-student input:checked{border-color:#22c55e;background:#168447;box-shadow:0 0 0 2px rgba(34,197,94,.12)}.gym20-group-student input:checked:after{content:\"✓\";color:#fff;font:900 12px/1 Arial,sans-serif}.gym20-group-student input:focus-visible{outline:2px solid rgba(34,197,94,.65);outline-offset:3px}.gym20-group-student span{display:block;flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.7;text-align:right}.gym20-group-action{align-self:flex-start;min-height:26px;height:26px;padding:0 9px;border:1px solid transparent;border-radius:var(--radius-sm,6px);background:var(--btn-active);color:var(--text-primary);font:800 8px Vazirmatn,sans-serif;cursor:pointer;box-shadow:var(--neon-shadow);transition:all .2s ease}.gym20-group-field #gym20ExerciseGroupCreate{align-self:center;margin-top:2px}.gym20-group-action.secondary{background:var(--surface);border-color:var(--border);color:var(--text-primary);box-shadow:none}.gym20-group-action:disabled{opacity:.55;cursor:not-allowed;box-shadow:none}[data-color-theme=stealth] .gym20-group-toggle[aria-expanded=true],[data-color-theme=stealth] .gym20-group-action,[data-color-theme=noctech] .gym20-group-toggle[aria-expanded=true],[data-color-theme=noctech] .gym20-group-action,[data-color-theme=bumblebee] .gym20-group-toggle[aria-expanded=true],[data-color-theme=bumblebee] .gym20-group-action{color:#000;font-weight:800}.gym20-group-divider{height:1px;background:var(--border);margin:3px 0}.gym20-group-summary,.gym20-group-empty{color:var(--text-secondary);font-size:8px}.gym20-group-exercises{display:flex;flex-direction:column;gap:4px}.gym20-group-exercise-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 7px;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;color:var(--text-primary)}.gym20-group-exercise-row strong{font-size:9px;color:#cbd5e1}.gym20-group-exercise-row small{font-size:8px;color:var(--text-secondary)}.gym20-exercise-group-card .gym20-group-panel{border:0!important;background:transparent!important;box-shadow:none!important;padding:0!important}.gym20-exercise-group-card .gym20-group-toggle,.gym20-exercise-group-card .gym20-group-members-toggle{border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;color:var(--text-primary)!important;padding-left:0!important;padding-right:0!important}.gym20-exercise-group-card .gym20-group-toggle[aria-expanded=true],.gym20-exercise-group-card .gym20-group-members-toggle[aria-expanded=true]{background:transparent!important;border:0!important;box-shadow:none!important;color:#cbd5e1!important}.gym20-exercise-group-card .gym20-group-action{border:0!important;border-radius:0!important;background:transparent!important;color:#e2e8f0!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important}.gym20-exercise-group-card .gym20-group-field input,.gym20-exercise-group-card .gym20-group-field select{background:transparent!important;border:0!important;border-bottom:1px solid rgba(148,163,184,.20)!important;border-radius:0!important;color:var(--text-primary)!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important}.gym20-exercise-group-card .gym20-group-field input:focus,.gym20-exercise-group-card .gym20-group-field select:focus{border-bottom-color:rgba(226,232,240,.48)!important;box-shadow:none!important}.gym20-exercise-group-card .gym20-group-students{border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;padding:3px 0!important}.gym20-exercise-group-card .gym20-group-student,.gym20-exercise-group-card .gym20-group-student:has(input:checked){border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;color:var(--text-primary)!important;padding-left:0!important;padding-right:0!important}.gym20-exercise-group-card .gym20-group-student:has(input:checked){color:#e2e8f0!important}.gym20-exercise-group-card .gym20-group-student input{accent-color:#cbd5e1}.gym20-exercise-group-card .gym20-group-divider{background:rgba(148,163,184,.16)!important}@media(max-width:420px){.gym20-group-students{grid-template-columns:repeat(2,minmax(0,1fr))}}.gym20-exercise-group-card #gym20ExerciseGroupMembersToggle{min-height:36px!important;padding:7px 11px!important;border:1px solid rgba(148,163,184,.24)!important;border-radius:10px!important;background:linear-gradient(145deg,#232732,#191c23)!important;color:#f8fafc!important;box-shadow:0 4px 12px rgba(0,0,0,.16)!important;font-size:10px!important}.gym20-exercise-group-card #gym20ExerciseGroupMembersToggle[aria-expanded=true]{border-color:rgba(226,232,240,.48)!important;background:#232732!important;box-shadow:0 0 0 2px rgba(226,232,240,.06)!important}.gym20-exercise-group-card #gym20ExerciseGroupMembersToggle span{color:#94a3b8!important;font-size:9px!important;font-weight:500!important}.gym20-exercise-group-card #gym20ExerciseGroupStudentsWrap{margin-top:5px!important;padding:8px!important;border:1px solid rgba(148,163,184,.16)!important;border-radius:11px!important;background:rgba(15,17,21,.82)!important}.gym20-exercise-group-card #gym20ExerciseGroupStudents{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:6px!important;max-height:260px!important;overflow-y:auto!important;overflow-x:hidden!important;padding:0 2px 0 0!important;border:0!important;border-radius:0!important;background:transparent!important;scrollbar-width:thin!important;scrollbar-color:rgba(148,163,184,.42) transparent!important;overscroll-behavior:contain!important}.gym20-exercise-group-card #gym20ExerciseGroupStudents::-webkit-scrollbar{width:4px!important}.gym20-exercise-group-card #gym20ExerciseGroupStudents::-webkit-scrollbar-track{background:transparent!important}.gym20-exercise-group-card #gym20ExerciseGroupStudents::-webkit-scrollbar-thumb{background:rgba(148,163,184,.38)!important;border-radius:8px!important}.gym20-exercise-group-card .gym20-group-student,.gym20-exercise-group-card .gym20-group-student:has(input:checked){display:flex!important;align-items:center!important;gap:7px!important;min-height:35px!important;padding:6px 8px!important;border:1px solid rgba(148,163,184,.14)!important;border-radius:8px!important;background:#191c23!important;color:#cbd5e1!important;box-shadow:none!important;font-size:9px!important;transition:background .15s ease,border-color .15s ease!important}.gym20-exercise-group-card .gym20-group-student:has(input:checked){border-color:rgba(226,232,240,.42)!important;background:rgba(100,116,139,.22)!important;color:#f8fafc!important}.gym20-exercise-group-card .gym20-group-student input{appearance:none!important;-webkit-appearance:none!important;position:relative!important;display:grid!important;place-items:center!important;width:17px!important;height:17px!important;flex:0 0 17px!important;margin:0!important;border:1.5px solid #718096!important;border-radius:5px!important;background:#111923!important;cursor:pointer!important}.gym20-exercise-group-card .gym20-group-student input:checked{border-color:#22c55e!important;background:#168447!important;box-shadow:0 0 0 2px rgba(34,197,94,.12)!important}.gym20-exercise-group-card .gym20-group-student input:checked:after{content:"✓"!important;color:#fff!important;font:900 12px/1 Arial,sans-serif!important;width:auto!important;height:auto!important;border:0!important;transform:none!important}.gym20-exercise-group-card .gym20-group-student input:focus-visible{outline:2px solid rgba(34,197,94,.65)!important;outline-offset:3px!important}.gym20-exercise-group-card .gym20-group-student span{display:block!important;flex:1!important;min-width:0!important;overflow-wrap:anywhere!important;white-space:normal!important;line-height:1.7!important;text-align:right!important}.gym20-exercise-group-card #gym20ExerciseGroupStudentsWrap[hidden]{display:none!important}';
    document.head.appendChild(groupStyle);
    const style = document.createElement('style');
    style.id = 'gym20ExerciseCompactStyle';
    style.textContent = `
      :is(#gym20ExercisesTab,.gym20-exercises-panel) .hint{font-size:9px;line-height:1.5;margin:4px 0 7px}
      :is(#gym20ExercisesTab,.gym20-exercises-panel) .admin-grid-2{gap:6px;margin-bottom:6px}
      :is(#gym20ExercisesTab,.gym20-exercises-panel) :is(.admin-input-group,.field) label[for="gym20ExerciseStudentSelect"]{display:block!important;margin:0 0 4px!important;color:var(--neon-blue)!important;font-size:9px!important;font-weight:800!important;line-height:1.4!important}
      :is(#gym20ExercisesTab,.gym20-exercises-panel) #gym20ExerciseStudentSelect,
      :is(#gym20ExercisesTab,.gym20-exercises-panel) #gym20ExerciseInput{min-height:30px!important;height:32px!important;padding:4px 8px!important;font-size:10px!important}
      :is(#gym20ExercisesTab,.gym20-exercises-panel) #gym20ExerciseAdd{min-height:26px!important;height:26px!important;padding:0 10px!important;font-size:9px!important;margin:2px 0 4px}
      #gym20ExerciseFeedback{font-size:9px!important;line-height:1.5;margin:3px 0 6px}
      #gym20ExerciseList{display:flex;flex-direction:column;gap:5px;margin-top:5px}
      #gym20ExerciseList .gym20-ex-count{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border:1px solid rgba(226,232,240,.2);border-radius:8px;background:rgba(226,232,240,.055)}
      #gym20ExerciseList .gym20-ex-count strong{font-size:9px;color:#e2e8f0}
      #gym20ExerciseList .gym20-ex-count small{font-size:8px;color:var(--text-secondary,#aab0b9)}
      #gym20ExerciseList .gym20-ex-archive{margin-top:5px;border:1px solid rgba(226,232,240,.2);border-radius:9px;background:rgba(255,255,255,.018);overflow:hidden}
      #gym20ExerciseList .gym20-ex-archive>summary,#gym20ExerciseList .gym20-ex-archive-day>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px;padding:6px 9px;cursor:pointer;list-style:none;color:#e2e8f0;font-size:9px;font-weight:800}
      #gym20ExerciseList summary::-webkit-details-marker{display:none}
      #gym20ExerciseList .gym20-ex-archive summary span{font-size:8px;color:var(--text-secondary,#aab0b9);font-weight:600}
      #gym20ExerciseList .gym20-ex-archive-days{display:flex;flex-direction:column;gap:5px;padding:0 6px 6px}
      #gym20ExerciseList .gym20-ex-archive-day{border:1px solid rgba(255,255,255,.07);border-radius:7px;background:rgba(0,0,0,.12);overflow:hidden}
      #gym20ExerciseList .gym20-ex-archive-day>summary{color:#d7dce4;font-size:8px}
      #gym20ExerciseList .gym20-ex-archive-list{display:flex;flex-direction:column;gap:5px;padding:0 5px 5px}
      #gym20ExerciseList .gym20-ex-admin-row{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 8px!important;margin:0!important;border:1px solid rgba(148,163,184,.20);border-radius:8px;background:linear-gradient(135deg,rgba(255,255,255,.035),rgba(255,255,255,.012));min-width:0}
      #gym20ExerciseList .gym20-ex-info{display:flex;flex:1 1 auto;min-width:0;flex-direction:column;align-items:flex-start;gap:2px}
      #gym20ExerciseList .gym20-ex-title{display:flex!important;flex:1 1 100%!important;align-items:center!important;justify-content:flex-start!important;flex-wrap:wrap!important;gap:4px!important;width:100%!important;min-width:0!important;line-height:1.5!important;color:var(--text-primary,#eee)!important;font-weight:800!important;direction:ltr!important;text-align:left!important;white-space:normal!important;overflow-wrap:anywhere!important}
      #gym20ExerciseList .gym20-ex-status{box-sizing:border-box!important;display:inline-block!important;width:auto!important;min-width:0!important;margin:1px 0!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;outline:0!important;font:700 8px/1.45 Vazirmatn,sans-serif!important;text-align:right!important;cursor:pointer!important}
      #gym20ExerciseList .gym20-ex-status.is-completed{color:#22c55e!important;-webkit-text-fill-color:#22c55e!important}
      #gym20ExerciseList .gym20-ex-status.is-pending{color:#eab308!important;-webkit-text-fill-color:#eab308!important}
      #gym20ExerciseList .gym20-ex-status.is-overdue{color:#ef4444!important;-webkit-text-fill-color:#ef4444!important}
      #gym20ExerciseList .gym20-ex-date,#gym20ExerciseList .gym20-ex-time{display:block;font-size:8px;line-height:1.5;color:var(--text-secondary,#aab0b9);font-weight:500}
      #gym20ExerciseList .gym20-ex-actions{display:flex;flex:0 0 24px;flex-direction:column;align-items:center;justify-content:center;gap:3px}
      #gym20ExerciseList .gym20-ex-actions button{box-sizing:border-box!important;display:grid!important;place-items:center!important;width:24px!important;min-width:24px!important;max-width:24px!important;height:24px!important;min-height:24px!important;max-height:24px!important;padding:0!important;margin:0!important;border-radius:5px!important;font-size:11px!important;line-height:1!important;white-space:nowrap!important}
      #gym20ExerciseList .gym20-ex-actions button[data-delete-exercise]{width:24px!important;padding:0!important}
      #gym20ExerciseList .gym20-ex-actions button[data-edit-exercise]{color:#f59e0b!important;border-color:rgba(245,158,11,.35)!important;background:rgba(245,158,11,.08)!important}
      #gym20ExerciseList .gym20-ex-admin-row{position:relative!important;display:flex!important;flex-wrap:wrap!important;align-items:flex-start!important;padding:8px 8px 35px!important;min-height:62px!important}
      #gym20ExerciseList .gym20-ex-info{width:100%!important;flex:1 1 100%!important;min-width:0!important}
      #gym20ExerciseList .gym20-ex-actions{position:absolute!important;left:8px!important;right:auto!important;bottom:7px!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:5px!important;width:auto!important;min-width:0!important;max-width:none!important;flex:0 0 auto!important}
      #gym20ExerciseList .gym20-ex-actions button{width:21px!important;min-width:21px!important;max-width:21px!important;height:21px!important;min-height:21px!important;max-height:21px!important;padding:0!important;border-radius:6px!important;border:1px solid rgba(255,255,255,.10)!important;background:rgba(255,255,255,.035)!important;color:#aeb6c2!important;font-size:10px!important;line-height:1!important;box-shadow:none!important;transition:background .15s ease,border-color .15s ease,color .15s ease!important}
      #gym20ExerciseList .gym20-ex-actions button[data-edit-exercise]{color:#d8bd8b!important;border-color:rgba(216,189,139,.22)!important;background:rgba(216,189,139,.055)!important}
      #gym20ExerciseList .gym20-ex-actions button.gym20-ex-restore{color:#8fc9a2!important;border-color:rgba(143,201,162,.2)!important;background:rgba(143,201,162,.05)!important}
      #gym20ExerciseList .gym20-ex-actions button[data-delete-exercise]{color:#d58b8b!important;border-color:rgba(213,139,139,.18)!important;background:rgba(213,139,139,.045)!important}
            #gym20ExerciseList .gym20-ex-actions button svg{display:block!important;width:12px!important;height:12px!important;fill:none!important;stroke:currentColor!important;stroke-width:1.8!important;stroke-linecap:round!important;stroke-linejoin:round!important;pointer-events:none!important}
      #gym20ExerciseList .gym20-ex-actions button{width:23px!important;min-width:23px!important;max-width:23px!important;height:23px!important;min-height:23px!important;max-height:23px!important;border-radius:7px!important;background:rgba(255,255,255,.025)!important;backdrop-filter:blur(8px)!important;-webkit-backdrop-filter:blur(8px)!important}
      #gym20ExerciseList .gym20-ex-actions button[data-edit-exercise]{color:#e2c58f!important;border-color:rgba(226,197,143,.22)!important}
      #gym20ExerciseList .gym20-ex-actions button.gym20-ex-restore{color:#91c9a4!important;border-color:rgba(145,201,164,.2)!important}
      #gym20ExerciseList .gym20-ex-actions button[data-delete-exercise]{color:#d99191!important;border-color:rgba(217,145,145,.18)!important}
#gym20ExerciseList .gym20-ex-actions button:active{transform:scale(.94)!important}
      #gym20ExerciseList .gym20-ex-actions button.gym20-ex-restore{width:24px!important;min-width:24px!important;height:24px!important;min-height:24px!important;padding:0!important;border-radius:5px!important;font:700 14px/1 Arial,sans-serif!important;color:#aeb8c6!important}
      @media(max-width:480px){#gym20ExerciseList .gym20-ex-admin-row{gap:5px;padding:6px!important}#gym20ExerciseList .gym20-ex-title{font-size:9px!important}#gym20ExerciseList .gym20-ex-actions{flex-basis:24px;gap:3px}#gym20ExerciseList .gym20-ex-actions button{width:24px!important;min-width:24px!important;height:24px!important;min-height:24px!important;padding:0!important;font-size:10px!important}}
      #gym20ExerciseList .gym20-ex-info{width:100%;min-width:0}
      #gym20ExerciseList .gym20-ex-title{display:flex!important;flex-wrap:wrap!important;align-items:center!important;width:100%!important;min-width:0!important;font-size:9px!important;line-height:1.6!important;direction:ltr!important;unicode-bidi:isolate!important;text-align:left!important;white-space:normal!important;overflow-wrap:normal!important}
      #gym20ExerciseList .gym20-ex-admin-highlight{display:inline!important;color:#f59e0b!important;-webkit-text-fill-color:#f59e0b!important;font-weight:800!important}
      #gym20ExerciseList .gym20-ex-admin-metrics{display:inline-flex!important;flex:0 0 auto!important;flex-wrap:nowrap!important;align-items:center!important;gap:3px!important;white-space:nowrap!important;direction:ltr!important}
      #gym20ExerciseList .gym20-ex-admin-metric{display:inline-flex!important;flex:0 0 auto!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:center!important;gap:3px!important;white-space:nowrap!important}
      #gym20ExerciseList .gym20-ex-admin-separator{font:700 8px Montserrat,Arial,sans-serif!important;color:#f59e0b!important;flex:0 0 auto!important;margin:0 2px!important;direction:ltr!important}
.gym20-ex-admin-unit{font:700 8px Montserrat,Arial,sans-serif!important;color:#f59e0b!important;text-align:center!important;direction:ltr!important;white-space:nowrap!important}
      #gym20ExerciseList .gym20-ex-admin-number{font:800 9px Montserrat,Arial,sans-serif!important;color:#f59e0b!important;text-align:center!important;direction:ltr!important;font-variant-numeric:tabular-nums!important}
      #gym20ExerciseList .gym20-ex-admin-movement{flex:1 1 auto!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;text-align:left!important;direction:ltr!important;font-size:9px!important;color:#fff!important}
      @media(max-width:480px){#gym20ExerciseList .gym20-ex-title{font-size:9px!important}#gym20ExerciseList .gym20-ex-admin-highlight{font-size:9px!important}}
    
      .gym20-ex-edit-overlay{position:fixed!important;inset:0!important;z-index:2147483000!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:18px!important;padding-top:max(18px,env(safe-area-inset-top))!important;padding-bottom:max(18px,env(safe-area-inset-bottom))!important;background:rgba(5,7,11,.78)!important;backdrop-filter:blur(12px)!important;-webkit-backdrop-filter:blur(12px)!important;box-sizing:border-box!important}
      .gym20-ex-edit-dialog{box-sizing:border-box!important;width:min(100%,390px)!important;max-height:calc(100dvh - 36px)!important;overflow:auto!important;padding:18px!important;border:1px solid rgba(208,180,125,.28)!important;border-radius:18px!important;background:linear-gradient(155deg,rgba(31,35,43,.99),rgba(14,17,23,.99))!important;box-shadow:0 24px 80px rgba(0,0,0,.55),inset 0 1px rgba(255,255,255,.055)!important;color:#f1f3f6!important;font-family:Vazirmatn,Montserrat,sans-serif!important;direction:rtl!important}
      .gym20-ex-edit-top{display:flex!important;align-items:center!important;gap:10px!important;min-width:0!important}
      .gym20-ex-edit-mark{display:grid!important;place-items:center!important;flex:0 0 36px!important;width:36px!important;height:36px!important;border:1px solid rgba(208,180,125,.32)!important;border-radius:11px!important;background:rgba(208,180,125,.09)!important;color:#d8bd8b!important;font-size:19px!important}
      .gym20-ex-edit-top>div{display:flex!important;flex:1!important;flex-direction:column!important;gap:2px!important;min-width:0!important}
      .gym20-ex-edit-top strong{font-size:13px!important;font-weight:800!important;color:#f4f1e9!important}
      .gym20-ex-edit-top small{font:700 8px Montserrat,Arial,sans-serif!important;letter-spacing:1.2px!important;color:#a5aab3!important;direction:ltr!important;text-align:right!important}
      .gym20-ex-edit-close{width:29px!important;height:29px!important;flex:0 0 29px!important;border:1px solid rgba(255,255,255,.1)!important;border-radius:9px!important;background:rgba(255,255,255,.045)!important;color:#cbd0d8!important;font-size:19px!important;line-height:1!important}
      .gym20-ex-edit-hint{margin:14px 0 13px!important;color:#aeb4bf!important;font-size:10px!important;line-height:1.9!important}
      .gym20-ex-edit-label{display:block!important;margin:0 0 6px!important;color:#d8bd8b!important;font-size:10px!important;font-weight:800!important}
      .gym20-ex-edit-input{box-sizing:border-box!important;display:block!important;width:100%!important;min-width:0!important;height:43px!important;padding:0 12px!important;border:1px solid rgba(208,180,125,.35)!important;border-radius:11px!important;outline:none!important;background:rgba(5,8,13,.72)!important;color:#f6f7f9!important;-webkit-text-fill-color:#f6f7f9!important;font:600 12px Vazirmatn,Montserrat,sans-serif!important;direction:auto!important;text-align:start!important;box-shadow:inset 0 1px 4px rgba(0,0,0,.25)!important}
      .gym20-ex-edit-input:focus{border-color:rgba(216,189,139,.78)!important;box-shadow:0 0 0 3px rgba(216,189,139,.09)!important}
      .gym20-ex-edit-preview{display:flex!important;flex-direction:column!important;gap:5px!important;margin-top:11px!important;padding:9px 11px!important;border:1px solid rgba(255,255,255,.075)!important;border-radius:10px!important;background:rgba(255,255,255,.035)!important;min-width:0!important}
      .gym20-ex-edit-preview span{color:#929aa7!important;font-size:8px!important}
      .gym20-ex-edit-preview strong{color:#f59e0b!important;font:800 10px/1.7 Montserrat,Vazirmatn,sans-serif!important;overflow-wrap:anywhere!important;direction:auto!important}
      .gym20-ex-edit-actions{display:flex!important;gap:8px!important;margin-top:16px!important}
      .gym20-ex-edit-actions button{box-sizing:border-box!important;min-height:38px!important;border-radius:10px!important;font:800 10px Vazirmatn,sans-serif!important;cursor:pointer!important}
      .gym20-ex-edit-cancel{flex:1!important;border:1px solid rgba(255,255,255,.12)!important;background:rgba(255,255,255,.045)!important;color:#cbd0d8!important}
      .gym20-ex-edit-save{flex:1.5!important;border:1px solid rgba(208,180,125,.48)!important;background:linear-gradient(135deg,#d8bd8b,#b99a68)!important;color:#17191e!important;box-shadow:0 5px 16px rgba(0,0,0,.2)!important}
      .gym20-ex-edit-save span{margin-right:4px!important}
      @media(max-width:480px){.gym20-ex-edit-overlay{align-items:center!important;padding-left:14px!important;padding-right:14px!important}.gym20-ex-edit-dialog{width:100%!important;padding:16px!important;border-radius:16px!important}.gym20-ex-edit-input{font-size:16px!important;min-height:44px!important}.gym20-ex-edit-actions button{min-height:42px!important}}
      @media(prefers-reduced-motion:no-preference){.gym20-ex-edit-dialog{animation:gym20ExerciseEditIn .18s ease-out both}@keyframes gym20ExerciseEditIn{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}}
      /* Compact frameless exercise action icons */
      #gym20ExerciseList .gym20-ex-actions{gap:7px!important}
      #gym20ExerciseList .gym20-ex-actions button,
      #gym20ExerciseList .gym20-ex-actions button[data-delete-exercise],
      #gym20ExerciseList .gym20-ex-actions button[data-edit-exercise],
      #gym20ExerciseList .gym20-ex-actions button.gym20-ex-restore{
        width:17px!important;min-width:17px!important;max-width:17px!important;
        height:17px!important;min-height:17px!important;max-height:17px!important;
        padding:0!important;margin:0!important;border:0!important;border-radius:0!important;
        background:transparent!important;box-shadow:none!important;
        -webkit-backdrop-filter:none!important;backdrop-filter:none!important;
      }
      #gym20ExerciseList .gym20-ex-actions button svg{width:13px!important;height:13px!important}
      #gym20ExerciseList .gym20-ex-actions button:focus-visible{outline:1px solid currentColor!important;outline-offset:2px!important}

      #gym20ExerciseList .gym20-ex-check{display:inline-flex!important;align-items:center!important;justify-content:flex-start!important;gap:6px!important;width:auto!important;min-width:0!important;min-height:22px!important;padding:0!important;margin:1px 0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;color:#eab308!important;font:700 8px Vazirmatn,sans-serif!important;cursor:pointer!important;text-align:right!important}
      #gym20ExerciseList .gym20-ex-check svg{display:none!important;box-sizing:border-box!important;flex:0 0 16px!important;width:16px!important;height:16px!important;padding:2px!important;border:1.3px solid rgba(203,213,225,.58)!important;border-radius:5px!important;background:rgba(255,255,255,.025)!important;stroke:transparent!important;fill:none!important;stroke-width:2.2!important;stroke-linecap:round!important;stroke-linejoin:round!important;transition:background .16s ease,border-color .16s ease,transform .16s ease!important}
      #gym20ExerciseList .gym20-ex-check.is-completed{color:#86c99b!important}
      #gym20ExerciseList .gym20-ex-check.is-completed svg{border-color:#6fba8a!important;background:linear-gradient(145deg,#347b52,#245b3d)!important;stroke:#f2fff5!important}
      #gym20ExerciseList .gym20-ex-check.is-overdue svg{border-color:rgba(239,68,68,.65)!important}
      #gym20ExerciseList .gym20-ex-check:active svg{transform:scale(.9)!important}
      #gym20ExerciseList .gym20-ex-check:focus-visible{outline:1px solid rgba(203,213,225,.65)!important;outline-offset:3px!important;border-radius:3px!important}
      @media(hover:hover){#gym20ExerciseList .gym20-ex-check:hover svg{border-color:#cbd5e1!important}}

`;


    document.head.appendChild(style);
    const catalogStyle=document.createElement('style');catalogStyle.id='gym20ExerciseCatalogStyle';
    catalogStyle.textContent=`
      #gym20ExerciseCatalog{display:block;min-width:0;margin:0 0 7px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
      #gym20ExerciseCatalog .gym20-ex-catalog-tools{display:flex;flex-direction:column;gap:6px;margin:0 0 7px}#gym20ExerciseCatalog .gym20-ex-catalog-add-toggle,#gym20ExerciseCatalog .gym20-ex-catalog-save{border:1px solid rgba(215,194,142,.35);border-radius:7px;background:#20252d;color:#d7c28e;padding:6px 9px;font:700 9px Vazirmatn,sans-serif;text-align:center}#gym20ExerciseCatalog .gym20-ex-catalog-add-form{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:8px;border:1px solid rgba(215,194,142,.2);border-radius:8px;background:#141820}#gym20ExerciseCatalog .gym20-ex-catalog-add-form[hidden]{display:none}#gym20ExerciseCatalog .gym20-ex-catalog-add-form input,#gym20ExerciseCatalog .gym20-ex-catalog-add-form select{min-width:0;width:100%;height:28px;border:1px solid #596273;border-radius:6px;background:#101318;color:#f8fafc;padding:3px 6px;font:8px Vazirmatn,sans-serif}#gym20ExerciseCatalog .gym20-ex-catalog-add-feedback{grid-column:1/-1;color:#8fd7aa;font:8px Vazirmatn,sans-serif}
      #gym20ExerciseCatalog .gym20-ex-catalog-category{padding:6px 0 3px;color:#cbd5e1;font:700 9px Vazirmatn,sans-serif;text-align:right;border-bottom:1px solid rgba(203,213,225,.16)}
      #gym20ExerciseCatalog .gym20-ex-catalog-scroll{max-height:205px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.4) transparent;padding:0}
      #gym20ExerciseCatalog .gym20-ex-catalog-scroll::-webkit-scrollbar{width:4px}
      #gym20ExerciseCatalog .gym20-ex-catalog-scroll::-webkit-scrollbar-thumb{background:rgba(148,163,184,.38);border-radius:8px}
      #gym20ExerciseCatalog .gym20-ex-catalog-row{box-sizing:border-box;display:grid;grid-template-columns:16px minmax(0,1fr) 38px 38px;align-items:center;gap:5px;min-height:32px;padding:3px 0;border:0;border-bottom:1px solid rgba(148,163,184,.10);border-radius:0;background:transparent;cursor:default}
      #gym20ExerciseCatalog .gym20-ex-catalog-row.is-selected{border-color:rgba(148,163,184,.18);background:rgba(148,163,184,.07)}
      #gym20ExerciseCatalog .gym20-ex-catalog-row>input[type=checkbox]{box-sizing:border-box;width:15px;height:15px;min-width:15px;min-height:15px;margin:0;accent-color:#cbd5e1;justify-self:center}
      #gym20ExerciseCatalog .gym20-ex-catalog-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e2e8f0;font:8px Montserrat,Vazirmatn,sans-serif;direction:ltr;text-align:left}
      #gym20ExerciseCatalog input.gym20-ex-catalog-value,#gym20ExerciseCatalog .gym20-ex-catalog-row>input.gym20-ex-catalog-value{box-sizing:border-box!important;display:block!important;visibility:visible!important;opacity:1!important;position:static!important;inset:auto!important;float:none!important;flex:none!important;width:100%!important;min-width:0!important;max-width:none!important;height:23px!important;min-height:23px!important;margin:0!important;padding:1px 2px!important;border:1px solid #8994a3!important;border-radius:6px!important;background:#101318!important;color:#f8fafc!important;font:800 8px Montserrat,Vazirmatn,sans-serif!important;text-align:center!important;direction:ltr!important;appearance:none!important;-webkit-appearance:none!important}#gym20ExerciseCatalog input.gym20-ex-reps{grid-column:3!important}#gym20ExerciseCatalog input.gym20-ex-hold{grid-column:4!important}#gym20ExerciseCatalog input.gym20-ex-catalog-value::placeholder{color:#aeb8c6!important;opacity:1!important;font:700 7px Montserrat,Vazirmatn,sans-serif!important}
      
      #gym20ExerciseCatalog input.gym20-ex-catalog-value:focus{outline:1px solid #cbd5e1!important;outline-offset:1px!important;border-color:#cbd5e1!important}
      @media(max-width:520px){#gym20ExerciseCatalog .gym20-ex-catalog-row{display:grid!important;grid-template-columns:15px minmax(64px,1fr) 34px 34px!important;grid-template-rows:30px!important;align-items:center!important;column-gap:4px!important;row-gap:0!important;min-height:34px!important;width:100%!important;min-width:0!important;overflow:visible!important}#gym20ExerciseCatalog .gym20-ex-catalog-row>input[type=checkbox]{display:block!important;grid-column:1!important;grid-row:1!important;justify-self:center!important;width:14px!important;height:14px!important;min-width:14px!important;min-height:14px!important}#gym20ExerciseCatalog .gym20-ex-catalog-name{display:block!important;visibility:visible!important;opacity:1!important;grid-column:2!important;grid-row:1!important;min-width:0!important;width:100%!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;font-size:8px!important;line-height:1.4!important}#gym20ExerciseCatalog input.gym20-ex-reps{display:block!important;visibility:visible!important;opacity:1!important;grid-column:3!important;grid-row:1!important;width:34px!important;min-width:34px!important;max-width:34px!important;height:22px!important;min-height:22px!important;font-size:7px!important}#gym20ExerciseCatalog input.gym20-ex-hold{display:block!important;visibility:visible!important;opacity:1!important;grid-column:4!important;grid-row:1!important;width:34px!important;min-width:34px!important;max-width:34px!important;height:22px!important;min-height:22px!important;font-size:7px!important}}
      /* Checkbox only: selected Soft 3D square, without changing its catalog row */
      #gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]{
        -webkit-appearance:none!important;appearance:none!important;
        box-sizing:border-box!important;display:block!important;position:relative!important;
        width:16px!important;height:16px!important;min-width:16px!important;min-height:16px!important;
        margin:0!important;padding:0!important;border:1px solid #707b86!important;
        border-radius:4px!important;background:#202830!important;
        background-image:none!important;accent-color:transparent!important;cursor:pointer!important;
        box-shadow:2px 2px 4px rgba(0,0,0,.34),-1px -1px 3px rgba(255,255,255,.035),inset 1px 1px 2px rgba(255,255,255,.045)!important;
        transition:transform .16s cubic-bezier(.2,.8,.2,1),background-color .16s ease,border-color .16s ease,box-shadow .16s ease!important;
        transform:translateZ(0)
      }
      #gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]:checked{
        border:1.5px solid #d2bb91!important;
        border-radius:4px!important;
        background:#29323b!important;
        background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3.8 8.2 2.6 2.6 5.8-5.8' fill='none' stroke='%23d8c39c' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")!important;
        background-position:center!important;background-repeat:no-repeat!important;background-size:62% 62%!important;
        box-shadow:inset 1.5px 1.5px 3px rgba(0,0,0,.38),inset -1px -1px 2px rgba(255,255,255,.035)!important
      }
      #gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]:hover{border-color:#d2bb91!important}
      #gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]:focus-visible{outline:2px solid rgba(210,187,145,.58)!important;outline-offset:3px!important}
      #gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]:active{
        transform:scale(.88)!important;
        box-shadow:inset 2px 2px 4px rgba(0,0,0,.42),inset -1px -1px 2px rgba(255,255,255,.03)!important
      }
      @media(max-width:520px){#gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]{width:15px!important;height:15px!important;min-width:15px!important;min-height:15px!important}}
      @media(prefers-reduced-motion:reduce){#gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]{transition:none!important}}
      @media(max-width:520px){#gym20ExerciseCatalog .gym20-ex-catalog-row>input[type="checkbox"]{width:15px!important;height:15px!important;min-width:15px!important;min-height:15px!important}}

    `;
    document.head.appendChild(catalogStyle);
    const orderStyle=document.createElement('style');
    orderStyle.id='gym20ExerciseOrderStyle';
    orderStyle.textContent='#gym20ExerciseList .gym20-ex-admin-row[data-exercise-sortable="true"]{cursor:grab!important;touch-action:pan-x!important;user-select:none!important;-webkit-user-select:none!important}#gym20ExerciseList .gym20-exercise-drag-placeholder{box-sizing:border-box;border:1px dashed rgba(190,165,112,.55);border-radius:12px;background:rgba(190,165,112,.07);pointer-events:none}#gym20ExerciseList .gym20-ex-admin-row[data-exercise-sortable="true"]:active{cursor:grabbing!important}#gym20ExerciseList .gym20-ex-admin-row.is-dragging{pointer-events:none!important;opacity:1!important;border-color:rgba(190,165,112,.78)!important;box-shadow:0 14px 34px rgba(0,0,0,.38)!important;backface-visibility:hidden!important;cursor:grabbing!important}#gym20ExerciseList .gym20-ex-admin-row.is-drop-target{border-color:rgba(96,165,250,.75)!important;box-shadow:inset 0 0 0 1px rgba(96,165,250,.22)!important}';
    document.head.appendChild(orderStyle);
    window.loadExerciseStudents = loadExerciseStudents;
    window.loadStudentExercisesAdmin = loadStudentExercisesAdmin;
    window.gym20ExerciseTabReady = true;
    const termSelect = $('gym20ExerciseTermSelect');
    select.addEventListener('change', async () => {
      const revision=++selectionRevision;
      currentStudentId = select.value;
      currentTermId = '';
      if (!currentStudentId) {
        if (termSelect) { termSelect.innerHTML = '<option value="">ابتدا هنرجو را انتخاب کنید</option>'; termSelect.disabled = true; }
        if (list) list.innerHTML = '';
        say('');
        return;
      }
      await loadStudentTermsForExercises(currentStudentId);
      if(revision!==selectionRevision)return;
      await loadStudentExercisesAdmin();
    });
    termSelect?.addEventListener('change', () => {
      selectionRevision++;
      currentTermId = termSelect.value;
      loadStudentExercisesAdmin();
    });
    add.type = 'button';
    add.addEventListener('click', addExercise);
    let catalogSelectionSequence=0;
    catalogPicker?.addEventListener('change',event=>{
      const checkbox=event.target.closest('[data-catalog-exercise]');
      if(!checkbox||!catalogPicker.contains(checkbox))return;
      if(checkbox.checked)checkbox.dataset.selectionOrder=String(++catalogSelectionSequence);
      else delete checkbox.dataset.selectionOrder;
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); addExercise(); }
    });
    let exerciseDrag=null;
    const restoreExerciseDrag=()=>{
      if(!exerciseDrag)return null;
      const drag=exerciseDrag;
      if(drag.holdTimer)window.clearTimeout(drag.holdTimer);
      if(drag.frame)window.cancelAnimationFrame(drag.frame);
      if(drag.placeholder&&drag.placeholder.isConnected)drag.placeholder.replaceWith(drag.row);
      if(drag.originalStyle===null)drag.row.removeAttribute('style');
      else if(drag.originalStyle!==undefined)drag.row.setAttribute('style',drag.originalStyle);
      drag.row.classList.remove('is-dragging');
      list.querySelectorAll('.gym20-ex-admin-row').forEach(item=>item.classList.remove('is-drop-target'));
      exerciseDrag=null;
      return drag;
    };
    const activateExerciseDrag=drag=>{
      if(!drag||exerciseDrag!==drag||drag.active)return;
      drag.active=true;
      const rect=drag.row.getBoundingClientRect();
      const placeholder=document.createElement('div');
      placeholder.className='gym20-exercise-drag-placeholder';
      placeholder.style.height=rect.height+'px';
      placeholder.style.width=rect.width+'px';
      placeholder.style.flex='0 0 '+rect.height+'px';
      drag.placeholder=placeholder;
      drag.originalStyle=drag.row.getAttribute('style');
      // Anchor the card to the finger's latest position after the long-press
      // delay so tiny touch drift does not make the card jump on activation.
      drag.offsetX=drag.lastX-rect.left;
      drag.offsetY=drag.lastY-rect.top;
      const sortableRows=Array.from(list.querySelectorAll('.gym20-ex-admin-row[data-exercise-sortable="true"]'));
      const firstSortable=sortableRows[0]?.getBoundingClientRect();
      const lastSortable=sortableRows[sortableRows.length-1]?.getBoundingClientRect();
      drag.minTop=firstSortable?firstSortable.top:rect.top;
      drag.maxBottom=lastSortable?lastSortable.bottom:rect.bottom;
      drag.rowHeight=rect.height;
      // Lock the selected card to its original horizontal position for the whole drag.
      drag.baseLeft=rect.left;
      drag.rowWidth=rect.width;
      drag.baseTop=rect.top;
      drag.row.parentNode.insertBefore(placeholder,drag.row);
      drag.row.style.setProperty('position','fixed','important');
      drag.row.style.setProperty('left',drag.baseLeft+'px','important');
      drag.row.style.setProperty('top',rect.top+'px','important');
      drag.row.style.setProperty('width',drag.rowWidth+'px','important');
      drag.row.style.setProperty('height',rect.height+'px','important');
      drag.row.style.setProperty('margin','0','important');
      drag.row.style.setProperty('z-index','99999','important');
      drag.row.style.setProperty('pointer-events','none','important');
      drag.row.style.setProperty('transform','translate3d(0,0,0)','important');
      drag.row.style.setProperty('transition','none','important');
      drag.row.style.setProperty('will-change','transform','important');
      // Keep the floating row inside its list so all existing scoped card styles remain active.
      drag.row.classList.add('is-dragging');
    };
    const updateExerciseDrag=drag=>{
      if(!drag||!drag.active||exerciseDrag!==drag)return;
      // Keep the full card inside the first/last sortable exercise rows; never translate horizontally.
      const minTop=drag.minTop;
      const maxTop=Math.max(minTop,drag.maxBottom-drag.rowHeight);
      const nextTop=Math.min(maxTop,Math.max(minTop,drag.lastY-drag.offsetY));
      const dy=nextTop-drag.baseTop;
      drag.row.style.setProperty('left',drag.baseLeft+'px','important');
      drag.row.style.setProperty('transform','translate3d(0,'+dy+'px,0)','important');
      drag.moved=drag.moved||Math.abs(dy)>=5;
      const hitX=drag.baseLeft+(drag.rowWidth/2);
      const hitY=Math.min(drag.maxBottom-1,Math.max(drag.minTop+1,nextTop+(drag.rowHeight/2)));
      const under=document.elementFromPoint(hitX,hitY);
      const target=under&&under.closest?under.closest('.gym20-ex-admin-row[data-exercise-sortable="true"]'):null;
      if(target&&target!==drag.row&&target.parentNode===list){
        const rect=target.getBoundingClientRect();
        // Use the dragged card's center, not the raw finger point, to avoid
        // threshold flicker when a touch wobbles around a row boundary.
        const dragCenterY=nextTop+(drag.rowHeight/2);
        const midpoint=rect.top+(rect.height/2);
        const thresholdDelta=dragCenterY-midpoint;
        // Keep the current placeholder position inside an 8px dead zone so
        // tiny finger tremors cannot flip the same pair of rows back and forth.
        if(Math.abs(thresholdDelta)>8){
          const before=thresholdDelta<0;
          const next=before?target:target.nextSibling;
          if(drag.placeholder!==next&&drag.placeholder!==target){
            const siblings=Array.from(list.querySelectorAll('.gym20-ex-admin-row[data-exercise-sortable="true"]'));
            const first=new Map(siblings.map(item=>[item,item.getBoundingClientRect()]));
            // Freeze an in-flight FLIP at its current visual position before measuring the next move.
            siblings.forEach(item=>item.getAnimations().forEach(animation=>animation.cancel()));
            list.insertBefore(drag.placeholder,next);
            siblings.forEach(item=>{
              const a=first.get(item),b=item.getBoundingClientRect();
              const dx=a.left-b.left,dy=a.top-b.top;
              if(Math.abs(dx)+Math.abs(dy)>1){
                item.animate(
                  [{transform:'translate3d('+dx+'px,'+dy+'px,0)'},{transform:'translate3d(0,0,0)'}],
                  {duration:190,easing:'cubic-bezier(.22,.75,.25,1)'}
                );
              }
            });
          }
        }
        list.querySelectorAll('.gym20-ex-admin-row').forEach(item=>item.classList.toggle('is-drop-target',item===target));
      }
    };
    list.addEventListener('pointerdown',event=>{
      if(event.button!==undefined&&event.button!==0)return;
      if(event.target.closest('button,a,input,select,textarea,[role="button"],.gym20-ex-actions,.gym20-ex-status'))return;
      const row=event.target.closest('.gym20-ex-admin-row[data-exercise-sortable="true"]');
      if(!row)return;
      const touch=event.pointerType==='touch';
      const drag={
        id:row.dataset.exerciseId,row,pointerId:event.pointerId,
        startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastY:event.clientY,
        moved:false,active:false,holdTimer:null,placeholder:null,
        originalStyle:undefined,frame:0
      };
      exerciseDrag=drag;
      if(touch)drag.holdTimer=window.setTimeout(()=>activateExerciseDrag(drag),420);
      else activateExerciseDrag(drag);
    });
    document.addEventListener('pointermove',event=>{
      const drag=exerciseDrag;
      if(!drag||event.pointerId!==drag.pointerId)return;
      if(!drag.active){
        drag.lastX=event.clientX;
        drag.lastY=event.clientY;
        // Ignore normal finger tremor during the long press; cancel only when
        // the user clearly starts scrolling or moving away before activation.
        if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>18)restoreExerciseDrag();
        return;
      }
      drag.lastX=event.clientX;
      drag.lastY=event.clientY;
      if(!drag.frame)drag.frame=window.requestAnimationFrame(()=>{
        drag.frame=0;
        updateExerciseDrag(drag);
      });
      event.preventDefault();
    },{passive:false});
    const finishExerciseDrag=async event=>{
      if(!exerciseDrag||event.pointerId!==exerciseDrag.pointerId)return;
      const drag=exerciseDrag;
      if(drag.holdTimer)window.clearTimeout(drag.holdTimer);
      if(!drag.active||!drag.moved){restoreExerciseDrag();return;}
      drag.lastX=event.clientX;
      drag.lastY=event.clientY;
      if(drag.frame){window.cancelAnimationFrame(drag.frame);drag.frame=0;}
      updateExerciseDrag(drag);
      const sortableNodes=Array.from(list.querySelectorAll('.gym20-exercise-drag-placeholder,.gym20-ex-admin-row[data-exercise-sortable="true"]'));
      const targetPosition=sortableNodes.indexOf(drag.placeholder);
      drag.placeholder.replaceWith(drag.row);
      if(drag.originalStyle===null)drag.row.removeAttribute('style');
      else if(drag.originalStyle!==undefined)drag.row.setAttribute('style',drag.originalStyle);
      drag.row.classList.remove('is-dragging');
      list.querySelectorAll('.gym20-ex-admin-row').forEach(item=>item.classList.remove('is-drop-target'));
      exerciseDrag=null;
      if(targetPosition>=0)await moveExerciseToPosition(drag.id,targetPosition);
    };
    document.addEventListener('pointerup',finishExerciseDrag);
    document.addEventListener('pointercancel',event=>{
      if(exerciseDrag&&event.pointerId===exerciseDrag.pointerId)restoreExerciseDrag();
    });
    list.addEventListener('click', event => {
      const move = event.target.closest('[data-move-exercise]');
      if(move){moveExercise(move.dataset.moveExercise,Number(move.dataset.direction));return;}
      const toggle = event.target.closest('[data-toggle-exercise]');
      if (toggle) { toggleExercise(toggle.dataset.toggleExercise, toggle.dataset.completed === 'true'); return; }
      const edit = event.target.closest('[data-edit-exercise]');
      if (edit) { editExercise(edit.dataset.editExercise, edit.dataset.title); return; }
      const button = event.target.closest('[data-delete-exercise]');
      if (button) deleteExercise(button.dataset.deleteExercise);
    });
    list.addEventListener('keydown', event => {
      const status = event.target.closest('.gym20-ex-status[role="button"]');
      if (!status || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      toggleExercise(status.dataset.toggleExercise, status.dataset.completed === 'true');
    });
    $('gym20ExercisePushToggle').addEventListener('click',toggleExercisePush);
    window.addEventListener('gym20:owner-authorized', () => {
      if (authContext().authorized) {
        loadExerciseStudents().then(syncCurrentStudentContext);
        syncExercisePushStatus();
      }
    });
    window.addEventListener('gym20:students-loaded', () => {
      if (authContext().authorized) loadExerciseStudents().then(syncCurrentStudentContext);
    });
    window.addEventListener('gym20:student-selected',event=>syncIntegratedStudent(event.detail||{}));
    window.addEventListener('gym20:student-term-selected',event=>syncIntegratedTerm(event.detail||{}));
    window.addEventListener('gym20:exercise-tab-opened', () => {
      if (!authContext().authorized) return;
      if (window.gym20SelectedStudentContext?.studentId) syncCurrentStudentContext();
      else if (!students.length) loadExerciseStudents();
      syncExercisePushStatus();
    });
    // Refresh the individual exercise list when the Tehran calendar date changes.
    let lastExerciseArchiveDate = tehranDateKey(Date.now());
    window.setInterval(() => {
      const currentDate = tehranDateKey(Date.now());
      if (currentDate === lastExerciseArchiveDate) return;
      lastExerciseArchiveDate = currentDate;
      if (authContext().authorized && currentStudentId && currentTermId) loadStudentExercisesAdmin();
    }, 10000);
    // The student/term workspace can be selected before this lazy module finishes loading.
    // Always hydrate the current selection after the student list is ready, even though the
    // legacy exercisesTab itself is intentionally hidden inside the integrated workspace.
    if (authContext().authorized) {
      loadExerciseStudents().then(syncCurrentStudentContext);
      syncExercisePushStatus();
    }
    window.gym20ExerciseModuleMounted = true;
  }
  function mount() {
    try {
      mountCore();
    } catch (error) {
      const detail=error && (error.stack || error.message) ? String(error.stack || error.message) : String(error);
      window.gym20ExerciseModuleError='خطای اجرای ماژول تمرین: '+detail.slice(0,900);
      console.error('[GYM20] Exercise module mount failed:',error);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
  else mount();
})()