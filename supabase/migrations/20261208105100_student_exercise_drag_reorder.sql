create or replace function gym20.move_student_exercise_to_position(
  p_student_id uuid,
  p_term_id uuid,
  p_exercise_id uuid,
  p_target_position integer
)
returns boolean
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  v_ids uuid[];
  v_new_ids uuid[];
  v_count integer;
begin
  if p_target_position < 0 then
    return false;
  end if;

  perform pg_advisory_xact_lock(
    hashtext(p_student_id::text),
    hashtext(coalesce(p_term_id::text, ''))
  );

  select array_agg(e.id order by e.sort_order, e.created_at, e.id)
    into v_ids
  from gym20.student_exercises e
  where e.student_id = p_student_id
    and e.term_id is not distinct from p_term_id
    and (e.created_at at time zone 'Asia/Tehran')::date >=
        (now() at time zone 'Asia/Tehran')::date;

  v_count := coalesce(cardinality(v_ids), 0);

  if v_count = 0
     or p_target_position >= v_count
     or not (p_exercise_id = any(v_ids)) then
    return false;
  end if;

  v_ids := array_remove(v_ids, p_exercise_id);
  v_new_ids := v_ids[1:p_target_position]
               || p_exercise_id
               || v_ids[p_target_position + 1:cardinality(v_ids)];

  update gym20.student_exercises e
  set sort_order = ordered.new_position
  from unnest(v_new_ids) with ordinality as ordered(id, new_position)
  where e.id = ordered.id
    and e.student_id = p_student_id
    and e.term_id is not distinct from p_term_id
    and (e.created_at at time zone 'Asia/Tehran')::date >=
        (now() at time zone 'Asia/Tehran')::date;

  return true;
end;
$function$;

revoke all on function gym20.move_student_exercise_to_position(uuid, uuid, uuid, integer) from public, anon;
grant execute on function gym20.move_student_exercise_to_position(uuid, uuid, uuid, integer) to authenticated;
