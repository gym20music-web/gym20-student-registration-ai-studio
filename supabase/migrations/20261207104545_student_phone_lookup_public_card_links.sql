create or replace function gym20.get_student_public_schedule_by_phone(p_phone text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  with input_digits as (
    select regexp_replace(
      translate(
        coalesce(p_phone, ''),
        '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',
        '01234567890123456789'
      ),
      '[^0-9]', '', 'g'
    ) as digits
  ),
  normalized_input as (
    select case
      when digits like '0098%' then '0' || substr(digits, 5)
      when digits like '98%' and length(digits) = 12 then '0' || substr(digits, 3)
      when length(digits) = 10 and left(digits, 1) = '9' then '0' || digits
      else digits
    end as phone_norm
    from input_digits
  ),
  normalized_students as (
    select
      s.id,
      s.full_name,
      case
        when d.digits like '0098%' then '0' || substr(d.digits, 5)
        when d.digits like '98%' and length(d.digits) = 12 then '0' || substr(d.digits, 3)
        when length(d.digits) = 10 and left(d.digits, 1) = '9' then '0' || d.digits
        else d.digits
      end as phone_norm
    from gym20.students s
    cross join lateral (
      select regexp_replace(
        translate(
          coalesce(s.phone, ''),
          '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',
          '01234567890123456789'
        ),
        '[^0-9]', '', 'g'
      ) as digits
    ) d
  ),
  target as (
    select s.id, s.full_name, l.code as public_code
    from normalized_students s
    left join gym20.student_public_links l on l.student_id = s.id
    cross join normalized_input i
    where i.phone_norm <> ''
      and length(i.phone_norm) between 10 and 15
      and s.phone_norm = i.phone_norm
  ),
  term_rows as (
    select
      t.id,
      t.student_id,
      s.full_name as student_name,
      t.term_name,
      t.term_order,
      t.start_date,
      t.end_date,
      t.total_sessions,
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', cs.id,
            'session_number', cs.session_number,
            'starts_at', cs.starts_at,
            'ends_at', cs.ends_at,
            'coach_name', cs.coach_name,
            'venue', cs.venue,
            'notes', cs.notes,
            'status', cs.status,
            'attendance', coalesce(a.status, 'pending')
          )
          order by cs.starts_at, cs.session_number
        )
        from gym20.class_sessions cs
        left join lateral (
          select at.status
          from gym20.attendance at
          where at.session_id = cs.id
            and at.student_id = t.student_id
          order by at.created_at desc
          limit 1
        ) a on true
        where cs.schedule_version_id = t.published_version_id
      ), '[]'::jsonb) as sessions
    from target s
    join gym20.student_terms t on t.student_id = s.id
    join gym20.term_schedule_versions v
      on v.id = t.published_version_id
     and v.term_id = t.id
     and v.status = 'published'
  )
  select case
    when count(*) = 0 then null
    else jsonb_build_object(
      'student',
      jsonb_build_object(
        'full_name',
        case
          when count(*) = 1 then max(full_name)
          else 'برنامه هنرجویان این شماره'
        end
      ),
      'student_count', count(*),
      'students',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'full_name', full_name,
            'public_code', public_code
          )
          order by full_name
        )
        from target
      ), '[]'::jsonb),
      'terms',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', id,
            'student_name', student_name,
            'term_name', term_name,
            'term_order', term_order,
            'start_date', start_date,
            'end_date', end_date,
            'total_sessions', total_sessions,
            'sessions', sessions
          )
          order by student_name, term_order nulls last, start_date desc nulls last
        )
        from term_rows
      ), '[]'::jsonb)
    )
  end
  from target;
$function$;

revoke all on function gym20.get_student_public_schedule_by_phone(text) from public;
grant execute on function gym20.get_student_public_schedule_by_phone(text) to anon, authenticated;