
# AttendEase – Employee Attendance Management System

AttendEase is a modern workforce management platform designed to simplify employee attendance tracking, working hours calculation, and leave management.

## Features

- Role-Based Access Control (Admin, HR, Employee)
- Secure Authentication
- Employee Account Management
- Attendance Check-In / Check-Out
- Automatic Working Hours Calculation
- Leave Application Management
- HR Dashboard
- Employee Dashboard
- Admin Dashboard
- Attendance Reports and Analytics
- In-App Notification Center & Email Notifications (Nodemailer)

## Notification APIs

Authenticated endpoints under `/api/notifications`:

- `GET /api/notifications` — List the authenticated user's notifications with pagination (`page`, `limit`, `unreadOnly`, `type`).
- `GET /api/notifications/unread-count` — Get the unread notification count.
- `PATCH /api/notifications/:id/read` — Mark a single owned notification as read (`readAt`).
- `PATCH /api/notifications/read-all` — Mark all unread notifications for the signed-in user as read.
- `DELETE /api/notifications/:id` — Delete an owned notification.

## Email Configuration (SMTP)

Configure the following variables in `backend/.env` (see `backend/.env.example`):

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-smtp-user@example.com
SMTP_PASS=your-app-password
SMTP_FROM="AttendEase" <no-reply@attendease.example.com>
```

Workflow notification emails are dispatched non-blockingly after database transactions commit and fail safely without rolling back application data if SMTP delivery fails.

## Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Axios
- React Hook Form
- Zod

### Backend
- Node.js
- Express.js
- TypeScript
- Prisma ORM

### Database
- Supabase PostgreSQL

### Authentication & Security
- bcrypt
- JWT
- HTTP-only Cookies
- Role-Based Access Control

## Project Structure

```text
attendease/
├── frontend/
├── backend/
└── README.md
```

## User Roles

- ADMIN: Manages HR and Employee accounts.
- HR: Manages employee attendance and leave requests.
- EMPLOYEE: Tracks personal attendance and applies for leave.

## Installation

Installation and setup instructions will be added during development.

## Project Status

Currently under development.

## License

This project is developed for educational and professional project submission purposes.
