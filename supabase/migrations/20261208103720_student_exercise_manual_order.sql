alter table gym20.student_exercises
  add column if not exists sort_order integer;

with ranked as (
  select id,
         row_number() over (
           partition by student_id, term_id
           order by created_at asc, id asc
         )::integer as next_sort_order
  from gym20.student_exercises
)
update gym20.student_exercises e
set sort_order = ranked.next_sort_order
from ranked
where e.id = ranked.id
  and e.sort_order is null;

alter table gym20.student_exercises
  alter column sort_order set not null;

create index if not exists student_exercises_student_term_sort_idx
  on gym20.student_exercises (student_id, term_id, sort_order, id);

create or replace function gym20.assign_student_exercise_sort_order()
returns trigger
language plpgsql
set search_path to ''
as $function$
begin
  if new.sort_order is null then
    select coalesce(max(e.sort_order), 0) + 1
      into new.sort_order
    from gym20.student_exercises e
    where e.student_id = new.student_id
      and e.term_id is not distinct from new.term_id;
  end if;
  return new;
end;
$function$;

drop trigger if exists student_exercises_assign_sort_order on gym20.student_exercises;
create trigger student_exercises_assign_sort_order
before insert on gym20.student_exercises
for each row execute function gym20.assign_student_exercise_sort_order();

create or replace function gym20.move_student_exercise(
  p_student_id uuid,
  p_term_id uuid,
  p_exercise_id uuid,
  p_direction integer
)
returns boolean
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  v_current_order integer;
  v_target_id uuid;
  v_target_order integer;
begin
  if p_direction not in (-1, 1) then
    return false;
  end if;

  perform pg_advisory_xact_lock(
    hashtext(p_student_id::text),
    hashtext(coalesce(p_term_id::text, ''))
  );

  select e.sort_order
    into v_current_order
  from gym20.student_exercises e
  where e.id = p_exercise_id
    and e.student_id = p_student_id
    and e.term_id is not distinct from p_term_id
    and (e.created_at at time zone 'Asia/Tehran')::date >=
        (now() at time zone 'Asia/Tehran')::date
  for update;

  if not found then
    return false;
  end if;

  if p_direction = -1 then
    select e.id, e.sort_order
      into v_target_id, v_target_order
    from gym20.student_exercises e
    where e.student_id = p_student_id
      and e.term_id is not distinct from p_term_id
      and (e.created_at at time zone 'Asia/Tehran')::date >=
          (now() at time zone 'Asia/Tehran')::date
      and e.sort_order < v_current_order
    order by e.sort_order desc, e.id
    limit 1
    for update;
  else
    select e.id, e.sort_order
      into v_target_id, v_target_order
    from gym20.student_exercises e
    where e.student_id = p_student_id
      and e.term_id is not distinct from p_term_id
      and (e.created_at at time zone 'Asia/Tehran')::date >=
          (now() at time zone 'Asia/Tehran')::date
      and e.sort_order > v_current_order
    order by e.sort_order asc, e.id
    limit 1
    for update;
  end if;

  if v_target_id is null then
    return false;
  end if;

  update gym20.student_exercises e
  set sort_order = case
    when e.id = p_exercise_id then v_target_order
    when e.id = v_target_id then v_current_order
    else e.sort_order
  end
  where e.id in (p_exercise_id, v_target_id)
    and e.student_id = p_student_id
    and e.term_id is not distinct from p_term_id;

  return true;
end;
$function$;

revoke all on function gym20.move_student_exercise(uuid, uuid, uuid, integer) from public, anon;
grant execute on function gym20.move_student_exercise(uuid, uuid, uuid, integer) to authenticated;

create or replace function gym20.get_student_exercises_by_code(p_code text)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $function$
  with target as (
    select l.student_id
    from gym20.student_public_links l
    where l.code = lower(p_code) and p_code ~ '^[0-9a-f]{12}$'
    limit 1
  ), feed as (
    select e.created_at as sort_at,
      jsonb_build_object(
        'id',e.id,'term_id',e.term_id,'title',e.title,
        'is_completed',e.is_completed,'completed_at',e.completed_at,
        'created_at',e.created_at,'sort_order',e.sort_order,'kind','individual'
      ) as item
    from gym20.student_exercises e
    where e.student_id = (select student_id from target)
    union all
    select ge.created_at as sort_at,
      jsonb_build_object(
        'id',ge.id,'term_id',null,'title',ge.title,
        'is_completed',exists(select 1 from gym20.group_exercise_completions c
          where c.exercise_id=ge.id and c.student_id=(select student_id from target)),
        'completed_at',(select c.completed_at from gym20.group_exercise_completions c
          where c.exercise_id=ge.id and c.student_id=(select student_id from target)),
        'created_at',ge.created_at,'kind','group',
        'group_id',g.id,'group_name',g.name,
        'members',coalesce((
          select jsonb_agg(jsonb_build_object(
            'student_id',s.id,'full_name',s.full_name,
            'is_self',s.id=(select student_id from target),
            'is_completed',c.completed_at is not null,
            'completed_at',c.completed_at
          ) order by s.full_name)
          from gym20.exercise_group_members gm
          join gym20.students s on s.id=gm.student_id
          left join gym20.group_exercise_completions c
            on c.exercise_id=ge.id and c.student_id=gm.student_id
          where gm.group_id=g.id
        ),'[]'::jsonb)
      ) as item
    from gym20.group_exercises ge
    join gym20.exercise_groups g on g.id=ge.group_id
    join gym20.exercise_group_members mine on mine.group_id=g.id
      and mine.student_id=(select student_id from target)
  )
  select coalesce(jsonb_agg(item order by sort_at),'[]'::jsonb) from feed;
$function$;
