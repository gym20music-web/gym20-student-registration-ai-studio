-- Complete, owner-only removal of a student and all student-owned records.
-- Sessions that are still linked to another student's attendance or enrollment are
-- preserved; their link to the deleted student's term/schedule is removed.

drop policy if exists registration_requests_owner_delete_unconverted
  on gym20.public_registration_requests;

create policy registration_requests_owner_delete_all
  on gym20.public_registration_requests
  for delete
  to authenticated
  using ((select gym20.is_active_owner()));

create or replace function gym20.delete_student_completely(p_student_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_term_ids uuid[] := array[]::uuid[];
  v_enrollment_ids uuid[] := array[]::uuid[];
  v_schedule_version_ids uuid[] := array[]::uuid[];
begin
  if auth.uid() is null or not (select gym20.is_active_owner()) then
    raise exception 'اجازه انجام این عملیات را ندارید.' using errcode = '42501';
  end if;

  perform 1
    from gym20.students
   where id = p_student_id
   for update;

  if not found then
    raise exception 'هنرجو پیدا نشد.';
  end if;

  select coalesce(array_agg(id), array[]::uuid[])
    into v_term_ids
    from gym20.student_terms
   where student_id = p_student_id;

  select coalesce(array_agg(id), array[]::uuid[])
    into v_enrollment_ids
    from gym20.enrollments
   where student_id = p_student_id;

  select coalesce(array_agg(id), array[]::uuid[])
    into v_schedule_version_ids
    from gym20.term_schedule_versions
   where term_id = any(v_term_ids);

  -- Remove student-specific attendance and enrollment links first.
  delete from gym20.attendance
   where student_id = p_student_id;

  -- Student exercises reference terms with NO ACTION; remove them before terms.
  delete from gym20.student_exercises
   where student_id = p_student_id;

  delete from gym20.class_session_styles
   where enrollment_id = any(v_enrollment_ids);

  delete from gym20.term_enrollments
   where term_id = any(v_term_ids)
      or enrollment_id = any(v_enrollment_ids);

  -- Remove both the legacy and current finance ledgers for this student.
  delete from gym20.payments
   where student_id = p_student_id;

  delete from gym20.student_payments
   where student_id = p_student_id;

  -- Remove every registration request associated with this student.
  delete from gym20.public_registration_requests
   where student_id = p_student_id
      or converted_student_id = p_student_id;

  -- Detach sessions from the student's terms/enrollments before deleting those
  -- records. Shared sessions remain available to other students.
  update gym20.class_sessions
     set term_id = case
           when term_id = any(v_term_ids) then null
           else term_id
         end,
         schedule_version_id = case
           when schedule_version_id = any(v_schedule_version_ids) then null
           else schedule_version_id
         end,
         enrollment_id = case
           when enrollment_id = any(v_enrollment_ids) then null
           else enrollment_id
         end
   where term_id = any(v_term_ids)
      or schedule_version_id = any(v_schedule_version_ids)
      or enrollment_id = any(v_enrollment_ids);

  -- Published schedule versions are referenced by the term itself with NO ACTION.
  update gym20.student_terms
     set published_version_id = null
   where student_id = p_student_id;

  delete from gym20.student_terms
   where student_id = p_student_id;

  delete from gym20.enrollments
   where student_id = p_student_id;

  -- CASCADE removes public links, push subscriptions/deliveries, individual
  -- exercises, training goals, group completions, and group memberships.
  delete from gym20.students
   where id = p_student_id;
end;
$function$;

revoke all on function gym20.delete_student_completely(uuid) from public, anon;
grant execute on function gym20.delete_student_completely(uuid) to authenticated;
