-- Students read their course's bands: the student page shows "3 points from Gift" and "a total of
-- 90 or more earns …". The first policy let only staff (view_sheet without an owner) read them.
-- Bands aren't anyone's personal data, so every member of the course may read them, removed
-- members included (their old months still show their band), like courses' own policy.
drop policy "staff see the bands of courses they may view" on public.threshold_rules;

create policy "members see the bands of their courses" on public.threshold_rules
    for select
    to authenticated
    using (public.has_permission('view_sheet', course_id) or public.is_course_member(course_id));
