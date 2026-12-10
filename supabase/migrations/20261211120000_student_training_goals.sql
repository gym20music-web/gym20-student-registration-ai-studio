create table if not exists gym20.student_training_goals (
  student_id uuid primary key references gym20.students(id) on delete cascade,
  goals jsonb not null default '[]'::jsonb,
  deadline_days integer not null default 10 check (deadline_days between 1 and 365),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_training_goals_goals_array check (jsonb_typeof(goals) = 'array')
);

alter table gym20.student_training_goals enable row level security;
drop policy if exists student_training_goals_owner_all on gym20.student_training_goals;
create policy student_training_goals_owner_all
  on gym20.student_training_goals
  for all to authenticated
  using (gym20.is_active_owner())
  with check (gym20.is_active_owner());

grant select, insert, update, delete on gym20.student_training_goals to authenticated;
revoke all on gym20.student_training_goals from anon;

create or replace function gym20.get_student_training_goals_by_code(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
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
    return jsonb_build_object('configured', false, 'metrics', '[]'::jsonb, 'overall_percent', 0);
  end if;

  select l.student_id into v_student_id
  from gym20.student_public_links l
  where l.code = lower(p_code)
  limit 1;

  if v_student_id is null then
    return jsonb_build_object('configured', false, 'metrics', '[]'::jsonb, 'overall_percent', 0);
  end if;

  select g.goals, g.deadline_days, g.started_at
    into v_goals, v_deadline_days, v_started_at
  from gym20.student_training_goals g
  where g.student_id = v_student_id;

  if v_goals is null then
    return jsonb_build_object('configured', false, 'metrics', '[]'::jsonb, 'overall_percent', 0);
  end if;

  for v_goal in select value from jsonb_array_elements(v_goals)
  loop
    v_target := greatest(1, coalesce(nullif(v_goal->>'target','')::numeric, 1));
    v_unit := case when v_goal->>'unit' = 'seconds' then 'seconds' else 'reps' end;
    v_keywords := case
      when jsonb_typeof(v_goal->'keywords') = 'array' and jsonb_array_length(v_goal->'keywords') > 0 then v_goal->'keywords'
      else jsonb_build_array(coalesce(v_goal->>'name',''))
    end;
    select coalesce(sum(
      case
        when v_unit = 'seconds' then
          coalesce(
            nullif((regexp_match(lower(e.title), '(?:secs?|seconds?|ثانیه(?:‌ای)?)\s*[:：=-]?\s*([0-9]+(?:\.[0-9]+)?)'))[1], '')::numeric,
            nullif((regexp_match(lower(e.title), '([0-9]+(?:\.[0-9]+)?)\s*(?:secs?|seconds?|ثانیه(?:‌ای)?)'))[1], '')::numeric,
            nullif((regexp_match(lower(e.title), '(?:mins?|minutes?|دقیقه)\s*[:：=-]?\s*([0-9]+(?:\.[0-9]+)?)'))[1], '')::numeric * 60,
            nullif((regexp_match(lower(e.title), '([0-9]+(?:\.[0-9]+)?)\s*(?:mins?|minutes?|دقیقه)'))[1], '')::numeric * 60,
            0
          )
        else
          coalesce(
            nullif((regexp_match(lower(e.title), '(?:reps?|repetitions?|تکرار|بار)\s*[:：=-]?\s*([0-9]+(?:\.[0-9]+)?)'))[1], '')::numeric,
            nullif((regexp_match(lower(e.title), '([0-9]+(?:\.[0-9]+)?)\s*(?:reps?|repetitions?|تکرار|بار)'))[1], '')::numeric,
            nullif((regexp_match(lower(e.title), '([0-9]+(?:\.[0-9]+)?)\s*$'))[1], '')::numeric,
            0
          )
      end
    ),0) into v_done
    from gym20.student_exercises e
    where e.student_id = v_student_id
      and e.is_completed = true
      and exists (
        select 1
        from jsonb_array_elements_text(v_keywords) keyword
        where length(btrim(keyword)) > 0
          and lower(e.title) like '%' || lower(btrim(keyword)) || '%'
      );

    v_percent := least(100, round((v_done / v_target) * 100, 1));
    v_metrics := v_metrics || jsonb_build_array(jsonb_build_object(
      'id', v_goal->>'id',
      'name', v_goal->>'name',
      'unit', v_unit,
      'completed', round(v_done, 1),
      'percent', v_percent
    ));
  end loop;

  select coalesce(round(avg((value->>'percent')::numeric), 1), 0)
    into v_overall
  from jsonb_array_elements(v_metrics);

  v_deadline := v_started_at + make_interval(days => v_deadline_days);
  return jsonb_build_object(
    'configured', true,
    'metrics', v_metrics,
    'overall_percent', v_overall,
    'deadline_at', v_deadline,
    'remaining_seconds', greatest(0, floor(extract(epoch from (v_deadline - now()))))
  );
end;
$function$;

revoke all on function gym20.get_student_training_goals_by_code(text) from public;
grant execute on function gym20.get_student_training_goals_by_code(text) to anon, authenticated;