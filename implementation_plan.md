# QA and Production-Fix Implementation Plan

This document outlines the plan to address all requested features, fix blank screens/crashes, and replace mock data with real database flows across the QuickHindi LMS.

## User Review Required

> [!IMPORTANT]
> This is a massive upgrade spanning multiple core flows. Please review the proposed changes below. Once approved, I will begin executing the steps.

## Open Questions

1. **Video Player Tracking:** Are you okay with using `react-youtube` to track precise video progress (currentTime, duration) instead of a plain iframe, as it's the standard way to hook into YouTube's API?
2. **Certificates & Members:** I will create public frontend routes (`/member/:memberId` and `/certificate/:certificateId`). Should these just show a read-only, stylized verification card?
3. **Data Export:** I will add CSV export functionality to the new Admin Member Management table. Is CSV format sufficient?

## Proposed Changes

---

### 1. Fix Crashes & Blank Screens

**Problem:** Admin tabs like "Member Mgmt" and "Manage Tutors" cause a blank screen because `AdminMemberManagement` doesn't exist. `LiveCalendar` crashes with `e.map is not a function` due to a 401 Unauthorized API error (missing auth headers).

- **[NEW] `apps/web/src/components/AdminMemberManagement.tsx`**
  - Build a comprehensive data table for users.
  - Connect to `/api/v1/users` (real DB data).
  - Include search, pagination, loading states, and empty states.
  - Implement role-based row visibility (Admin vs Super Admin).
  - Add "Export Data" functionality.
- **[MODIFY] `apps/web/src/pages/Dashboards.tsx`**
  - Import the new `AdminMemberManagement` component.
- **[MODIFY] `apps/web/src/components/LiveCalendar.tsx`**
  - Fix the `fetch` call to include `Authorization: Bearer <token>` headers to resolve the 401 and `.map` crash.

---

### 2. Real Learning Flow

**Problem:** Video progress is currently mocked, and completion is either instant or not tracked accurately.

- **[MODIFY] `apps/api/src/models/LessonProgress.ts` & `apps/api/src/routes/lessonProgress.routes.ts`**
  - Add `lastWatchTime` (number) and `duration` (number) to the schema.
  - Update the API controllers to accept and store these precise video stats.
- **[MODIFY] `apps/web/src/components/LessonPlayer.tsx`**
  - Integrate a real YouTube API tracker (e.g. `react-youtube`).
  - Send sync requests to the backend every 10 seconds and on pause/unload.
  - Resume the video exactly where the student left off (`lastWatchTime`).
  - Calculate accurate `watchPercentage = (lastWatchTime / duration) * 100`.
  - Only allow the "Mark Completed" state if `watchPercentage >= 90%`.
  - Enforce sequential unlocking for the next lessons.

---

### 3. Quiz / Test Flow

**Problem:** Quizzes inside the lessons use hardcoded mock data.

- **[MODIFY] `apps/web/src/components/LessonPlayer.tsx`**
  - Remove `LESSONS_DATA.quiz` mock structure.
  - Fetch real questions dynamically from `/api/v1/quiz` or `/api/v1/games/questions`.
  - Calculate the score on submission, post the score to the backend, and record pass/fail state.
- **[NEW/MODIFY] Leaderboard & Rank Logic**
  - Calculate rank based on score and completion time when showing the result page to the student.
  - Display the submission report (correct/wrong breakdown).

---

### 4. Certificate Flow

**Problem:** Certificates generate without strict gating, and lack real verification endpoints.

- **[NEW] `apps/api/src/models/Certificate.ts` & `Certificate Routes`**
  - Create a MongoDB model to securely issue unique `certificateId`s.
- **[MODIFY] `apps/web/src/components/CertificateGenerator.tsx`**
  - Hide certificate generation strictly behind backend validation (`watchPercentage >= 90` AND `quizScore >= 80%`).
  - Inject real data: Student Name, Course, Completion Date, Score, Rank, Certificate ID, and a QR code linking to the verification route.
- **[NEW] Public Verification Routes (`apps/web/src/App.tsx` & new pages)**
  - Add route `/certificate/:certificateId` for public certificate validation.
  - Add route `/member/:memberId` for public profile verification.

---

## Verification Plan

### Manual Verification
1. Log in as **Admin**: Check that the 4 previously broken tabs now load a robust data table without crashing.
2. Log in as **Student**: Start a lesson, watch 5 seconds, reload the page, and ensure it resumes at 5 seconds. Ensure the lesson cannot be marked complete until 90% watched.
3. Log in as **Student**: Take the quiz (ensure it uses DB questions). Pass the quiz to unlock the certificate. Generate certificate, scan/click the QR link, and verify it successfully loads the public verification page.
