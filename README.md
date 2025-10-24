# USOF Frontend

A React + Redux web client for the **USOF** platform that visualizes and interacts with the REST API from the **usof-backend** challenge. The app implements the required pages, pagination, comments with nesting and default sorting, input validation with meaningful errors, and responsive UI.

---

## Table of Contents

- [Overview](#overview)
- [Key Features (Act: Basic)](#key-features-act-basic)
- [Tech Stack & Style Guides](#tech-stack--style-guides)
- [Screenshots](#screenshots)
- [Requirements & Dependencies](#requirements--dependencies)
- [Configuration](#configuration)
- [Running Locally](#running-locally)
- [Scripts](#scripts)
- [Implementation Details](#implementation-details)
- [Accessibility & Responsiveness](#accessibility--responsiveness)
- [Troubleshooting](#troіubleshooting)

---

## Overview

**USOF Frontend** is application that consumes the usof-backend API and renders a forum-like experience with posts, categories, profiles, and nested comments. Every page contains a header with service name, search, and user identity (role/login/avatar), and a logout option is available on every page for authenticated users.

---

## Key Features (Act: Basic)

- **Header & Menu** on all pages, including:
  - Service name.
  - Global search for quick navigation.
  - Current user info: role, login, avatar; avatar links to profile.
  - Logout is available on every page.

- **Main Page**:
  - Displays **recently added posts** (sorted by last added).
  - Users can **manage sorting and filtering** parameters.

- **User Profile Page**:
  - Shows **user’s own posts**.
  - Authorized users can edit some personal data and update their own posts.

- **Pagination**:
  - Implemented either as classic **page-based pagination**.
  - Post **previews** show all required fields (publish date, title, author, etc.).
  - Thread **nesting** is logical and clear.

- **Comments**:
  - Users can **comment comments**.
  - **Default sort:** ascending by number of likes.

---

## Tech Stack

- **Allowed stack:** HTML, CSS, **React**, **Redux**.
- **Recommended tools & references:** React, React‑Redux, Redux DevTools, Fetch API / axios, Redux Thunk, npm/yarn, Flexbox, TinyMCE.

---

## Screenshots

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

---

## Requirements & Dependencies

- **Node.js** and **npm** installed.
- **usof-backend** API available and running locally.
- Recommended dev tools: Redux DevTools browser extension.

**Runtime dependencies (typical):**
- `react`, `react-dom`, `react-redux`, `redux`, `redux-thunk`, `axios`.

---

## Configuration

Create a `.env` file in the project root:
```bash
REACT_APP_API_URL=http://localhost:3000/api
```
- The frontend reads `REACT_APP_API_URL` to connect to the backend.
- Ensure the backend CORS allows requests from your frontend origin.

---

## Running Locally

1. **Clone** the repository and navigate to the project root.
2. Ensure **usof-backend** is running (default: `http://localhost:3000/api`).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm start
   ```
5. Open the app in your browser (usually `http://localhost:3001`).
6. **Complete the configuration** on first run if prompted.

---

## Project Structure

A typical structure:

```
/public
  index.html
/src
  /api           # axios instance, API helpers
  /components    # reusable UI components
  /pages         # route-level pages (Main, Profile, Post, Auth, Admin, etc.)
  /store         # Redux slices, async thunks, selectors
  /styles        # CSS modules or global styles
  /utils         # formatting, helpers
  App.jsx
  index.jsx
```

---

## Implementation Details

### Header & Navigation
- Present on **every page**; includes **service name**, **search**, **role/login/avatar**.
- Avatar navigates to **profile**. Include **logout** everywhere.

### Main Page
- Show **recent posts** sorted by last added; support **filters/sorts**.

### Profile Page
- Show and **sort** user’s posts; allow **editing** of personal data and own posts. fileciteturn1file4L10-L21

### Pagination
- **page-based** pagination.

### Comments
- Support **nested replies**.
- Default **sort by likes** for each post’s comments. 

---

## Accessibility & Responsiveness

- The app is **responsive** and displays correctly on **mobile/tablet** resolutions.

---

## Troubleshooting

- **Backend not running** → start **usof-backend** first and confirm `REACT_APP_API_URL` matches.
- **CORS errors** → configure CORS on backend for your frontend origin.
- **Build issues** → verify Node version and lockfile; reinstall deps.
- **Empty data** → seed backend DB and re-run.

