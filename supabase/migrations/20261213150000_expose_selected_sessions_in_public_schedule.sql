create or replace function gym20.get_student_public_schedule_by_code(p_code text)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $function$
  with target as (
    select l.student_id, s.full_name
    from gym20.student_public_links l
    join gym20.students s on s.id = l.student_id
    where l.code = p_code and p_code ~ '^[0-9a-f]{12}$'
    limit 1
  ),
  term_rows as (
    select t.id,t.term_name,t.term_order,t.start_date,t.end_date,t.total_sessions,
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'id',cs.id,'session_number',cs.session_number,'starts_at',cs.starts_at,
          'ends_at',cs.ends_at,'coach_name',cs.coach_name,'venue',cs.venue,
          'notes',cs.notes,'attendance',coalesce(a.status,'pending')
        ) order by cs.starts_at,cs.session_number)
        from gym20.class_sessions cs
        left join lateral (
          select at.status from gym20.attendance at
          where at.session_id=cs.id and at.student_id=(select student_id from target)
          order by at.created_at desc limit 1
        ) a on true
        where cs.schedule_version_id=t.published_version_id
      ),'[]'::jsonb) as sessions
    from gym20.student_terms t
    join gym20.term_schedule_versions v on v.id=t.published_version_id and v.term_id=t.id and v.status='published'
    where t.student_id=(select student_id from target)
  )
  select case when exists(select 1 from target) then
    jsonb_build_object(
      'student',(select jsonb_build_object('full_name',full_name) from target),
      'terms',coalesce((select jsonb_agg(jsonb_build_object(
        'id',id,'term_name',term_name,'term_order',term_order,'start_date',start_date,
        'end_date',end_date,'total_sessions',total_sessions,'sessions',sessions
      ) order by term_order nulls last,start_date desc nulls last) from term_rows),'[]'::jsonb)
    )
  else null end;
$function$;
