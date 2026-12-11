-- Add the Handstand Push-Up capacity goal to existing student configurations.
update gym20.student_training_goals g
set goals = g.goals || jsonb_build_array(jsonb_build_object(
  'id','handstand_pushups',
  'name','Handstand Push-Up',
  'target',10,
  'unit','reps',
  'keywords',jsonb_build_array('handstand push-up','handstand push up','handstandpushup','هنداستند پوش آپ','هند استند پوش آپ')
)), updated_at = now()
where not exists (
  select 1 from jsonb_array_elements(g.goals) existing_goal
  where existing_goal->>'id' = 'handstand_pushups'
);

-- Return completed volume and progress, but never expose the configured target.
-- Push-Up and Handstand Push-Up are deliberately separated to prevent double counting.
create or replace function gym20.get_student_training_goals_by_code(p_code text)
returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare
  v_student_id uuid; v_goals jsonb; v_deadline_days integer; v_started_at timestamptz;
  v_metrics jsonb := '[]'::jsonb; v_goal jsonb; v_keywords jsonb; v_target numeric;
  v_done numeric; v_percent numeric; v_unit text; v_overall numeric; v_deadline timestamptz;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{12}$' then
    return jsonb_build_object('configured',false,'metrics','[]'::jsonb,'overall_percent',0);
  end if;
  select l.student_id into v_student_id
  from gym20.student_public_links l where l.code=lower(p_code) limit 1;
  if v_student_id is null then
    return jsonb_build_object('configured',false,'metrics','[]'::jsonb,'overall_percent',0);
  end if;
  select g.goals,g.deadline_days,g.started_at
  into v_goals,v_deadline_days,v_started_at
  from gym20.student_training_goals g where g.student_id=v_student_id;
  if v_goals is null then
    v_goals:=jsonb_build_array(
      jsonb_build_object('id','pushups','name','Push-Up','target',500,'unit','reps','keywords',jsonb_build_array('push-up','push up','pushup','pushups','پوش آپ','پوش‌آپ')),
      jsonb_build_object('id','pullups','name','Pull-Up','target',250,'unit','reps','keywords',jsonb_build_array('pull-up','pull up','pullup','pullups','پول آپ','پول‌آپ','بارفیکس')),
      jsonb_build_object('id','handstand_pushups','name','Handstand Push-Up','target',10,'unit','reps','keywords',jsonb_build_array('handstand push-up','handstand push up','handstandpushup','هنداستند پوش آپ','هند استند پوش آپ')),
      jsonb_build_object('id','squats','name','Squat','target',400,'unit','reps','keywords',jsonb_build_array('squat','squats','اسکات')),
      jsonb_build_object('id','handstand','name','Handstand Hold','target',3600,'unit','seconds','keywords',jsonb_build_array('handstand','hand stand','هنداستند','هند استند')),
      jsonb_build_object('id','plank','name','Plank','target',3600,'unit','seconds','keywords',jsonb_build_array('plank','پلانک'))
    );
    v_deadline_days:=10;
    v_started_at:=now();
  end if;

  for v_goal in select value from jsonb_array_elements(v_goals) loop
    v_target:=greatest(1,coalesce(nullif(v_goal->>'target','')::numeric,1));
    v_unit:=case when v_goal->>'unit'='seconds' then 'seconds' else 'reps' end;
    v_keywords:=case
      when jsonb_typeof(v_goal->'keywords')='array' and jsonb_array_length(v_goal->'keywords')>0 then v_goal->'keywords'
      else jsonb_build_array(coalesce(v_goal->>'name',''))
    end;

    select coalesce(sum(case when v_unit='seconds' then
      coalesce(
        nullif((regexp_match(lower(e.title),'(?:secs?|seconds?|ثانیه(?:‌ای)?)\s*[:：=-]?\s*([0-9]+(?:\.[0-9]+)?)'))[1],'')::numeric,
        nullif((regexp_match(lower(e.title),'([0-9]+(?:\.[0-9]+)?)\s*(?:secs?|seconds?|ثانیه(?:‌ای)?)'))[1],'')::numeric,
        nullif((regexp_match(lower(e.title),'(?:mins?|minutes?|دقیقه)\s*[:：=-]?\s*([0-9]+(?:\.[0-9]+)?)'))[1],'')::numeric*60,
        nullif((regexp_match(lower(e.title),'([0-9]+(?:\.[0-9]+)?)\s*(?:mins?|minutes?|دقیقه)'))[1],'')::numeric*60,0)
      else coalesce(
        nullif((regexp_match(lower(e.title),'(?:reps?|repetitions?|تکرار|بار)\s*[:：=-]?\s*([0-9]+(?:\.[0-9]+)?)'))[1],'')::numeric,
        nullif((regexp_match(lower(e.title),'([0-9]+(?:\.[0-9]+)?)\s*(?:reps?|repetitions?|تکرار|بار)'))[1],'')::numeric,
        nullif((regexp_match(lower(e.title),'([0-9]+(?:\.[0-9]+)?)\s*$'))[1],'')::numeric,0)
      end),0) into v_done
    from gym20.student_exercises e
    where e.student_id=v_student_id and e.is_completed=true
      and (
        case
          when v_goal->>'id'='pushups' then
            regexp_replace(lower(e.title),'[[:space:]‌_-]','','g') like '%pushup%'
            and regexp_replace(lower(e.title),'[[:space:]‌_-]','','g') not like '%handstandpushup%'
          when v_goal->>'id'='handstand_pushups' then
            regexp_replace(lower(e.title),'[[:space:]‌_-]','','g') like '%handstandpushup%'
          when v_goal->>'id'='handstand' then
            regexp_replace(lower(e.title),'[[:space:]‌_-]','','g') like '%handstand%'
            and regexp_replace(lower(e.title),'[[:space:]‌_-]','','g') not like '%handstandpushup%'
            and regexp_replace(lower(e.title),'[[:space:]‌_-]','','g') not like '%handstandwalk%'
            and regexp_replace(lower(e.title),'[[:space:]‌_-]','','g') not like '%handstandpress%'
          else exists(
            select 1 from jsonb_array_elements_text(v_keywords) as kw(keyword)
            where length(btrim(kw.keyword))>0
              and regexp_replace(lower(e.title),'[[:space:]‌_-]','','g')
                like '%'||regexp_replace(lower(btrim(kw.keyword)),'[[:space:]‌_-]','','g')||'%'
          )
        end
      );

    v_percent:=least(100,round((v_done/v_target)*100,1));
    v_metrics:=v_metrics||jsonb_build_array(jsonb_build_object(
      'id',v_goal->>'id','name',v_goal->>'name','unit',v_unit,
      'completed',round(v_done,1),'percent',v_percent
    ));
  end loop;

  select coalesce(round(avg((value->>'percent')::numeric),1),0)
  into v_overall from jsonb_array_elements(v_metrics);
  v_deadline:=v_started_at+make_interval(days=>v_deadline_days);
  return jsonb_build_object(
    'configured',true,'metrics',v_metrics,'overall_percent',v_overall,
    'deadline_at',v_deadline,
    'remaining_seconds',greatest(0,floor(extract(epoch from(v_deadline-now()))))
  );
end;
$function$;
revoke all on function gym20.get_student_training_goals_by_code(text) from public;
grant execute on function gym20.get_student_training_goals_by_code(text) to anon,authenticated;
