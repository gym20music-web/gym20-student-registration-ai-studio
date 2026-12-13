-- Expose each configured target alongside completed volume so the student report can
-- render progress as completed / target REPS or SEC. Keep the per-student goal record
-- and all exercise/archive rows unchanged.
-- Also keep the fallback goal label consistent with the admin's Handstand Hold label.
-- For every SEC-based goal, multiply reps by per-rep seconds when both are supplied.
do $migration$
declare
  v_definition text;
begin
  v_definition := pg_get_functiondef('gym20.get_student_training_goals_by_code_for_exercises(text,uuid[])'::regprocedure);

  if position('''target'',v_target' in v_definition)=0 then
    if position('''completed'',round(v_done,1),' in v_definition)=0 then
      raise exception 'Expected completed metric field was not found';
    end if;
    v_definition := replace(
      v_definition,
      '''completed'',round(v_done,1),',
      '''completed'',round(v_done,1),''target'',v_target,'
    );
  end if;

  if position('''name'',''Handstand'',''target'',3600' in v_definition)>0 then
    v_definition := replace(
      v_definition,
      '''name'',''Handstand'',''target'',3600',
      '''name'',''Handstand Hold'',''target'',3600'
    );
  elsif position('''name'',''Handstand Hold'',''target'',3600' in v_definition)=0 then
    raise exception 'Expected default Handstand goal was not found';
  end if;

  if position('then ''Handstand'' else' in v_definition)>0 then
    v_definition := replace(v_definition, 'then ''Handstand'' else', 'then ''Handstand Hold'' else');
  elsif position('then ''Handstand Hold'' else' in v_definition)=0 then
    raise exception 'Expected Handstand display alias was not found';
  end if;

  execute v_definition;
end;
$migration$;

do $migration$
declare
  v_definition text;
  v_old text := $old$when v_unit='seconds' and v_goal->>'id'='handstand' then
          case
            when e.reps_value>0 and e.seconds_value>0 then e.reps_value*e.seconds_value
            else coalesce(e.seconds_value,0)
          end
        when v_unit='seconds' then coalesce(e.seconds_value,0)$old$;
  v_new text := $new$when v_unit='seconds' then
          case
            when e.reps_value>0 and e.seconds_value>0 then e.reps_value*e.seconds_value
            else coalesce(e.seconds_value,0)
          end$new$;
begin
  v_definition := pg_get_functiondef('gym20.get_student_training_goals_by_code_for_exercises(text,uuid[])'::regprocedure);
  if position(v_old in v_definition)>0 then
    v_definition := replace(v_definition,v_old,v_new);
    execute v_definition;
  elsif position(v_new in v_definition)=0 then
    raise exception 'Expected per-rep duration calculation was not found';
  end if;
end;
$migration$;
