-- Firefighter Fitness Tracker – fill a demo account with sample data
--
-- 1. In the app, click "Create account" and sign up with the email below
--    (choose any password you like – it is not used here).
-- 2. In Supabase: SQL Editor -> New query -> paste this file -> Run.
-- 3. Reload the app. You'll see 12 weeks of goals, results and "Other" workouts.
--
-- Running it again resets that account's goals and results to fresh sample data.

do $$
declare
  demo_email text := 'demo@firefighter-demo.com';   -- change this if you used a different email
  uid uuid;
  w int;
  d date;
begin
  select id into uid from auth.users where lower(email) = lower(demo_email);
  if uid is null then
    raise exception 'No account uses %. Create it in the app first (Create account tab), then run this again.', demo_email;
  end if;

  -- Start fresh for this account only
  delete from public.results where user_id = uid;
  delete from public.goals where user_id = uid;

  insert into public.profiles (id, display_name)
  values (uid, 'Demo Candidate')
  on conflict (id) do update set display_name = excluded.display_name, updated_at = now();

  insert into public.goals (user_id, exercise, target_value, unit) values
    (uid, 'run_2mi',      840, 'seconds'),  -- 14:00
    (uid, 'pushups_2min',  50, 'reps'),
    (uid, 'pullups',       12, 'reps'),
    (uid, 'plank',        180, 'seconds');  -- 3:00

  -- 12 weeks of gradual improvement, spread across each week; the last week ends today.
  for w in 0..11 loop
    d := current_date - (11 - w) * 7 - 5;

    insert into public.results (user_id, exercise, result_date, value, unit, notes) values
      (uid, 'run_2mi',      d,     round(990 - 14 * w + 9 * sin(w * 1.7 + 7)),    'seconds',
        case when w = 0 then 'First timed run at the track' when w = 6 then 'Windy day' end),
      (uid, 'pushups_2min', d + 1, round(28 + 1.8 * w + 1.2 * sin(w * 1.7 + 12)), 'reps', null),
      (uid, 'plank',        d + 3, round(75 + 7 * w + 4.7 * sin(w * 1.7 + 5)),    'seconds', null);

    if w % 2 = 0 then
      insert into public.results (user_id, exercise, result_date, value, unit, notes)
      values (uid, 'pullups', d + 3, round(4 + 0.5 * w + 0.3 * sin(w * 1.7 + 7)), 'reps', null);
    end if;

    -- One "Other" workout a week
    insert into public.results (user_id, exercise, custom_name, result_date, value, unit, notes)
    select uid, 'other', o.name, d + o.day, o.value, o.unit, o.notes
    from (values
      (0, 'Stair climb',        5, 1200::numeric, 'seconds', 'Station stairs with gear bag'),
      (1, 'Swim',               5, 0.5,           'miles',   null),
      (2, 'Weighted vest hike', 5, 3,             'miles',   '25 lb vest'),
      (3, 'Yoga / mobility',    2, null,          'none',    'Recovery day')
    ) as o(slot, name, day, value, unit, notes)
    where o.slot = w % 4;
  end loop;
end $$;

-- Quick check: how many rows the demo account now has
select exercise, count(*) as results
from public.results
where user_id = (select id from auth.users where lower(email) = 'demo@firefighter-demo.com')
group by exercise
order by exercise;
