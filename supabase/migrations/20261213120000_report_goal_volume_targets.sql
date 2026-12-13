-- Expose each configured target alongside completed volume so the student report can
-- render progress as completed / target REPS or SEC. Keep the per-student goal record
-- and all exercise/archive rows unchanged.
-- Also keep the fallback goal label consistent with the admin's Handstand Hold label.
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
