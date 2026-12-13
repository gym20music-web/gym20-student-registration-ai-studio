CREATE OR REPLACE FUNCTION gym20.get_student_training_goals_by_code_for_exercises(p_code text, p_exercise_ids uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_student_id uuid;
  v_goals jsonb;
  v_deadline_days integer;
  v_started_at timestamptz;
  v_metrics jsonb := '[]'::jsonb;
  v_goal jsonb;
  v_keywords jsonb;
  v_target numeric;
  v_done numeric;
  v_percent numeric;
  v_unit text;
  v_overall numeric;
  v_deadline timestamptz;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{12}$' then
    return jsonb_build_object('configured',false,'metrics','[]'::jsonb,'overall_percent',0);
  end if;

  select l.student_id into v_student_id
  from gym20.student_public_links l
  where l.code=lower(p_code)
  limit 1;

  if v_student_id is null then
    return jsonb_build_object('configured',false,'metrics','[]'::jsonb,'overall_percent',0);
  end if;

  select g.goals,g.deadline_days,g.started_at
  into v_goals,v_deadline_days,v_started_at
  from gym20.student_training_goals g
  where g.student_id=v_student_id;

  if v_goals is null then
    v_goals:=jsonb_build_array(
      jsonb_build_object('id','pushups','name','Push-Up','target',500,'unit','reps','keywords',jsonb_build_array('push-up','push up','pushup','pushups','پوش آپ','پوش‌آپ')),
      jsonb_build_object('id','pullups','name','Pull-Up','target',250,'unit','reps','keywords',jsonb_build_array('pull-up','pull up','pullup','pullups','پول آپ','پول‌آپ','بارفیکس')),
      jsonb_build_object('id','handstand_pushups','name','Handstand Push-Up','target',100,'unit','reps','keywords',jsonb_build_array('handstand push-up','handstand push up','handstandpushup','هنداستند پوش آپ','هند استند پوش آپ')),
      jsonb_build_object('id','squats','name','Squat','target',400,'unit','reps','keywords',jsonb_build_array('squat','squats','اسکات')),
      jsonb_build_object('id','handstand','name','Handstand','target',3600,'unit','seconds','keywords',jsonb_build_array('handstand','hand stand','هنداستند','هند استند')),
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

    with exercise_rows as (
      select
        e.*,
        translate(lower(e.title),'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789') as normalized_title,
        regexp_replace(
          translate(lower(e.title),'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789'),
          '[[:space:]‌_-]','','g'
        ) as normalized_name
      from gym20.student_exercises e
      where e.student_id=v_student_id and e.is_completed=true and e.id=any(coalesce(p_exercise_ids, array[]::uuid[]))
    ),
    parsed_exercises as (
      select
        e.*,
        coalesce(
          nullif((regexp_match(e.normalized_title,'(?:reps?|repetitions?|تکرار|بار)[[:space:]]*[:：=-]?[[:space:]]*([0-9]+(?:[.][0-9]+)?)'))[1],'')::numeric,
          nullif((regexp_match(e.normalized_title,'([0-9]+(?:[.][0-9]+)?)[[:space:]]*(?:reps?|repetitions?|تکرار|بار)'))[1],'')::numeric,
          nullif((regexp_match(e.normalized_title,'([0-9]+(?:[.][0-9]+)?)[[:space:]]*$'))[1],'')::numeric
        ) as reps_value,
        coalesce(
          nullif((regexp_match(e.normalized_title,'(?:secs?|seconds?|ثانیه(?:‌ای)?)[[:space:]]*[:：=-]?[[:space:]]*([0-9]+(?:[.][0-9]+)?)'))[1],'')::numeric,
          nullif((regexp_match(e.normalized_title,'([0-9]+(?:[.][0-9]+)?)[[:space:]]*(?:secs?|seconds?|ثانیه(?:‌ای)?)'))[1],'')::numeric,
          nullif((regexp_match(e.normalized_title,'(?:mins?|minutes?|دقیقه)[[:space:]]*[:：=-]?[[:space:]]*([0-9]+(?:[.][0-9]+)?)'))[1],'')::numeric*60,
          nullif((regexp_match(e.normalized_title,'([0-9]+(?:[.][0-9]+)?)[[:space:]]*(?:mins?|minutes?|دقیقه)'))[1],'')::numeric*60
        ) as seconds_value
      from exercise_rows e
    )
    select coalesce(sum(
      case
        when v_unit='seconds' and v_goal->>'id'='handstand' then
          case
            when e.reps_value>0 and e.seconds_value>0 then e.reps_value*e.seconds_value
            else coalesce(e.seconds_value,0)
          end
        when v_unit='seconds' then coalesce(e.seconds_value,0)
        else coalesce(e.reps_value,0)
      end
    ),0) into v_done
    from parsed_exercises e
    where case
      when v_goal->>'id'='pushups' then
        e.normalized_name like '%pushup%'
        and e.normalized_name not like '%handstandpushup%'
      when v_goal->>'id'='handstand_pushups' then
        e.normalized_name like '%handstandpushup%'
      when v_goal->>'id'='handstand' then
        e.normalized_name like '%handstand%'
        and e.normalized_name not like '%headstand%'
        and e.normalized_name not like '%handstandpushup%'
        and e.normalized_name not like '%handstandwalk%'
        and e.normalized_name not like '%handstandpress%'
      else exists(
        select 1
        from jsonb_array_elements_text(v_keywords) as kw(keyword)
        where length(btrim(kw.keyword))>0
          and e.normalized_name like '%'||
            regexp_replace(
              translate(lower(btrim(kw.keyword)),'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789'),
              '[[:space:]‌_-]','','g'
            )||'%'
      )
    end;

    v_percent:=least(100,round((v_done/v_target)*100,1));
    v_metrics:=v_metrics||jsonb_build_array(jsonb_build_object(
      'id',v_goal->>'id',
      'name',case when v_goal->>'id'='handstand' then 'Handstand' else v_goal->>'name' end,
      'unit',v_unit,
      'completed',round(v_done,1),
      'percent',v_percent
    ));
  end loop;

  select coalesce(round(avg((value->>'percent')::numeric),1),0)
  into v_overall
  from jsonb_array_elements(v_metrics);

  v_deadline:=v_started_at+make_interval(days=>v_deadline_days);
  return jsonb_build_object(
    'configured',true,
    'metrics',v_metrics,
    'overall_percent',v_overall,
    'deadline_at',v_deadline,
    'remaining_seconds',greatest(0,floor(extract(epoch from(v_deadline-now()))))
  );
end;
$function$;

revoke all on function gym20.get_student_training_goals_by_code_for_exercises(text,uuid[]) from public;
grant execute on function gym20.get_student_training_goals_by_code_for_exercises(text,uuid[]) to anon,authenticated;
