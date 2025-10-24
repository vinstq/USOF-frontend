# USOF Frontend — Full‑Fledged Documentation
---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. CBL Stages — Progress & Plan](#2-cbl-stages--progress--plan)
  - [2.1 Act: Basic](#21-act-basic)
  - [2.2 Act: Creative](#22-act-creative)
- [3. Architecture & Algorithm of the Program](#3-architecture--algorithm-of-the-program)
  - [3.1 High-Level Architecture](#31-high-level-architecture)
  - [3.2 Application State Model (Redux)](#32-application-state-model-redux)
  - [3.3 Routing Model](#33-routing-model)
  - [3.4 Data Flow Algorithm (End‑to‑End)](#34-data-flow-algorithm-endtoend)
- [4. Core Feature Algorithms](#4-core-feature-algorithms)
  - [4.1 Authentication (Login / Logout / Me)](#41-authentication-login--logout--me)
  - [4.2 Posts (Listing / Sorting / Filtering / Pagination)](#42-posts-listing--sorting--filtering--pagination)
  - [4.3 Post Details (Nested Comments, Default Sort by Likes ↑)](#43-post-details-nested-comments-default-sort-by-likes-↑)
  - [4.4 User Profile (Own Posts, Edit Profile)](#44-user-profile-own-posts-edit-profile)
  - [4.5 Categories](#45-categories)
  - [4.6 Admin (Users Management)](#46-admin-users-management)
- [5. API Integration Contract](#5-api-integration-contract)
- [6. UI/UX Guidelines](#6-uiux-guidelines)
- [7. Project Structure](#7-project-structure)
- [8. Local Setup & Running](#8-local-setup--running)
- [9. Roadmap](#9-roadmap)

---

## 1. Project Overview

**USOF Frontend** is a React + Redux application that consumes the **usof-backend** REST API to deliver a forum‑like experience:
- Global header on every page (service name, search, role/login/avatar, logout).
- Main page with **latest posts**, **sorting** and **filters**, and **pagination**.
- Post details with **nested comments** where **default sorting is ascending by likes**.
- User profile page with the user’s own posts (sorting) and profile editing.
- Forms with **validation** and **meaningful error messages**.
- **Responsive** UI (mobile/tablet/desktop).

---

## 2. CBL Stages — Progress & Plan

### 2.1 Act: Basic

**Goal:** Deliver the minimum, fully working forum UI with real API data.

**Checklist:**
- **Header** on every page: service name, search, user role/login/avatar, **Logout** everywhere.
- **Main page**: shows **most liked** by default; provides **sorting** and **filtering** controls.
- **Pagination**: page‑based.
- **Post previews**: show key metadata (title, author, dates, counters, category, status).
- **Post details**: content + **nested comments**; **default sort by likes ↑**.
- **Profile page**: user’s own posts; basic profile edits.
- **Validation**: all forms provide relevant error messages.
- **Real data**: all pages consume **actual API**.

**Notes:**
- All async data accessed through **Redux thunks** with a shared `axios` instance using `REACT_APP_API_URL`.
- Comments are displayed via a tree traversal helper (`deepMap`/`buildTree`) for nested rendering.

**Evidence of Completion:**
1. **Register Page** 
![Register page](docs/screenshots/register-page.png)
2. **Login Page**
![Sign In page](docs/screenshots/sign-in-page.png)
3. **Main Page** with filters, sorting, and pagination.
![Main page](docs/screenshots/main-page.png)
4. **Post Details** with nested comments (default sorted by likes ↑).
![Post Details](docs/screenshots/post-details.png)
5. **Profile Page** with user’s posts and profile edit.
![Profile page](docs/screenshots/profile-page.png)
6. **Settings Page** With the ability to change avatar, login, name, email, role and password.
![Settings page](docs/screenshots/settings-page.png)
7. **Categories Page** With a list of existing categories and the ability to delete, edit, and create categories for the admin.
![Settings page](docs/screenshots/categories-page.png)
8. **Users list** With a list of existing users, their rating, and the ability to delete, edit, and create users for the admin.
![Settings page](docs/screenshots/users-list.png)
---

### 2.2 Act: Creative

**Goal:** Improve UX, originality, and engagement without breaking core flows.

**Implemented / Planned Enhancements:**
- [x] **Reactions** on comments; extend to posts (planned toggle in settings).
- [x] **Share** post to social media (Telegram/FB/Twitter).
- [x] **Footer** (global), with quick links and contacts.
- [x] **Statistics page**: top posts, top users, reactions trend.
- [x] **Theme** toggle (Light/Dark).

---

## 3. Architecture & Algorithm of the Program

### 3.1 High-Level Architecture

```
React (Components/Pages)  <—>  Redux (Slices/Selectors/Thunks)  <—>  API (axios)  <—>  usof-backend
                 ↑                                                  |
                 └────────────── Router (hash or history) ──────────┘
```

- **React**: presentational + container components per route.
- **Redux**: source of truth for entities (auth, posts, comments, categories, users). Thunks handle async I/O.
- **axios**: configured base URL via `.env` (`REACT_APP_API_URL`). Interceptors attach `Authorization` if present.
- **Router**: custom hash router (or React Router). `navigate()` updates URL and triggers the matching page component.

### 3.2 Routing Model

- `/#/` — Main page (feed with sorting/filtering/pagination).
- `/#/post/:id` — Post details (content + comments tree).
- `/#/profile/:id` — User profile (own posts, edit profile).
- `/#/login`, `/#/register`, `/#/reset` — Auth flows.
- `/#/categories` — Browse posts by category.
- `/#/admin/users` — Admin users management (role‑guarded).

---

## 4. Core Feature Algorithms

### 4.1 Authentication (Login / Logout / Me)

**Login:**
1. User submits credentials.
2. Validate fields on client (non‑empty, email/login rules).
3. `POST /auth/login` → receive `token` + `user`.
4. Save `token` to storage; set axios Authorization header.
5. `dispatch(auth.setUser(user))`; navigate to previous/target route.

**Me (session restore):**
1. On app load, read `token` from storage; if present set header.
2. `GET /auth/me` → set user in store; otherwise clear session.

**Logout:**
1. Clear token from storage and axios header.
2. `dispatch(auth.logout())`; navigate to landing route.

### 4.2 Posts (Listing / Sorting / Filtering / Pagination)

**Listing:**
1. Collect UI params (page, limit, sort, category, search, date range).
2. `GET /posts` with query params; backend returns `{ items, total }`.
3. Normalize items; store in `posts.list`, set `total`, `page`.

**Sorting/Filtering:**
- Update `posts.sort` / `posts.category` / `posts.search` in state.
- Trigger a refetch (`posts.fetch`) with the new params.

**Pagination:**
- On `Next/Prev` press, update `page`; refetch with new offset.

### 4.3 Post Details (Nested Comments, Default Sort by Likes ↑)

**Algorithm to render nested comments:**
1. Fetch comments: `GET /posts/:id/comments?sort=likes_asc`.
2. Build a tree: group by `parentId`, attach `children` arrays.
3. Render depth‑first; provide “Reply” on every node.

**Reactions:**
1. `POST /comments/:id/reaction` with `{ type: 'like'|'dislike' }`.
2. Update counters; resort if needed (likes ascending).

### 4.4 User Profile (Own Posts, Edit Profile)

- Fetch `user` info and `posts` filtered by `authorId`.
- Edit profile: validate fields; `PATCH /users/:id`.
- Update store on success and re‑render.

### 4.5 Categories

- Preload categories list; expose as filter on Main and Profile.
- Use slug/ID in query to fetch posts in a category.

### 4.6 Admin (Users Management)

- Guard route by role (`admin`).
- Provide users listing, role changes, locking/unlocking accounts.
- Reflect changes immediately in store for responsive UX.

---

## 5. API Integration Contract

- **Auth**
  - `POST /auth/register` → `{ user }`
  - `POST /auth/login` → `{ token, user }`
  - `GET /auth/me` → `{ user }`
  - `POST /auth/logout` → `{ ok: true }`

- **Posts**
  - `GET /posts?sort=&page=&limit=&search=&category=&date_from=&date_to=` → `{ items, total }`
  - `GET /posts/:id` → `{ post }`
  - `POST /posts` (auth) → `{ post }`
  - `PATCH /posts/:id` (auth) → `{ post }`
  - `DELETE /posts/:id` (auth) → `{ ok: true }`

- **Comments**
  - `GET /posts/:id/comments?sort=likes_asc` → `{ items }`
  - `POST /comments` (auth) → `{ comment }`
  - `POST /comments/:id/like` (auth) → `{ likes, dislikes }`

- **Users**
  - `GET /users/:id` → `{ user }`
  - `PATCH /users/:id` (auth) → `{ user }`

- **Categories**
  - `GET /categories` → `{ items }`

- **Admin**
  - `GET /admin/users` (admin) → `{ items }`
  - `PATCH /admin/users/:id` (admin) → `{ user }`

---

## 6. UI/UX Guidelines

- **Header** is persistent; avatar links to profile; logout visible when authenticated.
- **Post card** shows essential metadata; consistent spacing and clickable area.
- **Modals** for editor/reply; prevent layout shift; scrollable dropdowns in modals.
- **Empty states** for lists; skeletons for loading.
- **Toasts** for success/error feedback.

---

## 7. Project Structure

```
/public
/src
  /api           # axios instance and API adapters
  /components    # UI components (Header, PostCard, Comment, Pagination, etc.)
  /pages         # Main, PostDetails, Profile, Auth, Categories, Admin
  /store         # Redux slices: auth, posts, comments, categories, users, adminUsers
  /styles        # CSS files, variables, breakpoints
  /utils         # helpers (date formatting, avatar url, tree builders)
  App.jsx
  index.jsx
```

---

## 8. Local Setup & Running

1. Ensure **Node.js** + package manager installed.
2. `cp .env.example .env` (or create `.env`) and set:
   ```bash
   REACT_APP_API_URL=http://localhost:3000/api
   ```
3. Install and run:
   ```bash
   npm install
   npm start
   ```
4. Make sure **usof-backend** is running and CORS allows the frontend origin.

---

## 9. Roadmap

- Finish **Act: Creative** features (share, footer, statistics, theme).
- Add **post reactions** parity with comments.
- Introduce **React Query** or RTK Query for data fetching (optional refactor).
- Add **i18n** layer and locales (en/uk).
- Expand E2E coverage.

---
