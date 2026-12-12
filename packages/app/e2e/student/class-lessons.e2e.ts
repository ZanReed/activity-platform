// =============================================================================
// class-lessons.e2e.ts — the class lesson list (0128,
// docs/design/numeracy-lesson-list.md) in a real browser, stubbed backend:
//   1. A student's list: Next up, the check-in's words, no axe violations, and
//      nothing wider than a phone.
//   2. The teacher's page with a student waiting: check in, no axe violations.
// =============================================================================

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { E2E_SUPABASE_URL, signInAs, stubIdentityApi } from '../helpers/studentSession';
import { CLASS_LESSONS_RPC } from '../../src/lib/classLessonsRpc';
import { MY_LESSONS_RPC } from '../../src/lib/myLessonsRpc';

const CLASS_ID = 'cccccccc-0000-4000-8000-00000000e2e8';
const ACTIVITY_ID = 'aaaaaaaa-0000-4000-8000-00000000e2e8';
const rpc = (name: string) => `${E2E_SUPABASE_URL}/rest/v1/rpc/${name}`;

async function expectClean(page: Page): Promise<void> {
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
}

test('a student sees what is next, and that the check-in waits for the teacher', async ({ page }) => {
  await stubIdentityApi(page, { role: 'student' });
  await signInAs(page);
  const lesson = (id: string, over: object) => ({
    id, label: id, title: 'Lesson', source_line: null, check_in: false, state: 'open', ticked: false, can_tick: false, activities: [], ...over,
  });
  await page.route(rpc(MY_LESSONS_RPC.myList), (route) =>
    route.fulfill({
      json: {
        class_name: '11NUM', next_id: 'MC1',
        lessons: [
          lesson('1', { state: 'done', title: 'Fractions + − × ÷', source_line: 'Workbook p19 · see board', ticked: true, can_tick: true }),
          lesson('MC1', { state: 'ready', title: 'Number check', check_in: true, activities: [{ activity_id: ACTIVITY_ID, title: 'Number check' }] }),
          lesson('2', { title: 'Rounding', can_tick: true }),
        ],
      },
    }),
  );
  await page.goto(`/lessons/${CLASS_ID}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Lessons · 11NUM' })).toBeVisible();
  await expect(page.locator('[data-next]')).toContainText('Check in with your teacher');
  await expect(page.getByRole('link', { name: /Number check/ })).toHaveAttribute('href', `/a/${ACTIVITY_ID}`);
  await expectClean(page);
});

test('a teacher checks a waiting student in', async ({ page }) => {
  await stubIdentityApi(page, { role: 'teacher' });
  await signInAs(page);
  await page.route(`${E2E_SUPABASE_URL}/rest/v1/classes*`, (route) => route.fulfill({ json: { archived_at: null } }));
  await page.route(rpc(CLASS_LESSONS_RPC.list), (route) =>
    route.fulfill({
      json: {
        students: 2,
        lessons: [{
          id: 'm', label: 'MC1', title: 'Number check', source_line: null, check_in: true, done: 0, ticked: 0, marks: 0,
          activities: [{ activity_id: ACTIVITY_ID, title: 'Number check', available: true }],
        }],
      },
    }),
  );
  const checkIns = (state: string) => ({
    lessons: [{ id: 'm', label: 'MC1', title: 'Number check', activity_id: ACTIVITY_ID }],
    rows: [
      { lesson_id: 'm', student_id: 's1', name: 'Aroha', state, finished_at: new Date().toISOString() },
      { lesson_id: 'm', student_id: 's2', name: 'Ben', state: 'open', finished_at: null },
    ],
  });
  await page.route(rpc(CLASS_LESSONS_RPC.checkIns), (route) => route.fulfill({ json: checkIns('ready') }));
  const marks: unknown[] = [];
  await page.route(rpc(CLASS_LESSONS_RPC.setCheckIn), (route) => {
    marks.push(route.request().postDataJSON());
    return route.fulfill({ json: checkIns('done') });
  });
  await page.goto(`/classes/${CLASS_ID}/lessons`);
  await expect(page.getByRole('heading', { name: 'Ready to check in (1)' })).toBeVisible();
  await page.getByText('Everyone, including checks done on paper').click();
  await expectClean(page);
  await page.locator('[data-ready]').getByRole('button', { name: /^Checked in: Aroha/ }).click();
  await expect(page.getByRole('heading', { name: 'Ready to check in (0)' })).toBeVisible();
  // The row it was pressed on is gone, so focus is on the section's heading.
  await expect(page.getByRole('heading', { name: 'Ready to check in (0)' })).toBeFocused();
  expect(marks).toEqual([{ p_lesson_id: 'm', p_student_id: 's1', p_mark: 'checked_in' }]);
});
