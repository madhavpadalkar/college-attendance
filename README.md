# Attendly — College Attendance Management System

A clean, responsive, mobile-first **Progressive Web App (PWA)** for college students to track Theory and Practical attendance separately, build custom timetables, receive 5-minute pre-class alerts, and predict their 75% attendance target.

## Features

- **First-Time Setup Wizard** — Guided 4-step onboarding for department, class/year, division, practical batch, timetable template, reminder settings, and optional sample logs.
- **Customizable Timetable Builder** — Monday–Saturday schedules with separate **Theory** and **Practical/Lab** slots, subject codes, optional faculty & room numbers, edit/duplicate/delete controls, Day View & Week Grid View, and starter templates (Computer, Mechanical, Civil, or Blank).
- **Multi-Department / Class Profiles** — Manage separate profiles, timetables, and attendance records in one app.
- **Smart Pre-Class Alerts** — Browser / Service Worker notifications with automatic **in-app alert banner fallback** (default: 5 minutes before every lecture or practical, customizable 1–60 minutes) plus a test alert preview.
- **Daily Attendance Marking** — One-tap **Present**, **Absent**, and **Cancelled / Holiday** controls, calendar date picker for past dates, bulk day actions, and an **Extra Lecture / Practical** modal for unscheduled classes.
- **Analytics & 75% Predictor** — **Daily**, **Weekly**, **Monthly**, and **Overall / Subject-wise** views powered by Recharts:
  - Strictly separated **Theory**, **Practical**, and **Combined** calculations.
  - Color-coded status highlights: **Green** (≥ 75%), **Yellow** (70%–74.9%), **Red** (< 70%).
  - Recovery formula when `< 75%`: `Math.ceil((0.75 * total - attended) / 0.25)`
  - Safe-to-miss formula when `>= 75%`: `Math.floor((attended - 0.75 * total) / 0.75)`
  - Interactive **Bunk & Recovery Simulator**.
- **Dark / Light / System Theme** — Smooth theme toggle persisted locally.
- **JSON Backup & Timetable Sharing** — Export full backups or share just your timetable JSON with classmates; import as a new profile or replace existing data.
- **PWA Ready** — Web app manifest, SVG icon, and service worker for offline shell caching.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Lucide React** icons
- **Recharts** visualizations
- Persistent **`localStorage`** storage

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```
