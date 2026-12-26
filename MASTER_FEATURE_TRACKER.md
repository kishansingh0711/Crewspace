# Master Feature Tracker (2026-12-22)
Summary level; split rows as work starts. Nothing is Verified yet.

| ID | Feature | State |
|---|---|---|
| F01 | Auth: signup, login, logout, sessions | Implemented |
| F02 | Email/phone OTP, password reset, 2FA | Not Started |
| F03 | Workspaces, members, roles | In Progress (invite code join, Owner/Member, remove member) |
| F04 | Sidebar, mobile drawer | Implemented |
| F05 | Glass Dock | In Progress |
| F06 | Global search / command palette | In Progress (pages, tasks, projects, notes) |
| F07 | Themes | In Progress |
| F08 | Overview dashboard | In Progress |
| F09 | Custom widgets | Not Started |
| F10 | Tasks | In Progress (create, status, delete) |
| F11 | Projects | In Progress (create, progress, delete) |
| F12 | Calendar | In Progress (agenda only) |
| F13 | Meetings / video | In Progress (scheduling + external link only; NO live video, needs LiveKit) |
| F14 | Team chat | In Progress (workspace channel, saved, refreshes every 3s; not true realtime) |
| F15 | Notes | In Progress (plain text) |
| F16 | Files | In Progress (upload/download/delete on server disk, 10MB limit; no cloud storage) |
| F17 | AI assistant | In Progress (works only when AI_API_KEY is set) |
| F18 | Team | In Progress (directory, invite, assign tasks) |
| F19 | Profile | In Progress (name, bio) |
| F20 | Notifications | In Progress (join, task assigned) |
| F21 | Analytics | Removed at owner request |
| F22 | Focus timer | In Progress |
| F23 | Goals, planner | In Progress (goals). Habits and time tracking removed at owner request |
| F24 | Word counter, JSON formatter | Implemented |
| F25 | Automations | Removed at owner request |
| F26 | Settings (17 categories) | In Progress (theme, motion, password, export) |
| F27 | Share Sheet | Removed with the Tools page |
| F28 | Wave Grid | Implemented |
| F29 | Sticky stacks #16 #17 | Not Started |
| F30 | Text Scroll #31, CSS Link #40 | Not Started |
| F31 | Smooth Caret #106, Theme Toggle #04 | Not Started |
| F32 | Text Roll, Flip Fade, Kinetic Loader | Not Started |
| F33 | GenerateButton, PopButton, 7 tooltips | Not Started |
| F34 | Bento grid, Stats counter, FAQ | In Progress (counter on dashboard, FAQ in settings; no bento) |
| F35 | PWA | Not Started |
| F36 | Automated tests | Not Started |
| F37 | Animation catalogue 01-107 | Removed (Motion Lab demo page deleted on request) |

## Update 5 (2026-12-22)
| Feature | State |
|---|---|
| Kanban drag and drop (with optimistic rollback, select fallback for touch/keyboard) | Implemented, untested in browser |
| Subtasks, comments, task description | Implemented, untested in browser |
| Notes: Markdown toolbar, preview, autosave, .md export | Implemented, untested in browser |
| Password reset | Partial: link is printed in the server terminal; no email provider |
| Landing page /welcome: Sticky Card Stack (Skiper #16 style, Framer Motion), Text Scroll (V1 only), Expandable Bento, FAQ accordion, Stats counter | Implemented, untested in browser |
| CSS Link variants 0-5, GenerateButton, PopButton, Tooltip | Implemented (own versions, not the original source files) |
| PWA | Partial: manifest + icon only; no service worker, no offline |
| Sticky Card Stack #17 (GSAP), Text Scroll V2/V3, Smooth Caret #106, Theme Toggle #04, Text Roll, Flip Fade, Kinetic Loader, Animated Tooltip variants, Lenis | Not Started |
| Email/phone OTP, 2FA, Google Calendar, live video, cloud storage, realtime chat, tests | Not Started: need external services or more work |

## Update 6 (2026-12-22)
| Feature | State |
|---|---|
| Notifications: unread badge, categories, per-category mute (Settings), mark read, delete, filters, links to source | Implemented, untested in browser |
| Notification events: task assigned, task due soon/overdue (checked when you open the app), chat @mention, meeting scheduled, member joined | Implemented, untested in browser |
| Browser notification alerts | Partial: only while a CREWSPACE tab is open (no service-worker push) |
| Email / mobile push notifications, quiet hours, daily digest | Not Started (email needs a provider) |
| Sticky Card Stack #17 (GSAP ScrollTrigger pin + scale/tilt), Lenis smooth scroll (landing page) | Implemented, own interpretation, untested in browser |
| Text Scroll V1, V2 (rise), V3 (slide in) | Implemented. V2/V3 are my interpretation: original source not available |
| Smooth Caret Input (used in search palette) | Implemented per spec, untested in browser |
| Animated Theme Toggle (switch), Text Roll (sidebar labels), Flip Fade Text (page loading), Kinetic Loader (chat loading) | Implemented, untested in browser |
| Animated Tooltips: 7 named variants (Cora, Smaug, Dori, Gram, Indis, Malva, Sadoc) | Names kept; animations are my own, NOT the original designs (not available) |

## Update 7 (2026-12-22)
Legend: "Needs key" = code is written; it shows "not configured" until the key is in .env. None of the key-based features could be tested here.
| Feature | State |
|---|---|
| Two-factor authentication (TOTP, recovery codes, login step) | Implemented; TOTP code math unit-tested; flow untested in browser |
| Quiet hours, daily digest, email-alert preference | Implemented (email part needs key) |
| Calendar month / week / day / agenda views, week start, time zone | Implemented, untested in browser. No drag-and-drop of events |
| Dashboard widgets: drag/arrow reorder, hide/show, saved to database | Implemented, untested in browser |
| Saved task views, task filters | Implemented, untested in browser |
| Chat: live updates (server-sent events), typing indicator, delete own message | Implemented, untested. Works on a single server only |
| Settings: region, notifications, security, sessions, privacy, storage, integrations status, AI, productivity, activity log, export (JSON + CSV), help, danger zone | Implemented, untested in browser. Language is English only |
| Account deletion, leave workspace, rename workspace | Implemented, untested |
| Phone validation (+91, 10 digits), profile phone | Implemented, unit-tested |
| Email OTP (Gmail or Resend) and phone OTP (Twilio) with expiry, cooldown, attempt limit | Code written. Needs key |
| Email notifications | Code written. Needs key |
| S3 / R2 file storage, storage quota | Code written. Needs key (quota works locally) |
| LiveKit video meetings (pre-join, grid, screen share, chat via LiveKit UI) | Code written. Needs key. No waiting-room, host-admit or recording |
| Google Calendar OAuth + sync (push own events, import next 60 days) | Code written. Needs key. Remote deletions are not synced |
| Automated tests | Partial: unit tests for TOTP, Markdown, phone, preferences. No integration or end-to-end tests |
| Not built | Multiple workspaces, Hindi UI, passkeys, ownership transfer, push notifications with app closed, offline mode, org chart, shared templates |

| Login, Google sign-in, Admin/Leader/Member roles, task approval flow | Built; tested in a browser on SQLite with a mock Google server |

## Study Library
Student profile, PDF upload, browse/search/filter, download, bookmarks, reports, CR Panel, Admin CR management, CR / Admin login. Tested locally with SQLite and local file storage. Supabase Storage and Supabase Postgres not tested for this feature.
