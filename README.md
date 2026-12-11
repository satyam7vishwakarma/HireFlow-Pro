# HireFlow Pro

### Full Stack Recruitment & Applicant Tracking System

![Next.js](https://img.shields.io/badge/Next.js-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-blue?logo=typescript)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-blue?logo=postgresql)
![Prisma](https://img.shields.io/badge/Prisma-black?logo=prisma)
![Supabase](https://img.shields.io/badge/Supabase-green?logo=supabase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38BDF8?logo=tailwindcss)

## Overview

HireFlow Pro is a full-stack recruitment management platform
designed to connect candidates, recruiters and administrators
through a centralized applicant tracking system.

## Features

### Administrator

- Role-based administrator dashboard
- User management
- Recruiter account management
- Platform-wide job monitoring
- Application monitoring
- Recruitment analytics
- Administrator account information

### Recruiter

- Recruiter dashboard
- Company profile management
- Job creation and management
- Applicant management
- Candidate skill matching
- Drag-and-drop recruitment pipeline
- Interview scheduling
- Recruitment analytics
- In-app notifications

### Candidate

- Candidate dashboard
- Profile management
- Job search and filtering
- Saved jobs
- Job applications
- Application status tracking
- Private PDF resume upload and download
- Interview tracking
- In-app notifications

## Applicant Tracking System

The recruitment pipeline supports:

Applied -> Screening -> Shortlisted -> Interview ->
Offered -> Hired

Rejection and withdrawal statuses are also represented
in the application data model.

## Skill Matching

HireFlow Pro compares job-required skills against candidate
profile skills to calculate a percentage-based match score.

The matching system identifies matched and missing skills.

This is a deterministic keyword matching implementation,
not a machine learning model or automated hiring decision system.

## Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js App Router |
| Language | TypeScript |
| Frontend | React |
| Styling | Tailwind CSS |
| Animation | Motion |
| Database | PostgreSQL |
| ORM | Prisma |
| File Storage | Supabase Storage |
| Authentication | Database-backed sessions |
| Validation | Zod |
| Password Hashing | bcryptjs |
| Icons | Lucide React |
| Deployment Target | Vercel |

## Architecture

Browser
    |
Next.js Application
    |
Server Components and API Routes
    |
Authentication and Authorization
    |
Prisma ORM
    |
PostgreSQL Database

Private resume files are stored separately in Supabase Storage.

## Project Structure

    hireflow-pro/
    |-- prisma/
    |   |-- schema.prisma
    |-- scripts/
    |-- certs/
    |-- src/
    |   |-- app/
    |   |   |-- admin/
    |   |   |-- recruiter/
    |   |   |-- candidate/
    |   |   |-- notifications/
    |   |   |-- api/
    |   |-- components/
    |   |-- generated/
    |   |-- lib/
    |-- public/
    |-- prisma7.config.ts
    |-- next.config.ts
    |-- package.json
    |-- .env.example
    |-- README.md

## Local Installation

1. Clone the repository.
2. Install dependencies using npm ci.
3. Copy .env.example to .env.
4. Configure PostgreSQL and Supabase credentials.
5. Configure the trusted database CA certificate if required.
6. Generate the Prisma client.

    npx prisma generate --config prisma7.config.ts

7. For a new development database, initialize the schema.

    npx prisma db push --config prisma7.config.ts

8. Start the development server.

    npm run dev

Open http://localhost:3000.

Use a private Supabase bucket named resumes with PDF-only
uploads and a maximum file size of 4 MB.

## Environment Variables

| Variable | Description |
|---|---|
| DATABASE_URL | PostgreSQL connection string |
| SUPABASE_URL | Supabase project URL |
| SUPABASE_SECRET_KEY | Server-only storage credential |
| SUPABASE_RESUME_BUCKET | Private resume bucket |
| APP_ORIGIN | Trusted application origin |

Never expose database credentials or Supabase secret keys
in client-side code or public repositories.

## API Endpoints

| Endpoint | Purpose |
|---|---|
| /api/auth/register | Account registration |
| /api/auth/login | Authentication |
| /api/auth/logout | Session termination |
| /api/auth/me | Current authenticated user |
| /api/admin/users | User administration |
| /api/admin/platform | Platform monitoring |
| /api/recruiter/jobs | Recruiter job management |
| /api/recruiter/company | Company profile |
| /api/candidate/jobs | Candidate job portal |
| /api/candidate/profile | Profile and resume management |
| /api/workspace | Recruitment workflows |
| /api/health | Database health check |

## Database Models

- User
- Session
- CandidateProfile
- RecruiterProfile
- Job
- Application
- ApplicationHistory
- Interview
- SavedJob
- Notification

## Security

- Password hashing with bcrypt
- HTTP-only session cookies
- Hashed session tokens
- Role-based access control
- Server-side input validation
- Origin validation
- Private resume storage
- Security response headers
- Environment variable protection

## Verification

    npx tsc --noEmit
    npm run build
    npm audit --omit=dev

TypeScript and production builds have passed during development.

## Functional Testing Checklist

- [ ] Candidate registration and login
- [ ] Recruiter registration and approval
- [ ] Role-based access restrictions
- [ ] Job creation and publication
- [ ] Candidate application submission
- [ ] Private resume upload and download
- [ ] Duplicate application prevention
- [ ] Recruitment pipeline transitions
- [ ] Interview scheduling
- [ ] Notification delivery
- [ ] Mobile responsiveness
- [ ] Cross-account access restrictions
- [ ] Production deployment verification

## Future Enhancements

- AI-assisted resume analysis
- Email notifications
- Email verification
- Distributed authentication rate limiting
- Resume malware scanning
- Advanced recruitment reports
- Automated integration tests

## Project Status

Core feature development completed.
Integration testing and deployment verification are ongoing.

This project is a portfolio demonstration and is not yet
intended for processing real recruitment data.

## Author

**Satyam Vishwakarma**

Full Stack Developer

GitHub: https://github.com/satyam7vishwakarma