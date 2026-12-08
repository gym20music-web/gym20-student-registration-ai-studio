create sequence if not exists gym20.student_exercise_sort_order_seq;

select setval(
  'gym20.student_exercise_sort_order_seq'::regclass,
  coalesce((select max(sort_order) from gym20.student_exercises), 0) + 1,
  false
);

grant usage on sequence gym20.student_exercise_sort_order_seq to authenticated;

create or replace function gym20.assign_student_exercise_sort_order()
returns trigger
language plpgsql
set search_path to ''
as $function$
begin
  if new.sort_order is null then
    new.sort_order := nextval('gym20.student_exercise_sort_order_seq'::regclass);
  end if;
  return new;
end;
$function$;
