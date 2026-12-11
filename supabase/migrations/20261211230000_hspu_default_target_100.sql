-- Raise the previously introduced Handstand Push-Up default from 10 to 100 reps.
-- Preserve any other custom target values configured by an admin.
update gym20.student_training_goals g
set goals = (
  select jsonb_agg(
    case
      when item->>'id'='handstand_pushups' and item->>'target'='10'
        then jsonb_set(item,'{target}','100'::jsonb,true)
      else item
    end
    order by ordinal
  )
  from jsonb_array_elements(g.goals) with ordinality as entries(item,ordinal)
)
where jsonb_typeof(g.goals)='array'
  and exists (
    select 1
    from jsonb_array_elements(g.goals) item
    where item->>'id'='handstand_pushups' and item->>'target'='10'
  );

-- Keep the RPC fallback for students without a saved goal record in sync with the admin default.
do $migration$
declare
  v_definition text;
begin
  v_definition := pg_get_functiondef('gym20.get_student_training_goals_by_code(text)'::regprocedure);
  if position('''target'',10' in v_definition)=0 then
    raise exception 'Expected Handstand Push-Up default target was not found in RPC definition';
  end if;
  v_definition := replace(v_definition, '''target'',10', '''target'',100');
  execute v_definition;
end;
$migration$;
