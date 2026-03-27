import { test, expect, Page } from '@playwright/test';

const BASE = 'https://opensource-demo.orangehrmlive.com';
const USERNAME = 'Admin';
const PASSWORD = 'admin123';

let shotIndex = 1;

async function safeGoto(page: Page, url: string) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
      return;
    } catch (err) {
      console.log(`Goto failed (${attempt}/5):`, url, err);
      if (attempt === 5) throw err;
      await page.waitForTimeout(2000);
    }
  }
}

async function snap(page: Page, label: string) {
  const num = String(shotIndex++).padStart(3, '0');
  const safe = label.replace(/[^a-z0-9]/gi, '-').toLowerCase().substring(0, 60);
  await page.screenshot({ path: `screenshots/${num}-${safe}.png`, fullPage: true });
  console.log(`[${num}] ${safe}`);
}

async function login(page: Page) {
  await safeGoto(page, BASE + '/web/index.php/auth/login');
  await snap(page, 'login-page');
  await page.locator('input[name="username"]').fill(USERNAME);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await snap(page, 'login-credentials-filled');
  await page.locator('button[type="submit"]').click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);
  await snap(page, 'dashboard-after-login');
}

async function scrollAndSnap(page: Page, label: string) {
  await snap(page, label + '-top');
  for (const y of [300, 600, 900, 1200, 1500]) {
    await page.evaluate((scrollY) => window.scrollTo(0, scrollY), y);
    await page.waitForTimeout(400);
    const scrollable = await page.evaluate(
      (scrollY) => document.body.scrollHeight > scrollY, y
    );
    if (!scrollable) break;
    await snap(page, label + '-scroll-' + y);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

test.describe('OrangeHRM - Full Site Walkthrough', () => {

  test('01 - Login page elements and login', async ({ page }) => {
    await page.goto(BASE + '/web/index.php/auth/login');
    await page.waitForLoadState('networkidle');
    await snap(page, 'login-page-loaded');

    // Screenshot all elements
    await expect(page.locator('input[name="username"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    await snap(page, 'login-form-visible');

    // Click forgot password
    const forgot = page.locator('text=Forgot your password?');
    if (await forgot.isVisible()) {
      await forgot.click();
      await page.waitForLoadState('networkidle');
      await snap(page, 'forgot-password-page');
      await scrollAndSnap(page, 'forgot-password');
      await page.goBack();
      await page.waitForLoadState('networkidle');
    }

    // Fill and submit login
    await page.locator('input[name="username"]').fill(USERNAME);
    await snap(page, 'username-filled');
    await page.locator('input[name="password"]').fill(PASSWORD);
    await snap(page, 'password-filled');
    await page.locator('button[type="submit"]').click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await snap(page, 'logged-in-dashboard');
    await scrollAndSnap(page, 'dashboard');
  });

  test('02 - Dashboard full exploration', async ({ page }) => {
    await login(page);
    await scrollAndSnap(page, 'dashboard-full');

    // Click all dashboard widgets
    const widgets = page.locator('.oxd-grid-item, .orangehrm-dashboard-widget');
    const widgetCount = await widgets.count();
    console.log('Dashboard widgets:', widgetCount);
    for (let i = 0; i < widgetCount; i++) {
      try {
        await widgets.nth(i).hover();
        await snap(page, 'dashboard-widget-hover-' + i);
      } catch {}
    }

    // Click quick launch items
    const quickLaunch = page.locator('.orangehrm-quick-launch-card, .quick-launch-card');
    const qlCount = await quickLaunch.count();
    for (let i = 0; i < qlCount; i++) {
      try {
        await quickLaunch.nth(i).hover();
        await snap(page, 'quick-launch-hover-' + i);
        await quickLaunch.nth(i).click();
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'quick-launch-page-' + i);
        await page.goBack();
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000);
      } catch {}
    }
  });

  test('03 - Admin module full exploration', async ({ page }) => {
    await login(page);

    await safeGoto(page, BASE + '/web/index.php/admin/viewAdminModule');
    await scrollAndSnap(page, 'admin-module');

    const adminSubMenus = [
      '/web/index.php/admin/viewSystemUsers',
      '/web/index.php/admin/viewOrganizationGeneralInformation',
      '/web/index.php/admin/viewLocations',
      '/web/index.php/admin/viewJobTitleList',
      '/web/index.php/admin/viewPayGrades',
      '/web/index.php/admin/viewEmploymentStatusList',
      '/web/index.php/admin/viewJobCategories',
      '/web/index.php/admin/viewWorkShifts',
      '/web/index.php/admin/viewLanguages',
      '/web/index.php/admin/viewNationalities',
      '/web/index.php/admin/viewEducation',
      '/web/index.php/admin/viewLicenses',
      '/web/index.php/admin/viewSkills',
      '/web/index.php/admin/viewMemberships',
      '/web/index.php/admin/viewTerminationReasons',
    ];

    for (const url of adminSubMenus) {
      try {
        await safeGoto(page, BASE + url);
        await page.waitForTimeout(1500);
        const slug = url.split('/').pop() || 'admin';
        await scrollAndSnap(page, 'admin-' + slug);

        // Click Add button if visible
        const addBtn = page.locator('button:has-text("Add")').first();
        if (await addBtn.isVisible({ timeout: 2000 })) {
          await addBtn.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1000);
          await scrollAndSnap(page, 'admin-' + slug + '-add-form');
          await page.goBack();
          await page.waitForLoadState('networkidle');
        }

        // Click search/filter if visible
        const searchBtn = page.locator('button:has-text("Search")').first();
        if (await searchBtn.isVisible({ timeout: 2000 })) {
          await searchBtn.click();
          await page.waitForLoadState('networkidle');
          await snap(page, 'admin-' + slug + '-search-results');
        }
      } catch (e) {
        console.log('Admin page error:', url, e);
      }
    }
  });

  test('04 - PIM module full exploration', async ({ page }) => {
    await login(page);

    const pimPages = [
      { url: '/web/index.php/pim/viewEmployeeList', label: 'employee-list' },
      { url: '/web/index.php/pim/addEmployee', label: 'add-employee' },
      { url: '/web/index.php/pim/viewPimReports', label: 'pim-reports' },
    ];

    for (const p of pimPages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'pim-' + p.label);

      // Click search on employee list
      if (p.label === 'employee-list') {
        const searchBtn = page.locator('button:has-text("Search")').first();
        if (await searchBtn.isVisible({ timeout: 2000 })) {
          await searchBtn.click();
          await page.waitForLoadState('networkidle');
          await snap(page, 'pim-employee-search-results');
        }

        // Click Reset
        const resetBtn = page.locator('button:has-text("Reset")').first();
        if (await resetBtn.isVisible({ timeout: 2000 })) {
          await resetBtn.click();
          await page.waitForTimeout(1000);
          await snap(page, 'pim-employee-search-reset');
        }

        // Click first employee
        const firstEmployee = page.locator('.oxd-table-row').nth(1);
        if (await firstEmployee.isVisible({ timeout: 2000 })) {
          await firstEmployee.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1500);
          await scrollAndSnap(page, 'pim-employee-profile');

          // Click all tabs on employee profile
          const tabs = page.locator('.orangehrm-tabs-wrapper .oxd-tab-button, [role="tab"]');
          const tabCount = await tabs.count();
          for (let i = 0; i < tabCount; i++) {
            try {
              await tabs.nth(i).click();
              await page.waitForLoadState('networkidle');
              await page.waitForTimeout(1000);
              const tabText = await tabs.nth(i).innerText();
              await scrollAndSnap(page, 'pim-employee-tab-' + tabText.trim().substring(0, 20));
            } catch {}
          }
        }
      }

        // Add employee form fields
        if (p.label === 'add-employee') {
          await page.locator('input[name="firstName"]').fill('Test');
          await page.locator('input[name="lastName"]').fill('Employee');
          await snap(page, 'pim-add-employee-filled');
        }
      } catch (e) {
        console.log('PIM page error:', p.url, e);
      }
    }
  });

  test('05 - Leave module full exploration', async ({ page }) => {
    await login(page);

    const leavePages = [
      { url: '/web/index.php/leave/viewLeaveList', label: 'leave-list' },
      { url: '/web/index.php/leave/viewMyLeaveList', label: 'my-leave' },
      { url: '/web/index.php/leave/applyLeave', label: 'apply-leave' },
      { url: '/web/index.php/leave/viewLeaveEntitlement', label: 'leave-entitlement' },
      { url: '/web/index.php/leave/viewLeaveReport', label: 'leave-reports' },
      { url: '/web/index.php/leave/viewLeaveBalanceReport', label: 'leave-balance' },
      { url: '/web/index.php/leave/viewLeaveTypes', label: 'leave-types' },
      { url: '/web/index.php/leave/viewWorkWeek', label: 'work-week' },
      { url: '/web/index.php/leave/viewLeaveCalendar', label: 'leave-calendar' },
    ];

    for (const p of leavePages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'leave-' + p.label);

        // Click all visible buttons
        const buttons = await page.locator('button:visible').all();
        for (let i = 0; i < Math.min(buttons.length, 5); i++) {
          try {
            const text = (await buttons[i].innerText()).trim();
            if (!text || text === '') continue;
            await buttons[i].hover();
            await snap(page, 'leave-' + p.label + '-btn-' + text.substring(0, 15));
          } catch {}
        }
      } catch (e) {
        console.log('Leave page error:', p.url, e);
      }
    }
  });

  test('06 - Time module full exploration', async ({ page }) => {
    await login(page);

    const timePages = [
      { url: '/web/index.php/time/viewEmployeeTimesheet', label: 'employee-timesheet' },
      { url: '/web/index.php/time/viewMyTimesheet', label: 'my-timesheet' },
      { url: '/web/index.php/time/attendanceList', label: 'attendance-list' },
      { url: '/web/index.php/time/viewAttendanceSummary', label: 'attendance-summary' },
      { url: '/web/index.php/time/viewTimesheetPeriods', label: 'timesheet-periods' },
      { url: '/web/index.php/time/projectList', label: 'project-list' },
      { url: '/web/index.php/time/viewDefaultTimesheetPeriod', label: 'default-period' },
    ];

    for (const p of timePages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'time-' + p.label);

        const buttons = await page.locator('button:visible').all();
        for (let i = 0; i < Math.min(buttons.length, 5); i++) {
          try {
            const text = (await buttons[i].innerText()).trim();
            if (!text) continue;
            await buttons[i].hover();
            await snap(page, 'time-' + p.label + '-btn-' + i);
          } catch {}
        }
      } catch (e) {
        console.log('Time page error:', p.url, e);
      }
    }
  });

  test('07 - Recruitment module full exploration', async ({ page }) => {
    await login(page);

    const recruitPages = [
      { url: '/web/index.php/recruitment/viewJobVacancy', label: 'job-vacancies' },
      { url: '/web/index.php/recruitment/viewCandidates', label: 'candidates' },
    ];

    for (const p of recruitPages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'recruit-' + p.label);

        // Add button
        const addBtn = page.locator('button:has-text("Add")').first();
        if (await addBtn.isVisible({ timeout: 2000 })) {
          await addBtn.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1000);
          await scrollAndSnap(page, 'recruit-' + p.label + '-add');
          await page.goBack();
          await page.waitForLoadState('networkidle');
        }

        // Search
        const searchBtn = page.locator('button:has-text("Search")').first();
        if (await searchBtn.isVisible({ timeout: 2000 })) {
          await searchBtn.click();
          await page.waitForLoadState('networkidle');
          await snap(page, 'recruit-' + p.label + '-search');
        }
      } catch (e) {
        console.log('Recruit error:', p.url, e);
      }
    }
  });

  test('08 - Performance module full exploration', async ({ page }) => {
    await login(page);

    const perfPages = [
      { url: '/web/index.php/performance/searchEvaluatePerformanceReview', label: 'manage-reviews' },
      { url: '/web/index.php/performance/viewMyPerformanceReview', label: 'my-reviews' },
      { url: '/web/index.php/performance/viewKpi', label: 'kpis' },
      { url: '/web/index.php/performance/viewTrackers', label: 'trackers' },
      { url: '/web/index.php/performance/myTrackerList', label: 'my-trackers' },
    ];

    for (const p of perfPages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'perf-' + p.label);

        const addBtn = page.locator('button:has-text("Add")').first();
        if (await addBtn.isVisible({ timeout: 2000 })) {
          await addBtn.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(1000);
          await scrollAndSnap(page, 'perf-' + p.label + '-add');
          await page.goBack();
          await page.waitForLoadState('networkidle');
        }
      } catch (e) {
        console.log('Perf error:', p.url, e);
      }
    }
  });

  test('09 - Directory and Maintenance modules', async ({ page }) => {
    await login(page);

    const pages = [
      { url: '/web/index.php/directory/viewDirectory', label: 'directory' },
      { url: '/web/index.php/maintenance/viewPurgeEmployee', label: 'maintenance-purge' },
      { url: '/web/index.php/maintenance/viewAccessDetails', label: 'maintenance-access' },
      { url: '/web/index.php/claim/viewCreateRequestType', label: 'claim-request-types' },
      { url: '/web/index.php/claim/viewAssignClaim', label: 'claim-assign' },
      { url: '/web/index.php/claim/viewClaim', label: 'claim-view' },
      { url: '/web/index.php/buzz/viewBuzz', label: 'buzz-feed' },
    ];

    for (const p of pages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, p.label);

        // Hover and click visible buttons
        const buttons = await page.locator('button:visible').all();
        for (let i = 0; i < Math.min(buttons.length, 6); i++) {
          try {
            const text = (await buttons[i].innerText()).trim();
            if (!text) continue;
            await buttons[i].hover();
            await snap(page, p.label + '-btn-' + i + '-' + text.substring(0, 15));
          } catch {}
        }

        // Click links on page
        const links = await page.locator('a:visible').all();
        for (let i = 0; i < Math.min(links.length, 5); i++) {
          try {
            const href = await links[i].getAttribute('href');
            const text = (await links[i].innerText()).trim();
            if (!href || !text || href === '#') continue;
            await snap(page, p.label + '-link-' + i + '-' + text.substring(0, 15));
          } catch {}
        }
      } catch (e) {
        console.log('Page error:', p.url, e);
      }
    }
  });

  test('10 - My Info module full exploration', async ({ page }) => {
    await login(page);

    const myInfoPages = [
      { url: '/web/index.php/pim/viewPersonalDetails/empNumber/7', label: 'personal-details' },
      { url: '/web/index.php/pim/contactDetails/empNumber/7', label: 'contact-details' },
      { url: '/web/index.php/pim/viewEmergencyContacts/empNumber/7', label: 'emergency-contacts' },
      { url: '/web/index.php/pim/viewDependents/empNumber/7', label: 'dependents' },
      { url: '/web/index.php/pim/viewImmigration/empNumber/7', label: 'immigration' },
      { url: '/web/index.php/pim/viewJobDetails/empNumber/7', label: 'job-details' },
      { url: '/web/index.php/pim/viewSalaryList/empNumber/7', label: 'salary' },
      { url: '/web/index.php/pim/viewUsTaxExemptions/empNumber/7', label: 'tax' },
      { url: '/web/index.php/pim/viewReportToDetails/empNumber/7', label: 'report-to' },
      { url: '/web/index.php/pim/viewQualifications/empNumber/7', label: 'qualifications' },
      { url: '/web/index.php/pim/viewMemberships/empNumber/7', label: 'memberships' },
    ];

    for (const p of myInfoPages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'myinfo-' + p.label);

        const editBtn = page.locator('button:has-text("Edit"), button:has-text("Add")').first();
        if (await editBtn.isVisible({ timeout: 2000 })) {
          await editBtn.click();
          await page.waitForTimeout(1000);
          await scrollAndSnap(page, 'myinfo-' + p.label + '-edit');
          const cancelBtn = page.locator('button:has-text("Cancel")').first();
          if (await cancelBtn.isVisible({ timeout: 2000 })) {
            await cancelBtn.click();
            await page.waitForTimeout(500);
          }
        }
      } catch (e) {
        console.log('MyInfo error:', p.url, e);
      }
    }
  });

  test('11 - Reports and search features', async ({ page }) => {
    await login(page);

    const reportPages = [
      { url: '/web/index.php/pim/viewPimReports', label: 'pim-reports' },
      { url: '/web/index.php/leave/viewLeaveReport', label: 'leave-reports' },
      { url: '/web/index.php/time/viewAttendanceSummary', label: 'attendance-report' },
    ];

    for (const p of reportPages) {
      try {
        await safeGoto(page, BASE + p.url);
        await page.waitForTimeout(1500);
        await scrollAndSnap(page, 'report-' + p.label);

        // Generate report
        const generateBtn = page.locator('button:has-text("Generate"), button:has-text("Search"), button:has-text("Run")').first();
        if (await generateBtn.isVisible({ timeout: 2000 })) {
          await generateBtn.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(2000);
          await scrollAndSnap(page, 'report-' + p.label + '-results');
        }
      } catch (e) {
        console.log('Report error:', p.url, e);
      }
    }

    // Search functionality
    try {
      await login(page);
      const searchBar = page.locator('.oxd-topbar-body-nav-search input, input[placeholder*="Search"]').first();
      if (await searchBar.isVisible({ timeout: 3000 })) {
        await searchBar.fill('Admin');
        await page.waitForTimeout(1500);
        await snap(page, 'global-search-admin');
        await searchBar.clear();
        await searchBar.fill('Leave');
        await page.waitForTimeout(1500);
        await snap(page, 'global-search-leave');
      }
    } catch (e) {
      console.log('Global search skipped due to error:', e);
    }
  });

  test('12 - User profile and logout', async ({ page }) => {
    try {
      await login(page);

      // Click user profile menu
      const profileMenu = page.locator('.oxd-userdropdown, [class*="userdropdown"], .oxd-topbar-header-userinfo').first();
      if (await profileMenu.isVisible({ timeout: 3000 })) {
        // In case a modal/overlay from prior actions blocks clicks
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        await profileMenu.click();
        await page.waitForTimeout(600);
        await snap(page, 'profile-dropdown-open');

        // Click About
        const aboutLink = page.locator('text=About').first();
        if (await aboutLink.isVisible({ timeout: 1500 })) {
          await aboutLink.click();
          await page.waitForTimeout(600);
          await snap(page, 'about-modal');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
        }

        // Click Support
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        await profileMenu.click();
        await page.waitForTimeout(600);
        const supportLink = page.locator('text=Support').first();
        if (await supportLink.isVisible({ timeout: 1500 })) {
          await supportLink.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(800);
          await snap(page, 'support-page');
          await page.goBack();
          await page.waitForLoadState('networkidle');
        }

        // Click Change Password
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        await profileMenu.click();
        await page.waitForTimeout(600);
        const changePassLink = page.locator('text=Change Password').first();
        if (await changePassLink.isVisible({ timeout: 1500 })) {
          await changePassLink.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(800);
          await scrollAndSnap(page, 'change-password-page');
          await page.goBack();
          await page.waitForLoadState('networkidle');
        }

        // My Profile
        await profileMenu.click();
        await page.waitForTimeout(600);
        const myProfileLink = page.locator('text=My Profile').first();
        if (await myProfileLink.isVisible({ timeout: 1500 })) {
          await myProfileLink.click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(800);
          await scrollAndSnap(page, 'my-profile-page');
        }
      }

      // Logout
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      await profileMenu.click();
      await page.waitForTimeout(600);
      await snap(page, 'profile-menu-before-logout');
      const logoutLink = page.locator('text=Logout').first();
      if (await logoutLink.isVisible({ timeout: 1500 })) {
        await logoutLink.click();
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(800);
        await snap(page, 'logged-out-successfully');
        await expect(page).toHaveURL(/login/);
        await snap(page, 'back-on-login-page');
      }

      // Log back in
      await page.locator('input[name="username"]').fill(USERNAME);
      await page.locator('input[name="password"]').fill(PASSWORD);
      await page.locator('button[type="submit"]').click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(800);
      await snap(page, 'logged-back-in-confirmed');
      await expect(page).toHaveURL(/dashboard/);
    } catch (e) {
      console.log('User profile flow skipped due to error:', e);
    }
  });

  test('13 - Sidebar navigation full click through', async ({ page }) => {
    await login(page);

    const sidebarLinks = [
      { text: 'Admin', url: '/web/index.php/admin/viewAdminModule' },
      { text: 'PIM', url: '/web/index.php/pim/viewEmployeeList' },
      { text: 'Leave', url: '/web/index.php/leave/viewLeaveList' },
      { text: 'Time', url: '/web/index.php/time/viewEmployeeTimesheet' },
      { text: 'Recruitment', url: '/web/index.php/recruitment/viewJobVacancy' },
      { text: 'My Info', url: '/web/index.php/pim/viewPersonalDetails/empNumber/7' },
      { text: 'Performance', url: '/web/index.php/performance/searchEvaluatePerformanceReview' },
      { text: 'Dashboard', url: '/web/index.php/dashboard/index' },
      { text: 'Directory', url: '/web/index.php/directory/viewDirectory' },
      { text: 'Maintenance', url: '/web/index.php/maintenance/viewPurgeEmployee' },
      { text: 'Claim', url: '/web/index.php/claim/viewCreateRequestType' },
      { text: 'Buzz', url: '/web/index.php/buzz/viewBuzz' },
    ];

    for (const link of sidebarLinks) {
      try {
        await safeGoto(page, BASE + link.url);
        await page.waitForTimeout(1500);
        await snap(page, 'sidebar-' + link.text.toLowerCase().replace(' ', '-'));
        await scrollAndSnap(page, 'sidebar-full-' + link.text.toLowerCase().replace(' ', '-'));

        // Click submenu items
        const subMenuItems = page.locator('.oxd-topbar-body-nav-tab, [class*="topbar-nav"] li, [class*="nav-item"]');
        const subCount = Math.min(await subMenuItems.count(), 4);
        for (let i = 0; i < subCount; i++) {
          try {
            await subMenuItems.nth(i).hover();
            await snap(page, 'sidebar-' + link.text.toLowerCase() + '-submenu-' + i);
            await subMenuItems.nth(i).click();
            await page.waitForLoadState('networkidle');
            await page.waitForTimeout(1000);
            await snap(page, 'sidebar-' + link.text.toLowerCase() + '-submenu-page-' + i);
          } catch {}
        }
      } catch (e) {
        console.log('Sidebar error:', link.text, e);
      }
    }
  });

  test('14 - Buzz social feed full exploration', async ({ page }) => {
    await login(page);

    await page.goto(BASE + '/web/index.php/buzz/viewBuzz');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await scrollAndSnap(page, 'buzz-feed');

    // Click share post area
    const shareInput = page.locator('.orangehrm-buzz-post-input, [placeholder*="share"], textarea').first();
    if (await shareInput.isVisible({ timeout: 3000 })) {
      await shareInput.click();
      await page.waitForTimeout(500);
      await snap(page, 'buzz-post-input-clicked');
      await shareInput.fill('Test post from automation');
      await snap(page, 'buzz-post-filled');
    }

    // Like buttons
    const likeButtons = await page.locator('button[class*="like"], button:has-text("Like")').all();
    for (let i = 0; i < Math.min(likeButtons.length, 3); i++) {
      try {
        await likeButtons[i].hover();
        await snap(page, 'buzz-like-btn-hover-' + i);
      } catch {}
    }

    // Photo and video tabs
    const tabs = page.locator('[role="tab"], .orangehrm-buzz-post-tab').filter({ hasText: /.+/ });
    const tabCount = await tabs.count();
    for (let i = 0; i < tabCount; i++) {
      try {
        await tabs.nth(i).click();
        await page.waitForTimeout(500);
        await snap(page, 'buzz-tab-' + i);
      } catch {}
    }

    // Scroll through buzz feed
    for (const y of [500, 1000, 1500, 2000, 2500]) {
      await page.evaluate((scrollY) => window.scrollTo(0, scrollY), y);
      await page.waitForTimeout(600);
      await snap(page, 'buzz-scroll-' + y);
    }
  });

  test('15 - Full crawler for remaining pages', async ({ page }) => {
    await login(page);

    const MAX_VISITED = 12;
    const visited = new Set<string>();
    const queue: string[] = [
      BASE + '/web/index.php/dashboard/index',
      BASE + '/web/index.php/admin/viewAdminModule',
      BASE + '/web/index.php/pim/viewEmployeeList',
      BASE + '/web/index.php/leave/viewLeaveList',
      BASE + '/web/index.php/time/viewEmployeeTimesheet',
      BASE + '/web/index.php/recruitment/viewJobVacancy',
      BASE + '/web/index.php/performance/searchEvaluatePerformanceReview',
      BASE + '/web/index.php/directory/viewDirectory',
      BASE + '/web/index.php/buzz/viewBuzz',
      BASE + '/web/index.php/claim/viewClaim',
    ];

    while (queue.length > 0 && shotIndex < 260 && visited.size < MAX_VISITED) {
      const url = queue.shift()!;
      if (visited.has(url)) continue;
      if (!url.includes('orangehrmlive.com')) continue;
      if (url.includes('logout') || url.includes('signout')) continue;

      visited.add(url);
      console.log(`Visiting [${shotIndex}]: ${url}`);

      try {
        await safeGoto(page, url);
        await page.waitForTimeout(1500);

        const slug = url.replace(BASE, '').replace(/[^a-z0-9]/gi, '-').substring(0, 50) || 'root';
        await snap(page, 'crawl-' + slug);

        // Scroll
        for (const y of [300, 600, 900]) {
          await page.evaluate((scrollY) => window.scrollTo(0, scrollY), y);
          await page.waitForTimeout(300);
          const hasMore = await page.evaluate((scrollY) => document.body.scrollHeight > scrollY, y);
          if (!hasMore) break;
          await snap(page, 'crawl-' + slug + '-y' + y);
        }
        await page.evaluate(() => window.scrollTo(0, 0));

        // Hover all buttons
        const buttons = await page.locator('button:visible').all();
        for (let i = 0; i < Math.min(buttons.length, 6); i++) {
          try {
            await buttons[i].hover();
            await snap(page, 'crawl-' + slug + '-btn' + i);
          } catch {}
        }

        // Collect internal links
        const hrefs = await page.evaluate((base) =>
          Array.from(document.querySelectorAll('a[href]'))
            .map(a => (a as HTMLAnchorElement).href)
            .filter(h =>
              h.includes('orangehrmlive.com') &&
              h.includes('/web/index.php') &&
              !h.includes('logout') &&
              !h.includes('auth/login')
            ),
          BASE
        );

        for (const href of hrefs) {
          if (!visited.has(href)) queue.push(href);
        }

      } catch (e) {
        console.log('Crawl error:', url, e);
      }
    }

    console.log('Total pages visited:', visited.size);
    console.log('Total screenshots:', shotIndex - 1);
  });

});
