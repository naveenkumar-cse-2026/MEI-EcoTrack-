/**
 * MEI EcoTrack — Authentication, First-Login Password Change & RBAC E2E Tests
 *
 * Requires @playwright/test and environment variables:
 *   E2E_ADMIN_EMAIL, E2E_ADMIN_INITIAL_PASSWORD, E2E_ADMIN_NEW_PASSWORD
 *   E2E_STAFF_EMAIL, E2E_STAFF_INITIAL_PASSWORD, E2E_STAFF_NEW_PASSWORD
 *   E2E_STUDENT_EMAIL, E2E_STUDENT_PASSWORD
 */
import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@mahendraa.info';
const ADMIN_INIT_PW = process.env.E2E_ADMIN_INITIAL_PASSWORD || '';
const ADMIN_NEW_PW = process.env.E2E_ADMIN_NEW_PASSWORD || '';

const STAFF_EMAIL = process.env.E2E_STAFF_EMAIL || 'staff1@mahendraa.info';
const STAFF_INIT_PW = process.env.E2E_STAFF_INITIAL_PASSWORD || '';
const STAFF_NEW_PW = process.env.E2E_STAFF_NEW_PASSWORD || '';

test.describe('MEI EcoTrack Auth & Password Management', () => {
  test('unauthenticated user is redirected from protected routes to /login', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/staff/dashboard');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/student/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('Admin first-login password change, dashboard access, and RBAC', async ({ page }) => {
    test.skip(!ADMIN_INIT_PW || !ADMIN_NEW_PW, 'Admin E2E credentials not provided in env');

    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin' }).click();
    await page.locator('#login-email').fill(ADMIN_EMAIL);
    await page.locator('#login-password').fill(ADMIN_INIT_PW);
    await page.getByRole('button', { name: /Sign In as Admin/i }).click();

    await expect(page).toHaveURL(/\/change-password/);
    await page.locator('#cp-current').fill(ADMIN_INIT_PW);
    await page.locator('#cp-new').fill(ADMIN_NEW_PW);
    await page.locator('#cp-confirm').fill(ADMIN_NEW_PW);
    await page.getByRole('button', { name: 'Update Password' }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.goto('/staff/dashboard');
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test('Cleaning Staff first-login password change, dashboard access, and RBAC', async ({
    page,
  }) => {
    test.skip(!STAFF_INIT_PW || !STAFF_NEW_PW, 'Staff E2E credentials not provided in env');

    await page.goto('/login');
    await page.getByRole('button', { name: 'Cleaning Staff' }).click();
    await page.locator('#login-email').fill(STAFF_EMAIL);
    await page.locator('#login-password').fill(STAFF_INIT_PW);
    await page.getByRole('button', { name: /Sign In as Cleaning Staff/i }).click();

    await expect(page).toHaveURL(/\/change-password/);
    await page.locator('#cp-current').fill(STAFF_INIT_PW);
    await page.locator('#cp-new').fill(STAFF_NEW_PW);
    await page.locator('#cp-confirm').fill(STAFF_NEW_PW);
    await page.getByRole('button', { name: 'Update Password' }).click();

    await expect(page).toHaveURL(/\/staff\/dashboard/);
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/unauthorized/);
  });
});
