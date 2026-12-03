insert into gym20.courses (name, description, class_type, is_active)
values
  ('یوگا', 'دوره آموزشی یوگا', 'normal', true),
  ('دنس', 'دوره آموزشی دنس', 'normal', true)
on conflict (name) do nothing;

create or replace function gym20.convert_registration_request(p_request_id uuid)
returns table(student_id uuid, enrollment_count integer)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner_id uuid;
  v_request gym20.public_registration_requests%rowtype;
  v_student_id uuid;
  v_style text;
  v_course_name text;
  v_course_id uuid;
  v_count integer := 0;
begin
  v_owner_id := (select auth.uid());
  if v_owner_id is null or not (select gym20.is_active_owner()) then
    raise exception 'اجازه انجام این عملیات را ندارید.' using errcode = '42501';
  end if;

  select *
    into v_request
    from gym20.public_registration_requests
   where id = p_request_id
   for update;

  if not found then
    raise exception 'درخواست ثبت‌نام پیدا نشد.';
  end if;

  if v_request.converted_student_id is not null or v_request.status = 'converted' then
    raise exception 'این درخواست قبلاً به هنرجو تبدیل شده است.';
  end if;

  if v_request.status = 'rejected' then
    raise exception 'ابتدا وضعیت درخواست ردشده را اصلاح کنید.';
  end if;

  if coalesce(cardinality(v_request.selected_styles),0) = 0 then
    raise exception 'درخواست هیچ سبک ورزشی معتبری ندارد.';
  end if;

  insert into gym20.students(full_name, phone, birth_date, notes, is_active)
  values (
    v_request.full_name,
    v_request.phone,
    v_request.birth_date,
    v_request.notes,
    true
  )
  returning id into v_student_id;

  for v_style in
    select distinct btrim(s.style_name)
      from unnest(v_request.selected_styles) as s(style_name)
     order by 1
  loop
    v_course_name := case
      when v_style ilike '%بریک%دنس%' then 'بریک‌دنس'
      when v_style ilike '%بوکس%' then 'بوکس'
      when v_style ilike '%پارکور%' then 'پارکور'
      when v_style ilike '%کلیستنیکس%' or v_style ilike '%کالیستنیکس%' then 'کلیستنیکس'
      when v_style ilike '%کیوکوشین%' then 'کاراته کیوکوشین'
      when v_style ilike '%نینجوتسو%' then 'نینجوتسو'
      when v_style ilike '%یوگا%' then 'یوگا'
      when v_style ilike '%دنس%' then 'دنس'
      else null
    end;

    if v_course_name is null then
      raise exception 'سبک «%» در فهرست دوره‌های آکادمی قابل تطبیق نیست؛ تبدیل انجام نشد.', v_style;
    end if;

    select c.id
      into v_course_id
      from gym20.courses c
     where c.name = v_course_name
       and c.is_active = true
     limit 1;

    if v_course_id is null then
      raise exception 'دوره «%» در جدول دوره‌ها فعال نیست؛ تبدیل انجام نشد.', v_course_name;
    end if;

    insert into gym20.enrollments(
      student_id, course_id, package_type, total_sessions, start_date, status,
      class_type, age_group
    )
    values (
      v_student_id, v_course_id, 'sessions',
      v_request.total_sessions, current_date, 'active',
      coalesce(v_request.class_type, 'normal'),
      coalesce(v_request.age_group, 'adult')
    );

    v_count := v_count + 1;
  end loop;

  update gym20.public_registration_requests
     set status = 'converted',
         converted_student_id = v_student_id,
         converted_at = now(),
         converted_by = v_owner_id
   where id = p_request_id;

  return query select v_student_id, v_count;
end;
$function$;
