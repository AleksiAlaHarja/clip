# Clip

A lightweight, real-time clipboard for transferring text, screenshots, and files between devices — no account required.

---

## Table of Contents

- [Features](#features)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
  - [1. Firebase (Database)](#1-firebase-database)
  - [2. Server (PHP)](#2-server-php)
  - [3. Configure the App](#3-configure-the-app)
  - [4. Set Admin Credentials](#4-set-admin-credentials)
- [Usage](#usage)
- [Resetting Files and Database](#resetting-files-and-database)
  - [Reset Uploaded Files](#reset-uploaded-files)
  - [Reset Firestore (Database)](#reset-firestore-database)
- [File Structure](#file-structure)

---

## Features

- **Shared boards** — Every unique URL hash (e.g. `/#abcd`) is its own private board
- **Paste anything** — Text, images, and files via Ctrl+V, drag & drop, or the mobile Paste button
- **File uploads** — Files are stored on the server and linked in Firestore
- **QR code** — Scan to open the same board on another device instantly
- **Join by ID** — Type a board ID in the input field and tap Go
- **Auto-cleanup** — Uploaded files older than 30 days are deleted automatically on the next upload
- **Admin reset** — A password-protected reset button clears all uploaded files from the server

---

## How It Works

1. Opening the app generates a random 4-character board ID in the URL hash (e.g. `/#x3m9`).
2. Anyone who visits the same URL shares the same board in real time via Firebase Firestore.
3. Text clips are stored directly in Firestore. Files are uploaded to the PHP backend (`upload.php`) and the resulting URL is stored in Firestore.
4. Clicking a text clip copies it to the clipboard. Files open or download on click.

---

## Tech Stack

| Layer     | Technology                     |
|-----------|-------------------------------|
| Frontend  | HTML, CSS, Vanilla JS (ES module) |
| Database  | Firebase Firestore             |
| Backend   | PHP (`upload.php`, `reset.php`) |
| File storage | Server filesystem (`uploads/` directory) |

---

## Prerequisites

- A web server with **PHP 7.4+** (Apache or Nginx)
- A **Firebase** project (free Spark plan is sufficient for personal use)
- Write access to the server directory so PHP can create the `uploads/` folder

---

## Setup

### 1. Firebase (Database)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Navigate to **Firestore Database** and click **Create database**. Choose **Start in test mode** to get started quickly (see [Security Rules](https://firebase.google.com/docs/firestore/security/get-started) when going to production).
3. Go to **Project Settings → Your apps → Web app** (add one if needed) and copy your Firebase config object. It looks like:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```

### 2. Server (PHP)

Deploy the project files to any PHP-capable web server:

```bash
# Example: copy files to an Apache web root
cp index.html app.js upload.php reset.php /var/www/html/clip/
```

The `uploads/` directory is created automatically by `upload.php` on the first upload. Make sure the web server user (e.g. `www-data`) has write permission to the deployment directory:

```bash
chown -R www-data:www-data /var/www/html/clip/
```

### 3. Configure the App

Open `app.js` and replace the placeholder Firebase config with your own values from step 1:

```js
const firebaseConfig = {
    apiKey: "YOUR_API_KEY_HERE",          // ← replace
    authDomain: "your-project-id.firebaseapp.com",  // ← replace
    projectId: "your-project-id",         // ← replace
    storageBucket: "your-project-id.firebasestorage.app", // ← replace
    messagingSenderId: "YOUR_SENDER_ID",  // ← replace
    appId: "YOUR_APP_ID"                  // ← replace
};
```

Also check the URL path in `upload.php` line 45 — update `/clip/` if you deploy to a different subdirectory:

```php
echo $protocol . $_SERVER['HTTP_HOST'] . "/clip/" . $target_file;
//                                         ^^^^^^ update this to match your path
```

### 4. Set Admin Credentials

`reset.php` reads credentials from environment variables. Set them in your web server configuration — **never hard-code them in source files**.

**Apache** (in `.htaccess` or `VirtualHost` block):

```apache
SetEnv ADMIN_USERNAME your_admin_user
SetEnv ADMIN_PASSWORD your_secure_password
```

**Nginx** (via `fastcgi_param` in your PHP location block):

```nginx
fastcgi_param ADMIN_USERNAME your_admin_user;
fastcgi_param ADMIN_PASSWORD your_secure_password;
```

**systemd / shell** (if running PHP-FPM or a dev server):

```bash
export ADMIN_USERNAME=your_admin_user
export ADMIN_PASSWORD=your_secure_password
```

---

## Usage

| Action | How |
|--------|-----|
| Open a new board | Visit the app — a random ID is generated automatically |
| Share the board | Copy the URL (click the blue ID badge) or scan the QR code |
| Join an existing board | Type the 4-character ID in the input field and tap **Go** |
| Paste text or image | Ctrl+V anywhere on the page, or tap **Tap here to Paste** on mobile |
| Upload a file | Drag & drop onto the page, or tap **Upload** |
| Copy a text clip | Click the clip — it is copied to your clipboard |
| Delete a clip | Click the **×** button on any clip |
| Zoom in on the QR code | Click the QR code |

---

## Resetting Files and Database

### Reset Uploaded Files

All uploaded files live in the `uploads/` directory on the server.

**Via the admin UI (recommended):**

1. Click the **trash icon** (top-right corner of the app).
2. Enter your admin username and password.
3. Click **Reset System**.

The server deletes every file in `uploads/` and returns a report showing how many files were removed and how much space was freed.

**Manually on the server:**

```bash
rm -rf /var/www/html/clip/uploads/*
```

> **Note:** Files older than 30 days are also deleted automatically each time any file is uploaded.

### Reset Firestore (Database)

The admin reset clears only the server files. Firestore clip records (text clips and file links) must be cleared separately.

**Option A — Firebase Console (easiest):**

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Go to **Firestore Database → Data**.
3. Select the `boards` collection and delete it (or delete individual board documents).

**Option B — Firebase CLI:**

```bash
# Install the CLI if needed
npm install -g firebase-tools
firebase login

# Delete all data in the boards collection
firebase firestore:delete --all-collections --project your-project-id
```

> After a full reset, old board URLs still work but will show an empty board, because both the files and the Firestore records are gone.

---

## File Structure

```
clip/
├── index.html      # UI — board view, paste/upload buttons, admin modal
├── app.js          # Firebase logic — real-time listener, upload, paste handling
├── upload.php      # Receives file uploads, saves to uploads/, returns URL
├── reset.php       # Admin endpoint — deletes all files in uploads/
└── uploads/        # Created automatically on first upload
```
