# orangehrm-playwright-automation

Full site walkthrough automation suite for **OrangeHRM** built with **Playwright** and **TypeScript**. Covers every module, page, and feature of the OrangeHRM demo application with automated screenshot evidence on every interaction.

![CI](https://github.com/Djones-qa/orangehrm-playwright-automation/actions/workflows/playwright.yml/badge.svg)
![Language](https://img.shields.io/badge/language-TypeScript-blue)
![Framework](https://img.shields.io/badge/framework-Playwright-45ba4b)

---

## Overview

This project automates a complete walkthrough of the OrangeHRM HR management system, capturing screenshot evidence of every page, scroll position, button interaction, and navigation state. It demonstrates systematic site exploration automation as used in exploratory testing engagements.

---

## Test Coverage

| Test | Module | What It Covers |
|------|--------|----------------|
| 01 | Auth | Login page, forgot password, credential submission |
| 02 | Dashboard | Widgets, quick launch, dashboard sections |
| 03 | Admin | Users, org info, locations, job titles, pay grades |
| 04 | PIM | Employee list, add employee, employee profile tabs |
| 05 | Leave | Leave list, apply leave, entitlements, calendar |
| 06 | Time | Timesheets, attendance, projects |
| 07 | Recruitment | Job vacancies, candidates |
| 08 | Performance | Reviews, KPIs, trackers |
| 09 | Directory/Maintenance | Directory, maintenance, claims, buzz |
| 10 | My Info | Personal details, contact, emergency, qualifications |
| 11 | Reports | PIM reports, leave reports, global search |
| 12 | Profile/Logout | Profile menu, change password, logout, re-login |
| 13 | Sidebar Nav | All 12 sidebar modules with submenu exploration |
| 14 | Buzz | Social feed, post input, likes, photo/video tabs |
| 15 | Full Crawler | Automated discovery and screenshot of all remaining pages |

---

## Project Structure
```
orangehrm-playwright-automation/
├── .github/
│   └── workflows/
│       └── playwright.yml
├── tests/
│   └── walkthrough.spec.ts
├── screenshots/              # Auto-generated evidence (gitignored)
├── playwright.config.ts
└── package.json
```

---

## Getting Started
```bash
git clone https://github.com/Djones-qa/orangehrm-playwright-automation.git
cd orangehrm-playwright-automation
npm install
npx playwright install chromium
```

### Running Tests
```bash
# Run full walkthrough
npx playwright test

# Run single test
npx playwright test --grep "01 - Login"

# View HTML report
npx playwright show-report
```

---

## Target Application

- **URL:** https://opensource-demo.orangehrmlive.com
- **Credentials:** Admin / admin123 (public demo)
- **Modules covered:** Admin, PIM, Leave, Time, Recruitment, Performance, Directory, Maintenance, Claims, Buzz

---

## Key Features

- 250+ screenshots captured automatically
- Full page scroll screenshots at every page
- Button hover state capture
- Automatic page crawler discovers new pages
- Logout and re-login cycle verified
- Error handling ensures one failure does not stop the suite

---

## Author

**Darrius Jones** — QA Automation Engineer
[GitHub](https://github.com/Djones-qa) · [LinkedIn](https://linkedin.com/in/darrius-jones-28226b350)
