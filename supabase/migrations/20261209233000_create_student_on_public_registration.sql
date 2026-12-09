-- Public registration creates the student profile and selected style enrollments.
-- It intentionally does NOT create student_terms, term_schedule_versions, or class_sessions.
-- The coach creates the term and its schedule manually from the student drawer.

alter table gym20.public_registration_requests
  add column if not exists student_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'public_registration_requests_student_id_fkey'
      and conrelid = 'gym20.public_registration_requests'::regclass
  ) then
    alter table gym20.public_registration_requests
      add constraint public_registration_requests_student_id_fkey
      foreign key (student_id) references gym20.students(id) on delete set null;
  end if;
end
$$;

create unique index if not exists public_registration_requests_student_uidx
  on gym20.public_registration_requests(student_id)
  where student_id is not null;

-- Keep previously converted requests attached to their existing student.
update gym20.public_registration_requests
   set student_id = converted_student_id
 where student_id is null
   and converted_student_id is not null;

-- Backfill pending/approved requests so existing submissions also appear in the student drawer.
do $$
declare
  v_request record;
  v_student_id uuid;
  v_style text;
  v_course_name text;
  v_course_id uuid;
begin
  for v_request in
    select id, full_name, phone, birth_date, notes, selected_styles,
           class_type, age_group, total_sessions
      from gym20.public_registration_requests
     where student_id is null
       and converted_student_id is null
       and status in ('pending', 'approved')
     order by created_at, id
  loop
    insert into gym20.students(full_name, phone, birth_date, notes, is_active)
    values (v_request.full_name, v_request.phone, v_request.birth_date, v_request.notes, true)
    returning id into v_student_id;

    for v_style in
      select distinct btrim(s.style_name)
        from unnest(v_request.selected_styles) as s(style_name)
       order by 1
    loop
      v_course_name := case
        when v_style ilike '%بریک%دنس%' or v_style ilike '%break%dance%' then 'بریک‌دنس'
        when v_style ilike '%بوکس%' or v_style ilike '%boxing%' then 'بوکس'
        when v_style ilike '%پارکور%' or v_style ilike '%parkour%' then 'پارکور'
        when v_style ilike '%کلیستنیکس%' or v_style ilike '%کالیستنیکس%' or v_style ilike '%calisthenics%' then 'کلیستنیکس'
        when v_style ilike '%کیوکوشین%' or v_style ilike '%kyokushin%' then 'کاراته کیوکوشین'
        when v_style ilike '%نینجوتسو%' or v_style ilike '%ninjutsu%' then 'نینجوتسو'
        when v_style ilike '%یوگا%' or v_style ilike '%yoga%' then 'یوگا'
        when v_style ilike '%دنس%' or v_style ilike '%dance%' or v_style ilike '%shuffle%' then 'دنس'
        else null
      end;

      select c.id into v_course_id
        from gym20.courses c
       where c.is_active = true
         and (c.name = v_course_name or c.name = btrim(v_style))
       limit 1;

      if v_course_id is null then
        raise exception 'سبک «%» با دوره فعالی در GYM20 تطبیق داده نشد؛ مهاجرت متوقف شد.', v_style;
      end if;

      insert into gym20.enrollments(
        student_id, course_id, package_type, total_sessions, start_date,
        status, class_type, age_group
      )
      values (
        v_student_id, v_course_id, 'sessions', v_request.total_sessions,
        current_date, 'active', coalesce(v_request.class_type, 'normal'),
        coalesce(v_request.age_group, 'adult')
      );
    end loop;

    update gym20.public_registration_requests
       set student_id = v_student_id
     where id = v_request.id;
  end loop;
end
$$;

create or replace function gym20.submit_public_registration(
  p_full_name text,
  p_phone text,
  p_birth_date date,
  p_notes text,
  p_selected_styles text[],
  p_age_group text,
  p_class_type text,
  p_total_sessions integer,
  p_payment_confirmed boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_student_id uuid;
  v_styles text[];
  v_phone text;
  v_style text;
  v_course_name text;
  v_course_id uuid;
begin
  if p_full_name is null or char_length(btrim(p_full_name)) < 2
     or char_length(btrim(p_full_name)) > 120 then
    raise exception 'نام و نام خانوادگی معتبر وارد کنید.';
  end if;

  if p_phone is null
     or char_length(regexp_replace(p_phone, '[^0-9+]', '', 'g')) < 8
     or char_length(regexp_replace(p_phone, '[^0-9+]', '', 'g')) > 16 then
    raise exception 'شماره تلفن معتبر وارد کنید.';
  end if;

  if p_notes is not null and char_length(p_notes) > 1000 then
    raise exception 'توضیحات بیش از حد طولانی است.';
  end if;

  if p_birth_date is not null and (p_birth_date > current_date or p_birth_date < date '1900-01-01') then
    raise exception 'تاریخ تولد معتبر نیست.';
  end if;

  if p_selected_styles is null
     or cardinality(p_selected_styles) < 1
     or cardinality(p_selected_styles) > 20 then
    raise exception 'حداقل یک سبک معتبر انتخاب کنید.';
  end if;

  if exists (
    select 1 from unnest(p_selected_styles) as t(style_name)
    where style_name is null
       or char_length(btrim(style_name)) < 1
       or char_length(btrim(style_name)) > 80
  ) then
    raise exception 'نام یکی از سبک‌های انتخاب‌شده معتبر نیست.';
  end if;

  if p_age_group is null or p_age_group not in ('adult', 'kids') then
    raise exception 'رده سنی معتبر نیست.';
  end if;

  if p_class_type is null or p_class_type not in ('normal', 'semi', 'private', 'vip') then
    raise exception 'نوع کلاس معتبر نیست.';
  end if;

  if p_total_sessions is null or p_total_sessions not in (8, 10, 12) then
    raise exception 'تعداد جلسات معتبر نیست.';
  end if;

  if p_payment_confirmed is distinct from true then
    raise exception 'ابتدا پرداخت شهریه را تأیید کنید.';
  end if;

  select array_agg(btrim(style_name) order by ord)
    into v_styles
    from unnest(p_selected_styles) with ordinality as t(style_name, ord);

  v_phone := regexp_replace(btrim(p_phone), '[[:space:]]+', '', 'g');

  -- One student profile is created for this submitted request.
  insert into gym20.students(full_name, phone, birth_date, notes, is_active)
  values (
    btrim(p_full_name), v_phone, p_birth_date,
    nullif(btrim(coalesce(p_notes, '')), ''), true
  )
  returning id into v_student_id;

  -- Save the selected styles as active enrollments so the manual term planner can use them.
  -- No term, date, time, coach, or class session is generated here.
  for v_style in
    select distinct btrim(s.style_name)
      from unnest(v_styles) as s(style_name)
     order by 1
  loop
    v_course_name := case
      when v_style ilike '%بریک%دنس%' or v_style ilike '%break%dance%' then 'بریک‌دنس'
      when v_style ilike '%بوکس%' or v_style ilike '%boxing%' then 'بوکس'
      when v_style ilike '%پارکور%' or v_style ilike '%parkour%' then 'پارکور'
      when v_style ilike '%کلیستنیکس%' or v_style ilike '%کالیستنیکس%' or v_style ilike '%calisthenics%' then 'کلیستنیکس'
      when v_style ilike '%کیوکوشین%' or v_style ilike '%kyokushin%' then 'کاراته کیوکوشین'
      when v_style ilike '%نینجوتسو%' or v_style ilike '%ninjutsu%' then 'نینجوتسو'
      when v_style ilike '%یوگا%' or v_style ilike '%yoga%' then 'یوگا'
      when v_style ilike '%دنس%' or v_style ilike '%dance%' or v_style ilike '%shuffle%' then 'دنس'
      else null
    end;

    select c.id into v_course_id
      from gym20.courses c
     where c.is_active = true
       and (c.name = v_course_name or c.name = btrim(v_style))
     limit 1;

    if v_course_id is null then
      raise exception 'سبک «%» با دوره فعالی در GYM20 تطبیق داده نشد؛ ثبت درخواست انجام نشد.', v_style;
    end if;

    insert into gym20.enrollments(
      student_id, course_id, package_type, total_sessions, start_date,
      status, class_type, age_group
    )
    values (
      v_student_id, v_course_id, 'sessions', p_total_sessions, current_date,
      'active', p_class_type, p_age_group
    );
  end loop;

  insert into gym20.public_registration_requests
    (full_name, phone, birth_date, notes, course_id, selected_styles, age_group,
     class_type, total_sessions, package_type, payment_confirmed, student_id)
  values
    (btrim(p_full_name), v_phone, p_birth_date,
     nullif(btrim(coalesce(p_notes, '')), ''), null, v_styles, p_age_group,
     p_class_type, p_total_sessions, 'sessions', true, v_student_id)
  returning id into v_id;

  return v_id;
end;
$function$;

-- Legacy conversion now reuses the already-created student and enrollments.
-- It only fills missing enrollments for older records and marks the request converted.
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

  select * into v_request
    from gym20.public_registration_requests
   where id = p_request_id
   for update;

  if not found then raise exception 'درخواست ثبت‌نام پیدا نشد.'; end if;
  if v_request.converted_student_id is not null or v_request.status = 'converted' then
    raise exception 'این درخواست قبلاً به هنرجو تبدیل شده است.';
  end if;
  if v_request.status = 'rejected' then
    raise exception 'ابتدا وضعیت درخواست ردشده را اصلاح کنید.';
  end if;
  if coalesce(cardinality(v_request.selected_styles),0) = 0 then
    raise exception 'درخواست هیچ سبک ورزشی معتبری ندارد.';
  end if;

  v_student_id := v_request.student_id;
  if v_student_id is null then
    insert into gym20.students(full_name, phone, birth_date, notes, is_active)
    values (v_request.full_name, v_request.phone, v_request.birth_date, v_request.notes, true)
    returning id into v_student_id;
    update gym20.public_registration_requests set student_id = v_student_id where id = p_request_id;
  end if;

  for v_style in
    select distinct btrim(s.style_name)
      from unnest(v_request.selected_styles) as s(style_name)
     order by 1
  loop
    v_course_name := case
      when v_style ilike '%بریک%دنس%' or v_style ilike '%break%dance%' then 'بریک‌دنس'
      when v_style ilike '%بوکس%' or v_style ilike '%boxing%' then 'بوکس'
      when v_style ilike '%پارکور%' or v_style ilike '%parkour%' then 'پارکور'
      when v_style ilike '%کلیستنیکس%' or v_style ilike '%کالیستنیکس%' or v_style ilike '%calisthenics%' then 'کلیستنیکس'
      when v_style ilike '%کیوکوشین%' or v_style ilike '%kyokushin%' then 'کاراته کیوکوشین'
      when v_style ilike '%نینجوتسو%' or v_style ilike '%ninjutsu%' then 'نینجوتسو'
      when v_style ilike '%یوگا%' or v_style ilike '%yoga%' then 'یوگا'
      when v_style ilike '%دنس%' or v_style ilike '%dance%' or v_style ilike '%shuffle%' then 'دنس'
      else null
    end;

    select c.id into v_course_id
      from gym20.courses c
     where c.is_active = true
       and (c.name = v_course_name or c.name = btrim(v_style))
     limit 1;
    if v_course_id is null then
      raise exception 'سبک «%» در فهرست دوره‌های آکادمی قابل تطبیق نیست؛ تبدیل انجام نشد.', v_style;
    end if;

    if not exists (
      select 1 from gym20.enrollments e
       where e.student_id = v_student_id and e.course_id = v_course_id
    ) then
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
    end if;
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

revoke all on function gym20.submit_public_registration(text, text, date, text, text[], text, text, integer, boolean) from public;
grant execute on function gym20.submit_public_registration(text, text, date, text, text[], text, text, integer, boolean) to anon;

revoke all on function gym20.convert_registration_request(uuid) from public, anon;
grant execute on function gym20.convert_registration_request(uuid) to authenticated;

notify pgrst, 'reload schema';
