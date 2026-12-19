# KaamSetu — End-to-End Backend Project Workflow Documentation

> **Document Scope & Source of Truth**
> This document explains the complete working of the **KaamSetu** backend strictly based on the actual implementation inside `Backend/`. Planned or unimplemented features are explicitly separated from implemented functionality, and known discrepancies or bugs discovered in the code are clearly flagged so that a new developer is never misled.
>
> **Important Note on Outdated Docs:** Root files such as `AGENTS.md` and `project-docs/DEVELOPMENT_PROGRESS.md` still describe an early stage of the project (no ORM, pending auth/modules). In reality, the current codebase uses **TypeORM** on top of `mysql2` and implements authentication, password reset, admin/executive management, labour categories, labour management, bookings, labour assignments, and attendance tracking.

---

## Table of Contents

1. [Project Overview and Business Model](#1-project-overview-and-business-model)
2. [Backend Architecture and Technology Stack](#2-backend-architecture-and-technology-stack)
3. [Complete Repository Cloning and Initial Setup](#3-complete-repository-cloning-and-initial-setup)
4. [Authentication and Authorization Workflow](#4-authentication-and-authorization-workflow)
5. [Admin Management Workflow](#5-admin-management-workflow)
6. [Executive Management and Complete Executive Workflow](#6-executive-management-and-complete-executive-workflow)
7. [Labour Onboarding and Labour Management](#7-labour-onboarding-and-labour-management)
8. [Customer Management Workflow](#8-customer-management-workflow)
9. [Complete Booking Lifecycle](#9-complete-booking-lifecycle)
10. [Labour Assignment Workflow](#10-labour-assignment-workflow)
11. [Attendance Management Workflow](#11-attendance-management-workflow)
12. [Payment Management Workflow](#12-payment-management-workflow)
13. [Database Architecture and Relationships](#13-database-architecture-and-relationships)
14. [Complete Role and Permission Matrix](#14-complete-role-and-permission-matrix)
15. [API Architecture Overview](#15-api-architecture-overview)
16. [Complete Real-World Scenario](#16-complete-real-world-scenario)
17. [Business Rules, Edge Cases, and Known Code Issues](#17-business-rules-edge-cases-and-known-code-issues)
18. [Current Implementation vs. Future Improvements](#18-current-implementation-vs-future-improvements)

---

## 1. Project Overview and Business Model

### What is KaamSetu?
**KaamSetu** is a centralized construction labour booking and workforce management platform designed to digitize the unorganized daily-wage construction labour market. Instead of customers searching informally for workers each day and workers waiting at local labour chowks without guaranteed work, KaamSetu acts as a managed intermediary.

### What Problem Does It Solve?
- **For Customers:** Finding reliable, category-specific construction workers (e.g., masons, plumbers, electricians) at predictable daily wages is slow and error-prone.
- **For Labourers:** Daily-wage workers often lack smartphones, digital literacy, or reliable access to continuous work.
- **For Operations Teams:** Manual tracking of worker allocations, agreed daily wages, attendance, and payments leads to disputes and poor visibility.

### Business Model
KaamSetu follows an **executive-mediated workforce operations model**:
- Customers submit work requests (bookings) specifying date, site address, and how many workers of each skill category they need.
- Admins oversee the platform, maintain the master list of labour categories, create field Executive accounts, and assign bookings to Executives.
- Field Executives act as the bridge between the platform and the physical workforce. They onboard workers, verify availability, assign suitable labourers to bookings, and record daily attendance.
- Labourers do **not** interact with the software directly. Their profiles, availability, assignments, and attendance are managed entirely by Admins and Executives on their behalf.

### Stakeholders and Responsibilities

| Stakeholder | Login Account? | Stored In Table | Core Responsibilities |
| :--- | :--- | :--- | :--- |
| **Admin** | **Yes** (`ADMIN`) | `users` | Bootstrapped via CLI script. Creates/manages Executives, manages Labour Categories, assigns Executives to bookings, can onboard/manage Labour, create bookings on behalf of Customers, manage booking statuses, labour assignments, and attendance. |
| **Executive** | **Yes** (`EXECUTIVE`) | `users` | Created by Admin. Onboards and manages their own Labourers, views/updates bookings assigned to them, updates booking statuses, assigns/removes Labourers on assigned bookings, and marks/updates attendance. |
| **Customer** | **Yes** (`CUSTOMER`) | `users` | Self-registers publicly. Creates bookings with category requirements, views their own bookings, edits their own bookings while `PENDING`, and views assigned labourers and attendance for their own bookings. |
| **Labour** | **No** | `labours` | Does **not** have login credentials or access to the API. Represented as managed worker profiles linked to a `LabourCategory` and an onboarding `Executive`. |

### Stakeholder Interaction Flow

```text
   Admin (Platform Owner)
     ├── Creates & Activates/Deactivates ──► Executive (Field Operator)
     ├── Creates/Updates/Deletes ──────────► LabourCategory (Skill Master)
     ├── Assigns Bookings To ──────────────► Executive
     └── Can Onboard/Manage ───────────────► Labour

   Customer (End Client)
     └── Submits Booking + Requirements ───► Booking (status: PENDING)
                                                │
                                 Admin assigns  │
                                 Executive      ▼
                                           Executive
                                                │
                                 Assigns        │
                                 suitable       ▼
                                           BookingLabour ◄── Labour (No Login)
                                                │
                                 Executive      │
                                 marks daily    ▼
                                           Attendance
                                                │
                                 (Schema only;  │
                                 API missing)   ▼
                                            Payment
```

### Why Is Labour Maintained in a Separate Table (`labours`)?
Keeping `labours` separate from `users` is an intentional domain design decision:
1. **No Login Needed:** Labourers do not need emails, passwords, JWT authentication, or password reset tokens (`resetPasswordToken`, `resetPasswordExpires`). Putting them in `users` would fill authentication columns with null/dummy values and widen the attack surface.
2. **Smartphone Independence:** Many construction workers do not use smartphones or email addresses. A worker profile only requires operational attributes: `name`, `phone`, optional `address`, default `dailyWage`, `categoryId`, `executiveId`, `isAvailable`, and `isActive`.
3. **Clear Ownership & Accountability:** Every labourer has a mandatory `onboardedBy` (`executiveId`) relationship pointing to the field Executive in `users` who recruited and manages them.
4. **Role Isolation:** The `users.role` enum strictly restricts authenticatable roles to `ADMIN`, `EXECUTIVE`, and `CUSTOMER`.

---

## 2. Backend Architecture and Technology Stack

### Folder Structure

```text
Backend/
├── server.js                          # Entry point: connects TypeORM DB & starts HTTP server
├── package.json                       # CommonJS config, dependencies, npm scripts
├── .env                               # Local environment variables (git-ignored)
├── image.png                          # Static image asset (unused by backend code)
├── PROJECT_WORKFLOW.md                # This documentation file
└── src/
    ├── app.js                         # Express app, middleware pipeline, route mounting, Swagger
    ├── config/
    │   ├── database.js                # TypeORM MySQL DataSource configuration
    │   └── swagger.js                 # OpenAPI 3.0 / swagger-jsdoc specification
    ├── entities/                      # TypeORM EntitySchema definitions (8 tables)
    │   ├── User.js                    # users table (ADMIN, EXECUTIVE, CUSTOMER)
    │   ├── LabourCategory.js          # labour_categories table
    │   ├── Labour.js                  # labours table (managed workers, no login)
    │   ├── Booking.js                 # bookings table
    │   ├── BookingRequirement.js      # booking_requirements table
    │   ├── BookingLabour.js           # booking_labours join/assignment table
    │   ├── Attendance.js              # attendances table
    │   └── Payment.js                 # payments table (entity only; no API module yet)
    ├── middlewares/
    │   ├── auth.middleware.js         # JWT verification + active user lookup
    │   ├── role.middleware.js         # Role-based access control (authorize(...roles))
    │   ├── validation.middleware.js   # express-validator rules & error formatter
    │   └── error.middleware.js        # AppError, catchAsync, centralized errorHandler
    ├── routes/                        # Express routers + Swagger JSDoc annotations
    │   ├── auth.routes.js             # Signup, login, profile (rate-limited)
    │   ├── password-reset.routes.js   # Forgot & reset password (rate-limited on forgot)
    │   ├── admin.routes.js            # Executive CRUD/status management
    │   ├── labour-category.routes.js  # Labour category CRUD
    │   ├── labour.routes.js           # Labour onboarding, listing, updates, status, availability
    │   ├── booking.routes.js          # Booking lifecycle + executive assignment
    │   ├── labour-assignment.routes.js# Assign/update/remove labourers on bookings
    │   └── attendance.routes.js       # Mark, view, list, and update attendance
    ├── controllers/                   # HTTP layer: extracts params/body, calls services, sends JSON
    │   ├── AuthController.js
    │   ├── PasswordResetController.js
    │   ├── AdminController.js
    │   ├── LabourCategoryController.js
    │   ├── LabourController.js
    │   ├── BookingController.js
    │   ├── LabourAssignmentController.js
    │   └── AttendanceController.js
    ├── services/                      # Business logic & database interactions
    │   ├── AuthService.js
    │   ├── PasswordResetService.js
    │   ├── AdminService.js
    │   ├── LabourCategoryService.js
    │   ├── LabourService.js
    │   ├── BookingService.js
    │   ├── LabourAssignmentService.js
    │   ├── AttendanceService.js
    │   └── testrun.js                 # Unused 2-line stray stub file
    ├── scripts/
    │   └── createAdmin.js             # One-time CLI bootstrap script for initial ADMIN
    ├── models/                        # Empty placeholder folder
    └── utilscls/                      # Empty placeholder folder
```

### Dependencies (`Backend/package.json`)

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `express` | `^5.3.0` | HTTP server and routing framework |
| `typeorm` | `^1.1.3` | ORM managing MySQL entities, repositories, query builder, and transactions |
| `mysql2` | `^3.24.6` | Underlying MySQL driver used by TypeORM |
| `reflect-metadata` | `^0.2.2` | Installed alongside TypeORM (not explicitly imported in `server.js` since `EntitySchema` is used instead of decorators) |
| `bcryptjs` | `^3.0.3` | Password and reset-token hashing (12 salt rounds) |
| `jsonwebtoken` | `^9.0.3` | Signing and verifying Bearer JWT tokens |
| `express-validator` | `^7.3.2` | Request body, path param, and query validation |
| `express-rate-limit` | `^8.7.5` | Rate limiting on signup, login, and forgot-password routes |
| `cors` | `^2.8.6` | Enables Cross-Origin Resource Sharing (currently open to all origins) |
| `dotenv` | `^18.0.10` | Loads environment variables from `.env` |
| `swagger-jsdoc` | `^6.3.0` | Parses `@swagger` JSDoc blocks from route files |
| `swagger-ui-express` | `^5.0.1` | Serves interactive Swagger UI at `/api-docs` |
| `nodemon` (dev) | `^3.1.14` | Auto-restarts server on file changes during development |

### Actual Request Execution Flow

Every HTTP request follows this layered pipeline:

```text
Incoming HTTP Request
   │
   ▼
Global Middlewares (src/app.js)
   ├── cors()
   ├── express.json()
   └── express.urlencoded({ extended: true })
   │
   ▼
Route Match (src/routes/*.routes.js)
   ├── rateLimit(...)             [only on /signup, /login, /forgot-password]
   ├── authenticate               [verifies JWT & checks user exists + isActive]
   ├── authorize(...allowedRoles) [checks req.user.role against allowed list]
   └── validate* middleware       [express-validator checks + handleValidationErrors]
   │
   ▼
Controller (src/controllers/*Controller.js)
   └── Extracts req.params / req.query / req.body / req.user
   └── Wrapped in catchAsync (except PasswordResetController)
   │
   ▼
Service (src/services/*Service.js)
   └── Enforces business rules, role-based data scoping & state transitions
   └── Interacts with TypeORM Repository / QueryRunner Transaction
   │
   ▼
MySQL Database (via TypeORM Entities in src/entities/*.js)
   │
   ▼
JSON Response
   └── Or 404 JSON Handler (if no route matched)
   └── Or Centralized errorHandler (src/middlewares/error.middleware.js)
```

> **Architectural Clarification:** Although `src/models/` exists, it is empty. Data modeling lives entirely in `src/entities/` using TypeORM `EntitySchema` objects (plain CommonJS, no TypeScript decorators).

---

## 3. Complete Repository Cloning and Initial Setup

### First-Time Initialization Sequence

```text
Clone GitHub Repository
   │
   ▼
Navigate to Backend/ & Install npm Dependencies
   │
   ▼
Create .env File & Configure Environment Variables
   │
   ▼
Create Empty MySQL Database (manually in MySQL)
   │
   ▼
Start Backend Server (npm run dev)
   │  └─► AppDataSource.initialize() auto-creates all 8 tables (when NODE_ENV !== 'production')
   ▼
Verify Server & Health Endpoint (/api/health) + Swagger UI (/api-docs)
   │
   ▼
Run Initial Admin Bootstrap Script (node src/scripts/createAdmin.js)
   │  └─► Creates admin@kaamsetu.com with ADMIN_PASSWORD
   ▼
Admin Logs In (POST /api/auth/login) & Receives JWT Token
   │
   ▼
Admin Creates Labour Categories & Executive Account(s)
   │
   ▼
System Becomes Operational (Executives onboard Labour; Customers register & book)
```

### Step-by-Step Developer Setup

#### 1. Prerequisites
Install the following before starting:
- **Git** (to clone the repository)
- **Node.js** (compatible with Express 5 and TypeORM 1.x; npm included)
- **MySQL Server** (running locally or accessible over the network)
- An API client such as **Postman**, **Thunder Client**, or the built-in **Swagger UI**

#### 2. Clone the Repository
```bash
git clone <repository-url>
cd KaamSetu
```

#### 3. Navigate to the Backend Folder
```bash
cd Backend
```
*(Note: The folder name is capitalized `Backend/`. On case-sensitive Linux/macOS filesystems, use `Backend` exactly.)*

#### 4. Install Dependencies
```bash
npm install
```

#### 5. Understand and Configure Environment Variables
There is currently **no `.env.example`** file in the repository (even though `.gitignore` whitelists `!.env.example`). Create a `Backend/.env` file manually with the following variable names (replace placeholders with your local values):

| Variable | Required? | Purpose | Used In |
| :--- | :--- | :--- | :--- |
| `PORT` | Optional | HTTP port the server listens on (defaults to `5000`) | `server.js` |
| `DB_HOST` | **Yes** | MySQL server hostname (e.g., `localhost`) | `src/config/database.js` |
| `DB_PORT` | **Yes** | MySQL port, parsed via `Number()` (typically `3306`) | `src/config/database.js` |
| `DB_USER` | **Yes** | MySQL username | `src/config/database.js` |
| `DB_PASSWORD` | **Yes** | MySQL password | `src/config/database.js` |
| `DB_NAME` | **Yes** | Target MySQL database name (must already exist) | `src/config/database.js` |
| `NODE_ENV` | **Yes** | Controls `synchronize` (`NODE_ENV !== 'production'`), stack traces, and dev reset token exposure | `database.js`, `error.middleware.js`, `PasswordResetService.js` |
| `JWT_SECRET` | **Yes** | Secret key used to sign and verify JWT tokens (server exits at startup if missing) | `server.js`, `AuthService.js`, `auth.middleware.js` |
| `ADMIN_PASSWORD` | For Admin script | Initial password assigned to `admin@kaamsetu.com` | `src/scripts/createAdmin.js` |

> **Never commit `.env`.** The root `.gitignore` ignores `.env` and `.env.*` while allowing `.env.example`.

#### 6. Create the MySQL Database
TypeORM can create **tables**, but it cannot create the **database itself**. Connect to MySQL and create an empty database matching `DB_NAME`:
```sql
CREATE DATABASE kaamsetu;
```

#### 7. How Database Tables Are Created
In `src/config/database.js`:
- Entities are loaded automatically from `src/entities/*.js`.
- `synchronize: process.env.NODE_ENV !== 'production'`
- When `NODE_ENV` is `development` (or anything other than `production`), running `AppDataSource.initialize()` automatically creates or alters all 8 tables (`users`, `labour_categories`, `labours`, `bookings`, `booking_requirements`, `booking_labours`, `attendances`, `payments`) to match the entity schemas.
- When `NODE_ENV` is `production`, `synchronize` is disabled for safety. **However, no TypeORM migration files exist yet**, so deploying to production with an empty database currently requires either running migrations (to be added) or initializing schema manually.

#### 8. Run the Backend Server
- **Development (auto-reload with nodemon):**
  ```bash
  npm run dev
  ```
- **Production (plain Node):**
  ```bash
  npm start
  ```

On success, `server.js` logs:
- `TypeORM Database Connected Successfully!`
- `KaamSetu Server running at: http://localhost:<PORT>`
- `Swagger running at: http://localhost:5000/api-docs` *(Note: port `5000` is hardcoded in that log line and in `src/config/swagger.js`, even if `PORT` is customized.)*

If the database connection fails, `server.js` logs the error and terminates the process with `process.exit(1)`.

#### 9. Verify the Server Is Running
Send a `GET` request to:
- `GET http://localhost:5000/` → Returns an HTML welcome banner (`Welcome to KaamSetu API`, version `1.0.0`).
- `GET http://localhost:5000/api/health` → Returns JSON:
  ```json
  {
    "success": true,
    "message": "Welcome to KaamSetu API",
    "status": "Server is running"
  }
  ```
*(Note: The health check only confirms the Express server is up; it does not ping MySQL.)*

#### 10. Access Swagger Documentation
Open `http://localhost:5000/api-docs` in a browser. Click **Authorize** and paste your JWT token (without needing to type `Bearer ` manually, since Swagger defines HTTP `bearer` scheme) to test secured routes.
> **Warning:** Due to route-prefix duplication in `app.js` and three route files, several Booking, Labour Assignment, and Attendance paths differ between Swagger documentation and the live Express routes. See [Section 15](#15-api-architecture-overview) and [Section 17](#17-business-rules-edge-cases-and-known-code-issues).

#### 11. Create the Initial Admin Account (Empty Database Scenario)
There is **no public Admin signup endpoint**, and Admin accounts cannot be created through any HTTP API. Instead, the project provides a dedicated CLI script:

```bash
node src/scripts/createAdmin.js
```

What the script does internally:
1. Initializes `AppDataSource` (which also creates tables in non-production mode).
2. Queries `users` for any existing record with `role: 'ADMIN'`.
3. If an Admin already exists, it prints `An Admin account already exists.` and exits safely (idempotent — it will not overwrite or create duplicates).
4. Otherwise, it reads `process.env.ADMIN_PASSWORD` (throws an error if missing).
5. Hardcodes `name = 'System Admin'` and `email = 'admin@kaamsetu.com'`.
6. Hashes the password with `bcryptjs` (12 salt rounds) and saves the row with `role: 'ADMIN'` and `isActive: true`.
7. Logs confirmation and the created email (does **not** log the password).
8. Destroys the database connection cleanly in a `finally` block.

*Note: There is no `npm run seed:admin` script in `package.json`; developers must invoke `node src/scripts/createAdmin.js` directly from `Backend/`.*

---

## 4. Authentication and Authorization Workflow

### Authentication vs. Authorization
- **Authentication ("Who are you?"):** Verified by `src/middlewares/auth.middleware.js` (`authenticate`). Confirms that the caller holds a valid, unexpired JWT issued by KaamSetu and that their user row still exists and is active in MySQL.
- **Authorization ("What are you allowed to do?"):** Verified by `src/middlewares/role.middleware.js` (`authorize(...allowedRoles)`) **plus** ownership/scoping checks inside Services (e.g., an Executive can only manage labourers they onboarded and bookings assigned to them; a Customer can only view/edit their own bookings).

### Who Can Register, Log In, and Who Cannot?

| Role | Public Registration? | How Account Is Created | Can Log In? |
| :--- | :--- | :--- | :--- |
| **Admin** | No | `node src/scripts/createAdmin.js` (one-time CLI) | Yes |
| **Executive** | No | Created by an authenticated `ADMIN` via `POST /api/admin/executives` | Yes (while `isActive = true`) |
| **Customer** | **Yes** (`POST /api/auth/signup`) | Public self-registration (role forced to `CUSTOMER`) | Yes (while `isActive = true`) |
| **Labour** | No | Onboarded by `ADMIN` or `EXECUTIVE` into `labours` table | **No** (no credentials, no `users` row) |

### Password Storage and Hashing
- Passwords are **never** stored in plaintext.
- Every password creation or update (`createAdmin.js`, `AuthService.signup`, `AdminService.createExecutive`, `PasswordResetService.resetPassword`) hashes the password using `bcryptjs` with a cost factor (salt rounds) of **12**.
- `bcryptjs` embeds a unique random salt inside each resulting hash string, so identical passwords produce different hashes.
- Login verifies credentials via `bcrypt.compare(plainPassword, user.password)`.
- Safe response projection ensures `password` hashes are never returned in API responses.

### Signup & Login Flows

**Customer Registration (`POST /api/auth/signup`)**
1. Rate limiter allows **5 requests per minute per IP**.
2. `validateSignup` enforces: name (2–100 chars), valid normalized email, password (8–128 chars with at least 1 uppercase, 1 lowercase, and 1 digit), optional valid mobile phone.
3. `AuthService.signup` checks whether `email` already exists.
4. Password is hashed with bcrypt (12 rounds).
5. User is saved with hardcoded `role: 'CUSTOMER'` (clients cannot self-assign `ADMIN` or `EXECUTIVE`).
6. Returns `201` with `{ id, name, email, phone, role }`.

**Login (`POST /api/auth/login`)**
1. Rate limiter allows **5 requests per minute per IP**.
2. `validateLogin` verifies email format and non-empty password.
3. `AuthService.login` fetches the user by email.
4. If user is missing → throws `AppError('Invalid email or password', 401)`.
5. Compares password with `bcrypt.compare` **before** checking account status. If mismatch → throws `AppError('Invalid email or password', 401)` (prevents revealing whether an email belongs to an inactive account).
6. If `!user.isActive` → throws `AppError('Your account is inactive', 403)`.
7. Generates a JWT signed with `process.env.JWT_SECRET`.

> **Error Status Note:** `AuthService.signup` and `AuthService.login` throw `AppError` with explicit HTTP status codes (`409` duplicate email, `401` invalid credentials, `403` inactive account). `AdminService.createExecutive` still throws a plain `Error` for duplicate email (flagged in Section 17).

### JWT Payload and Token Lifecycle
When login succeeds, `jwt.sign` creates a token containing:
```json
{
  "id": 12,
  "role": "CUSTOMER",
  "iat": 1734620000,
  "exp": 1734706400
}
```
- **Payload contents:** `id` (user's primary key) and `role` (`ADMIN`, `EXECUTIVE`, or `CUSTOMER`).
- **Expiration:** `expiresIn: '1d'` (24 hours).
- **No refresh tokens, logout endpoint, or token blacklist exist.** Once issued, a token stays valid until it expires **or** the user's `isActive` flag is set to `false` in the database (because `authenticate` re-queries MySQL on every request!).

### How `authenticate` Middleware Validates Requests
For every protected endpoint:
1. Reads `req.headers.authorization` and verifies it starts with `'Bearer '`. Missing/malformed header → `401 Authentication token is required`.
2. Extracts the token string and runs `jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })`.
   - `TokenExpiredError` → `401 Token has expired`
   - `JsonWebTokenError` → `401 Invalid authentication token`
3. Queries `users` by `decoded.id` (does **not** blindly trust `role` from the token).
4. If user does not exist → `401 User not found`.
5. If `!user.isActive` → `403 Your account is inactive`. *(Deactivating an account revokes API access immediately!)*
6. Attaches safe user context to `req.user`: `{ id, name, email, role }`.
7. Passes control to the next middleware (`authorize`).

### How `authorize` Middleware Enforces RBAC
- Checks `req.user` exists (otherwise `401 Authentication required`).
- Checks `allowedRoles.includes(req.user.role)`.
- If the user's role is not in the allowed list → `403 You do not have permission to access this resource`.

### Password Reset Workflow
Implemented in `password-reset.routes.js`, `PasswordResetController.js`, and `PasswordResetService.js`:
1. **Forgot Password (`POST /api/auth/forgot-password`):**
   - Rate limited to **3 requests per minute per IP**.
   - Looks up user by email. If not found, returns a generic `200` message to prevent email enumeration.
   - If account is inactive, throws `403`.
   - Generates a random 32-byte (64 hex character) reset token using `crypto.randomBytes(32)`.
   - Hashes the reset token with `bcryptjs` (12 rounds) before saving it to `users.resetPasswordToken`, and sets `users.resetPasswordExpires` to **15 minutes from now**.
   - **No email service is integrated yet.** When `NODE_ENV === 'development'`, the plaintext token is printed to the server console **and** returned in the JSON response (`resetToken`). In production, the token is not delivered anywhere.
2. **Reset Password (`POST /api/auth/reset-password`):**
   - Validates non-empty token and strong password rules (same as signup).
   - Fetches users, filters those with a non-null `resetPasswordToken`, and loops through them running `bcrypt.compare` *(performance caveat: O(N) bcrypt comparisons; also see Section 17 regarding the empty `where` object)*.
   - Verifies token is not expired and user is active.
   - Hashes the new password (12 rounds), clears `resetPasswordToken` and `resetPasswordExpires` to `null` (single-use token), and saves.

---

## 5. Admin Management Workflow

### Admin Creation
- **Who creates the first Admin?** The developer/operator with database and server environment access runs `node src/scripts/createAdmin.js`.
- **Can an Admin register publicly?** **No.** Public signup always sets `role: 'CUSTOMER'`.
- **Can an Admin create additional Admins?** **No.** There is no API endpoint to create another Admin, and `createAdmin.js` refuses to run if any `ADMIN` already exists.
- **How does Admin log in?** Via `POST /api/auth/login` with email `admin@kaamsetu.com` and the configured `ADMIN_PASSWORD`.

### Summary of Admin Responsibilities (Implemented)
1. **Executive Management:** Create, list, view details of, and activate/deactivate Executive accounts.
2. **Labour Category Management:** Full CRUD (create, list, view, update, delete) for master skill categories.
3. **Labour Management:** Onboard new labourers (must explicitly pass `executiveId` indicating which Executive owns the worker), view/filter **all** labourers across all Executives, update any labourer's details, status (`isActive`), or availability (`isAvailable`).
4. **Booking Management:** Create bookings on behalf of any Customer (must pass `customerId`), view/filter **all** bookings (including filtering by `customerId` or `executiveId`), update any booking (with `PENDING` rule for requirement edits), update booking statuses, and **assign an Executive to a booking** (Admin-only action).
5. **Labour Assignment Management:** Assign/view/update/remove labourers on **any** non-completed/non-cancelled booking.
6. **Attendance Management:** Mark, view, list (all records across platform), and update attendance on any booking labour assignment.

### Executive Management Flow
All endpoints under `/api/admin/executives` require `authenticate` + `authorize('ADMIN')`:
1. **Create Executive (`POST /api/admin/executives`):**
   - Admin provides `name`, `email`, `password`, and optional `phone`.
   - Service checks for duplicate email, hashes password with bcrypt (12 rounds), forces `role: 'EXECUTIVE'` and `isActive: true`, and saves to `users`.
   - **Credential Assignment & Delivery:** Admin chooses the initial password directly in the request body. The platform **does not** generate random passwords or send emails/SMS; the Admin must share credentials out-of-band (or the Executive would use password reset once email delivery exists).
   - **Note:** This route currently lacks input validation middleware (`validateSignup` is not attached).
2. **List All Executives (`GET /api/admin/executives`):** Returns all users with `role: 'EXECUTIVE'`, ordered newest first (`createdAt DESC`), excluding passwords and reset tokens.
3. **View Single Executive (`GET /api/admin/executives/:id`):** Validates integer `id`, returns safe profile details or `404`.
4. **Activate / Deactivate Executive (`PATCH /api/admin/executives/:id/status`):**
   - Accepts `{ isActive: true | false }`.
   - **What happens when an Executive is deactivated?**
     - Because `authenticate` checks `user.isActive` in MySQL on **every request**, any existing JWT held by that Executive immediately stops working with `403 Your account is inactive`.
     - The Executive cannot log in again and cannot request a password reset.
     - **Important side effect:** Their historical records are preserved (`onDelete: 'RESTRICT'` on `labours.executiveId` and `bookings.executiveId`), so existing labourers and bookings linked to them remain intact. **However**, the system does **not** automatically reassign their pending bookings or labourers to another Executive, nor does Admin have a check blocking assignment of an inactive Executive to new bookings/labourers.

### Labour Category Management Flow
All endpoints under `/api/admin/labour-categories` require `authenticate` + `authorize('ADMIN')`:
- **Why categories exist:** Categories standardize construction trades (e.g., Mason, Plumber, Electrician, Helper). They link workers (`labours.categoryId`) to customer requests (`booking_requirements.categoryId`) so the system can verify during assignment that a worker's skill matches what the customer booked.
- **Create:** Enforces unique name (trimmed), `isActive` defaults to `true`.
- **Read (List / By ID):** Currently restricted to `ADMIN` only *(critical gap: Customers and Executives cannot fetch categories through an API!)*.
- **Update:** Allows updating `name` and/or `description`. Re-checks name uniqueness if changed.
- **Delete:** Hard-deletes the category, **but blocks deletion with `409`** if any labourer references that category (and the DB foreign key uses `onDelete: 'RESTRICT'` as well). Note: `LabourCategoryService.deleteCategory` does not explicitly check `booking_requirements`, though MySQL's `RESTRICT` constraint prevents deleting a category referenced by a booking requirement.

---

## 6. Executive Management and Complete Executive Workflow

### Executive Lifecycle

```text
Admin Creates Executive (POST /api/admin/executives)
   │
   ▼
Record Saved in `users` (role: EXECUTIVE, isActive: true)
   │
   ▼
Admin Shares Email & Password Out-of-Band (No Email/SMS Service)
   │
   ▼
Executive Logs In (POST /api/auth/login) → Receives 24h JWT
   │
   ▼
Executive Calls Protected Endpoints with `Authorization: Bearer <token>`
   │   ├── Onboards Labourers (executiveId auto-set to own ID)
   │   ├── Views & Updates Only Own Labourers (status & availability)
   │   ├── Views Bookings Assigned to Them (by Admin)
   │   ├── Updates Assigned Bookings (while PENDING or CONFIRMED)
   │   ├── Updates Booking Status (PENDING → CONFIRMED → IN_PROGRESS → COMPLETED)
   │   ├── Assigns/Updates/Removes Labourers on Assigned Bookings
   │   └── Marks, Views, Lists & Updates Attendance for Assigned Bookings
   │
   ▼ (If Deactivated by Admin)
isActive = false → Immediate 403 on next API call & login blocked
```

### What Can and Cannot an Executive Access?

| Area | Executive Access | Ownership / Scope Rule |
| :--- | :--- | :--- |
| Own Profile (`/api/auth/profile`) | Yes | Own `req.user` only |
| Other Executives (`/api/admin/executives`) | **No** (`403`) | Admin only |
| Labour Categories (`/api/admin/labour-categories`) | **No** (`403`) | Admin only |
| Onboard Labour | **Yes** | `executiveId` automatically set from `req.user.id` |
| View / Edit / Status / Availability of Labour | **Yes** | **Strictly own labourers** (`where.executiveId = req.user.id`) |
| Create Booking | **No** (`403`) | Admin or Customer only |
| Assign Executive to Booking | **No** (`403`) | Admin only |
| View / List Bookings | **Yes** | **Strictly assigned bookings** (`where.executiveId = req.user.id`) |
| Update Booking Details | **Yes** | Assigned bookings only, when status is `PENDING` or `CONFIRMED` (requirements only when `PENDING`) |
| Update Booking Status | **Yes** | Assigned bookings only, following state transitions |
| Assign / Update / Remove Labour on Booking | **Yes** | Assigned bookings only; note: code checks booking's `executiveId`, **not** whether the labourer also belongs to that same Executive |
| Mark / View / List / Update Attendance | **Yes** | Assigned bookings only |
| View Customer Directory | **No** | No Customer management endpoints exist (Executive only sees `customerName` inside assigned booking responses) |
| Payments | **No** | Not implemented |

### Initiator vs. Responsible Actor for Executive Operations
- **Executive onboarding:** Initiated by **Admin** → Completed in `AdminService`.
- **Booking assignment to Executive:** Initiated by **Admin** → Completed in `BookingService.assignExecutive`.
- **Labour onboarding:** Initiated by **Executive** (or **Admin** specifying an Executive) → Completed in `LabourService.createLabour`.
- **Labour assignment to Booking:** Initiated by the assigned **Executive** (or **Admin**) → Completed in `LabourAssignmentService.assignLabour`.
- **Attendance recording:** Initiated by the assigned **Executive** (or **Admin**) → Completed in `AttendanceService.markAttendance`.

---

## 7. Labour Onboarding and Labour Management

### Four Distinct Concepts (Do Not Confuse These!)

| Process | Meaning | Primary Table Affected | Who Performs It |
| :--- | :--- | :--- | :--- |
| **1. Labour Onboarding** | Registering a new physical worker into the platform for the first time with skill category, phone, and default daily wage. | `labours` (INSERT) | `ADMIN` (must pass `executiveId`) or `EXECUTIVE` (auto-linked to self) |
| **2. Labour Management** | Maintaining an onboarded worker's master profile: updating name/phone/address/wage/category, toggling active employment (`isActive`), or toggling work readiness (`isAvailable`). | `labours` (UPDATE) | `ADMIN` (any) or owning `EXECUTIVE` |
| **3. Labour Assignment** | Linking an existing active, available labourer to a specific customer booking at a negotiated `agreedDailyWage`. | `booking_labours` (INSERT/UPDATE/DELETE) + `labours.isAvailable` | `ADMIN` or assigned `EXECUTIVE` |
| **4. Labour Attendance** | Recording whether an assigned labourer showed up (`PRESENT`, `ABSENT`, `HALF_DAY`), check-in/out times, and remarks for a specific calendar date. | `attendances` (INSERT/UPDATE) + auto-moves `booking_labours.status` from `ASSIGNED` to `STARTED` | `ADMIN` or assigned `EXECUTIVE` |

### Labour Onboarding Details
- **Can Labour register independently?** **No.** Labourers have no signup or login flow.
- **What if a Labourer does not have a smartphone?** No problem for platform access — they never touch the app. An Executive collects their basic details in person and registers them via `POST /api/admin/labours`. (A contact `phone` number is required, however, for Executive coordination and duplicate prevention.)
- **Information collected during onboarding:**
  - `name` (required, 2–100 chars)
  - `phone` (required, validated as mobile phone; whitespace stripped before storage and duplicate check)
  - `dailyWage` (required, decimal >= 0 — worker's standard daily rate)
  - `categoryId` (required, must reference an **existing and active** `LabourCategory`)
  - `address` (optional, max 500 chars)
  - `executiveId` (required if caller is `ADMIN` and must reference a user with `role = 'EXECUTIVE'`; automatically taken from `req.user.id` if caller is `EXECUTIVE`)
- **Initial state:** Both `isAvailable` and `isActive` default to `true`.

### Labour Management Details
- **Listing & Filtering:** Supports pagination (`page`, `limit` up to 100) and filters by `categoryId`, `isAvailable`, and `isActive`. Executives only see workers where `executiveId === req.user.id`; Admins see everyone.
- **Updating Profile (`PATCH /api/admin/labours/:id`):** Can edit `name`, `phone`, `address`, `dailyWage`, or `categoryId` (re-validates category is active). *Note: Does not allow reassigning `executiveId` to another Executive, and does not re-check phone uniqueness on update.*
- **Status vs. Availability:**
  - `isActive`: Controls whether the worker is still part of the KaamSetu workforce. Deactivated labourers cannot be assigned to bookings.
  - `isAvailable`: Controls whether the worker is currently free to accept a new booking. Automatically flipped to `false` when assigned to a booking, and flipped back to `true` when completed/cancelled/removed (if no other `ASSIGNED` records remain — see bug note in Section 17 about `STARTED`!). Can also be toggled manually via `PATCH .../availability`.
- **Tracking Past Assignments & Attendance:** There is currently **no dedicated endpoint** like `GET /api/labours/:id/assignments` or `GET /api/labours/:id/attendance` to view a single labourer's full history across bookings. History exists in `booking_labours` and `attendances` and can only be queried per booking or via `GET /api/attendance` (whose `labourId` query filter is parsed in the controller but ignored in the service).

---

## 8. Customer Management Workflow

### Complete Customer Lifecycle

```text
Customer Self-Registers (POST /api/auth/signup)
   │  └─► Role forced to CUSTOMER, password hashed, saved in `users`
   ▼
Customer Logs In (POST /api/auth/login) → Receives 24h JWT
   │
   ▼
Customer Chooses Labour Category IDs & Prepares Booking Requirements
   │  (Gap: No Customer-accessible API exists to list categories yet!)
   ▼
Customer Creates Booking (POST /api/bookings) [see Section 15 route note]
   │  └─► Provides bookingDate (today or future), siteAddress, optional description,
   │      and requirements[] ({ categoryId, requiredQuantity })
   │  └─► Stored atomically in `bookings` + `booking_requirements` with status PENDING
   ▼
Customer Monitors Booking (GET /api/bookings & GET /api/bookings/:id)
   │  └─► Can edit details/requirements ONLY while status is PENDING
   │  └─► Cannot change booking status or cancel directly
   ▼
After Executive Assigns Labourers:
   │  └─► Customer views assigned labourers (name, phone, agreedDailyWage, status)
   │  └─► Customer views attendance records for their booking
   ▼
Booking Marked COMPLETED by Executive/Admin
```

### Key Customer Details
- **Public Registration:** Yes, via `POST /api/auth/signup` with `name`, `email`, `password`, and optional `phone`.
- **How Customer Addresses Are Managed:** There is **no separate saved-addresses table or address CRUD API**. Instead, the customer submits `siteAddress` as free-text (up to 500 characters) on each booking request.
- **What Assigned Labour Info Can a Customer See?** When querying assigned labourers on their own booking (`LabourAssignmentService.getAssignedLabours` / `getAssignmentDetails`), the Customer receives: `id`, `labourId`, `labourName`, `labourPhone`, `agreedDailyWage`, `status`, `assignedAt`, and `updatedAt`.
- **Customer Management from Admin/Executive Side:** There is **no dedicated Customer Management module** (`/api/admin/customers` does not exist). Admin can pass a `customerId` when creating a booking on a customer's behalf or filtering bookings (`GET /api/bookings?customerId=...`), and both Admin and assigned Executive see `customerName` inside booking responses.

---

## 9. Complete Booking Lifecycle

### Booking Status State Machine

```text
                ┌──────────────┐
                │   PENDING    │◄─── Created by Customer or Admin
                └──────┬───────┘
          ┌────────────┴────────────┐
          ▼                         ▼
  ┌──────────────┐          ┌──────────────┐
  │  CONFIRMED   │          │  CANCELLED   │ (terminal)
  └──────┬───────┘          └──────────────┘
          ├─────────────────────────▲
          ▼                         │
  ┌──────────────┐                  │ (cannot cancel
  │ IN_PROGRESS  │──── X ───────────┘  once IN_PROGRESS)
  └──────┬───────┘
          ▼
  ┌──────────────┐
  │  COMPLETED   │ (terminal)
  └──────────────┘
```

Valid transitions strictly enforced in `BookingService.updateBookingStatus`:
- `PENDING` → `CONFIRMED` or `CANCELLED`
- `CONFIRMED` → `IN_PROGRESS` or `CANCELLED`
- `IN_PROGRESS` → `COMPLETED` *(cancellation explicitly blocked)*
- `COMPLETED` → *(none — terminal)*
- `CANCELLED` → *(none — terminal)*

### Stage-by-Stage Lifecycle (Implemented vs. Not Implemented)

| # | Stage | Actor | Status in Code | Database Effect |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Customer registration & login | Customer | **Implemented** | INSERT into `users` (`CUSTOMER`) |
| 2 | Customer selects labour category | Customer | **Partially missing** | Categories exist in `labour_categories`, but no Customer endpoint to list them |
| 3 | Customer enters booking requirements | Customer / Admin | **Implemented** | Validated in `validateBookingCreate` (no duplicate categories, positive qty) |
| 4 | Customer provides site address | Customer / Admin | **Implemented** | Stored as text in `bookings.siteAddress` (no saved-address book) |
| 5 | Booking creation | Customer / Admin | **Implemented** *(with code bugs)* | Transaction: INSERT into `bookings` (`status = PENDING`, `executiveId = NULL`) |
| 6 | Booking requirements storage | System | **Implemented** *(with code bugs)* | Same transaction: INSERT rows into `booking_requirements` |
| 7 | Admin assigns Executive to booking | Admin | **Implemented** | UPDATE `bookings.executiveId` (blocks `CANCELLED`/`COMPLETED`) |
| 8 | Executive reviews booking | Executive | **Implemented** | SELECT from `bookings` scoped by `executiveId` |
| 9 | Executive confirms booking | Executive / Admin | **Implemented** | UPDATE `bookings.status = CONFIRMED` |
| 10 | Executive identifies suitable labour | Executive | **Manual / Filtered** | Queries `GET /api/admin/labours?categoryId=...&isAvailable=true&isActive=true` |
| 11 | Labour assignment & agreed daily wage | Executive / Admin | **Implemented** *(with code bugs)* | Transaction: INSERT `booking_labours` (`ASSIGNED`, `agreedDailyWage`) + UPDATE `labours.isAvailable = false` |
| 12 | Labour starts working | Executive / Admin | **Implemented** | Either manual status update to `STARTED`, OR auto-triggered when `PRESENT`/`HALF_DAY` attendance is marked; booking status moved to `IN_PROGRESS` separately |
| 13 | Attendance marking | Executive / Admin | **Implemented** *(with code bugs)* | Transaction: upsert into `attendances` by `(bookingLabourId, attendanceDate)` |
| 14 | Attendance updates | Executive / Admin | **Implemented** | UPDATE `attendances` (re-marking same date or PATCH by attendance ID) |
| 15 | Labour assignment completion | Executive / Admin | **Implemented** | Transaction: UPDATE `booking_labours.status = COMPLETED` + restore `labours.isAvailable = true` if no other `ASSIGNED` rows |
| 16 | Booking completion | Executive / Admin | **Implemented** | UPDATE `bookings.status = COMPLETED` (no automatic check verifying assignments/attendance/payments) |
| 17 | Payment processing | Customer / Admin / Exec | **NOT Implemented** | `payments` entity exists only; no API, calculation, or gateway |
| 18 | Final closure & settlement | System | **NOT Implemented** | No settlement/receipt/invoice workflow |

### Why Bookings Use Two Tables (`bookings` + `booking_requirements`)
A single customer project frequently needs **multiple trades on the same day** (for example: 2 Masons + 1 Plumber + 4 Helpers).
- `bookings` stores the **header** (who, when, where, assigned Executive, overall status).
- `booking_requirements` stores **one row per required category** (`categoryId`, `requiredQuantity`, optional `description`).
- Using `onDelete: 'CASCADE'` on `bookingId` ensures requirements disappear cleanly if a booking row is removed, while `onDelete: 'RESTRICT'` on `categoryId` protects historical requirement integrity.
- Duplicate `categoryId` values inside the same booking are rejected by both validation and service logic.

### Edit Restrictions on Bookings
- **Customer:** Can only update their own bookings while `status === 'PENDING'`. Cannot update `status`.
- **Executive:** Can only update assigned bookings while `status` is `'PENDING'` or `'CONFIRMED'`.
- **Admin:** Can update any booking's header fields, regardless of role scoping.
- **Requirements editing:** Allowed **only** while `booking.status === 'PENDING'`. Replacing requirements deletes all old `booking_requirements` rows for the booking and inserts the new set inside a transaction.

---

## 10. Labour Assignment Workflow

### Difference Between a Booking and a Booking-Labour Assignment
- A **Booking** (`bookings`) is the *customer's demand* ("I need 3 masons at Site X on Dec 25").
- A **Booking-Labour Assignment** (`booking_labours`) is the *fulfillment link* ("Worker Ramesh is assigned to Booking #10 at ₹600/day, currently STARTED").

### Why a Separate Assignment Entity (`booking_labours`) Is Required
1. **Many-to-Many Relationship:** One booking can have **multiple labourers** assigned to it, and over time one labourer can be assigned to **multiple bookings** (on different dates or after finishing prior work).
2. **Per-Assignment Wage Snapshot (`agreedDailyWage`):** Each labourer has a default `labours.dailyWage`, which may change over time or be negotiated differently for a specific job. Storing `agreedDailyWage` on `booking_labours` locks in the exact negotiated wage for that booking without corrupting historical payroll calculations when the labourer's master wage changes later.
3. **Individual Worker Lifecycle:** On a 5-worker booking, 4 workers might start on time (`STARTED`) while 1 cancels (`CANCELLED`) and needs replacing. Tracking status per `BookingLabour` allows fine-grained management independent of the overall booking status.
4. **Anchor for Attendance & Payouts:** Both `attendances` (`bookingLabourId`) and `payments` (`bookingLabourId`, nullable for payouts) reference the specific assignment rather than just the booking or labourer alone.

### Assignment Statuses (`booking_labours.status`)
- **`ASSIGNED`** (default): Worker has been allocated to the booking.
- **`STARTED`**: Worker has begun work (set manually via status endpoint **or** automatically when `PRESENT`/`HALF_DAY` attendance is marked).
- **`COMPLETED`**: Worker has finished their commitment on the booking.
- **`CANCELLED`**: Assignment was called off without deleting the record.

### Validation Rules During Assignment (`LabourAssignmentService.assignLabour`)
When Admin or the assigned Executive assigns a labourer:
1. Booking must exist and must **not** be `CANCELLED` or `COMPLETED`. *(Note: assigning to `PENDING` bookings is currently permitted.)*
2. Caller must be `ADMIN` or the booking's assigned `EXECUTIVE`.
3. Labourer must exist, have `isActive = true`, and have `isAvailable = true`.
4. Labourer's `categoryId` must match at least one `booking_requirements` row on that booking.
5. Labourer must not already be assigned to the same booking (`409` duplicate check).
6. Assigned count must be less than `matchingRequirement.requiredQuantity` *(bug note: current code counts ALL assignments on the booking instead of filtering by category!)*.
7. Overlap check via raw SQL checks if the labourer is already assigned to another `CONFIRMED` or `IN_PROGRESS` booking on the same `bookingDate` *(bug note: SQL uses snake_case column names that do not match the camelCase entity columns!)*.
8. Inside a transaction: inserts `booking_labours` row (`status: 'ASSIGNED'`) and sets `labours.isAvailable = false`.

### Updating & Removing Assignments
- **Update Wage:** Only `agreedDailyWage` can be edited, and only if assignment status is not `CANCELLED` or `COMPLETED`.
- **Update Status:** Changes `booking_labours.status`. If changed to `CANCELLED` or `COMPLETED`, checks whether the labourer has any other `'ASSIGNED'` rows; if none, flips `labours.isAvailable = true`. *(Note: Does not check for `'STARTED'` rows or enforce valid status transitions, e.g., `COMPLETED` → `ASSIGNED` is not blocked.)*
- **Remove Assignment (DELETE):** Hard-deletes the `booking_labours` row (which also **cascades and deletes** any linked `attendances` rows!), then restores `labours.isAvailable = true` if no other `'ASSIGNED'` rows remain.

---

## 11. Attendance Management Workflow

### Who Marks Attendance & How Records Are Linked
- Only **`ADMIN`** and the booking's assigned **`EXECUTIVE`** can mark or update attendance.
- **Customers** can read attendance for their own bookings (both per-labourer and booking-wide), but cannot mark, update, or call the global attendance list endpoint.
- Attendance is **not** linked directly to `labours` or `bookings`. Instead, the route accepts `(bookingId, labourId)`, `AttendanceService.resolveBookingLabourId` verifies access and resolves the matching `BookingLabour` record, and `attendances` stores `bookingLabourId`. This guarantees attendance can only exist for a valid booking assignment.

### Attendance Statuses & Time Rules
- `PRESENT` (default)
- `ABSENT`
- `HALF_DAY`
- `attendanceDate`: Must be a valid ISO 8601 date and **cannot be in the future**.
- `checkIn` / `checkOut`: Optional `HH:MM` (24-hour) strings.
  - Both must be empty if `status === 'ABSENT'`.
  - If both are provided, `checkIn` must be strictly earlier than `checkOut`.
- `remarks`: Optional text (max 1000 chars).

### Upsert Functionality (Duplicate Date Handling)
What happens if attendance is submitted **more than once** for the same `(bookingId, labourId)` and `attendanceDate`?
- `AttendanceService.markAttendance` runs inside a transaction and checks if an `Attendance` row already exists for `(bookingLabourId, attendanceDate)`.
- **If it exists:** Instead of throwing a duplicate error, it **updates** the existing row (`status`, `checkIn`, `checkOut`, `remarks`) and returns `"Attendance updated successfully"`.
- **If it does not exist:** It **creates** a new row and returns `"Attendance marked successfully"`.
- **Why upsert exists:** Field executives on construction sites frequently submit attendance corrections (e.g., marking a worker `PRESENT` in the morning, then updating with `checkOut` or changing to `HALF_DAY` in the evening) without having to fetch the internal `attendance.id` first.
- *Database note:* There is no composite `UNIQUE(bookingLabourId, attendanceDate)` constraint in `Attendance.js`; duplicate prevention relies solely on this application-level lookup.

### Automatic Side Effect on Assignment Status
When marking **or** updating attendance:
- If `status` is `'PRESENT'` or `'HALF_DAY'` **and** `bookingLabour.status === 'ASSIGNED'`, the system automatically transitions `bookingLabour.status` to `'STARTED'` inside the same transaction.
- This ensures the worker's lifecycle stays accurate without requiring an extra API call.
- Attendance cannot be marked on assignments whose status is `'CANCELLED'` or `'COMPLETED'`.

### Retrieving Attendance (Pagination & Filtering)
1. **Per Labour Assignment (`.../bookings/:bookingId/labours/:labourId/attendance`):** Ordered by `attendanceDate DESC`. Accessible by Admin, assigned Executive, and owning Customer.
2. **Per Booking (`.../bookings/:bookingId/attendance`):** Aggregates attendance across all labour assignments belonging to that booking. Accessible by Admin, assigned Executive, and owning Customer.
3. **Global List (`.../attendance`):** Accessible by Admin and Executive only (`CUSTOMER` gets `403`). Supports query parameters `page` (default `1`), `limit` (default `10`), `status`, `attendanceDate`, `bookingId`, and `labourId` *(note: `labourId` is currently ignored in `AttendanceService.getAllAttendance`, and pagination validation middleware is not attached to this route)*. Executives are automatically restricted to bookings where `booking.executiveId === user.id`.

---

## 12. Payment Management Workflow

### What Actually Exists in the Codebase
**Important:** Only the **database entity schema** (`src/entities/Payment.js`, table `payments`) exists today.

| Component | Exists? |
| :--- | :--- |
| `Payment` TypeORM entity (`payments` table) | **Yes** |
| Payment routes (`payment.routes.js`) | **No** |
| Payment controller (`PaymentController.js`) | **No** |
| Payment service (`PaymentService.js`) | **No** |
| Payment validation middleware | **No** |
| Payment gateway integration (Razorpay/Stripe/UPI) | **No** |
| Wage calculation from attendance × `agreedDailyWage` | **No** |
| Swagger docs for Payments | **No** |

### What the `payments` Entity Schema Reveals About the Planned Design
Even though no business logic is wired up yet, `src/entities/Payment.js` clearly defines the intended data model:
- `type`: `'CUSTOMER_PAYMENT'` (money collected from Customer) or `'LABOUR_PAYOUT'` (money paid out to a Labourer).
- `amount`: `decimal(10, 2)` — monetary value.
- `method`: `'CASH'` or `'ONLINE'` (manual recording or future online payment reference).
- `status`: `'PENDING'` (default), `'COMPLETED'`, or `'FAILED'`.
- `transactionReference`: optional `varchar(150)` (e.g., UPI/bank/gateway reference ID).
- `paidAt`: optional `timestamp`.
- `remarks`: optional `text`.
- `bookingId` (`bookings`, NOT NULL, `onDelete: 'RESTRICT'`): every payment or payout ties back to a booking.
- `bookingLabourId` (`booking_labours`, **nullable**, `onDelete: 'RESTRICT'`): `NULL` for booking-level customer payments, populated for individual labourer payouts.

### Currently Unanswered Operational Questions (Not Implemented in Code)
Because no payment logic exists, the codebase does **not** yet define:
- Whether Customers pay Admin directly or pay the field Executive in cash.
- Whether Labourers receive payouts directly from the Executive or via Admin bank transfer.
- How partial payments, platform commissions/margins, half-day wage calculation (`0.5 × agreedDailyWage`), refunds, or failed payment retries are handled.

---

## 13. Database Architecture and Relationships

### Entity-Relationship Diagram (Textual)

```text
  ┌──────────────────────────┐
  │          users           │
  │  id (PK)                 │
  │  role: ADMIN | EXECUTIVE │
  │        | CUSTOMER        │
  │  email (UNIQUE)          │
  │  isActive                │
  └────┬──────┬──────────┬───┘
       │      │          │
       │      │          │ 1:N (executiveId, NOT NULL, RESTRICT)
       │      │          │ "onboardedBy"
       │      │          ▼
       │      │   ┌──────────────────────────┐
       │      │   │         labours          │
       │      │   │  id (PK)                 │
       │      │   │  name, phone, address    │
       │      │   │  dailyWage               │
       │      │   │  isAvailable, isActive   │
       │      │   │  categoryId (FK)         │◄──┐
       │      │   │  executiveId (FK)        │   │
       │      │   └────────────┬─────────────┘   │
       │      │                │                 │
       │      │                │                 │ 1:N (categoryId, NOT NULL, RESTRICT)
       │      │                │                 │
       │      │  1:N           │          ┌──────┴───────────────────┐
       │      │ (executiveId,  │          │    labour_categories     │
       │      │  NULLABLE,     │          │  id (PK)                 │
       │      │  RESTRICT)     │          │  name (UNIQUE)           │
       │      │                │          │  description, isActive   │
       │      ▼                │          └──────┬───────────────────┘
       │   ┌──────────────────────────┐          │
       │   │         bookings         │          │ 1:N (categoryId,
       └──►│  id (PK)                 │          │  NOT NULL, RESTRICT)
  1:N      │  bookingDate, siteAddress│          │
(customerId│  status                  │          ▼
 NOT NULL, │  customerId (FK)         │   ┌──────────────────────────┐
 RESTRICT) │  executiveId (FK, null)  │◄──┤   booking_requirements   │
           └───┬──────┬────────┬──────┘   │  id (PK)                 │
               │      │        │  1:N     │  requiredQuantity        │
               │      │        │(CASCADE) │  bookingId (FK)          │
               │      │        │          │  categoryId (FK)         │
               │      │        │          └──────────────────────────┘
               │      │        │
               │      │        │ 1:N (bookingId, NOT NULL, CASCADE)
               │      │        ▼
               │      │  ┌──────────────────────────┐
               │      │  │     booking_labours      │◄─── 1:N from labours
               │      │  │  id (PK)                 │     (labourId, NOT NULL, RESTRICT)
               │      │  │  agreedDailyWage         │
               │      │  │  status                  │
               │      │  │  bookingId (FK)          │
               │      │  │  labourId (FK)           │
               │      │  └──────┬─────────────┬─────┘
               │      │         │             │
               │      │         │ 1:N         │ 1:N (bookingLabourId,
               │      │         │ (CASCADE)   │  NULLABLE, RESTRICT)
               │      │         ▼             │
               │      │  ┌──────────────┐     │
               │      │  │ attendances  │     │
               │      │  │ id (PK)      │     │
               │      │  │attendanceDate│     │
               │      │  │ status       │     │
               │      │  │ checkIn/Out  │     │
               │      │  │bookingLabour │     │
               │      │  │   Id (FK)    │     │
               │      │  └──────────────┘     │
               │      │                       ▼
               │      └──────────────►┌──────────────────────────┐
               │   1:N (bookingId,    │         payments         │
               │   NOT NULL, RESTRICT)│  (Schema only; no API)   │
               │                      │  id (PK)                 │
               │                      │  type, amount, method    │
               │                      │  status, paidAt          │
               │                      │  transactionReference    │
               │                      │  bookingId (FK)          │
               │                      │  bookingLabourId (FK,nul)│
               │                      └──────────────────────────┘
```

### Detailed Table Reference

| Table (Entity) | Purpose | Important Columns | Used By Modules |
| :--- | :--- | :--- | :--- |
| `users` (`User`) | Stores all login-capable accounts (`ADMIN`, `EXECUTIVE`, `CUSTOMER`). | `id`, `name`, `email` (unique), `password`, `phone`, `role`, `isActive`, `resetPasswordToken`, `resetPasswordExpires`, `createdAt`, `updatedAt` | Auth, Password Reset, Admin, Labour, Booking |
| `labour_categories` (`LabourCategory`) | Master catalog of construction skills/trades. | `id`, `name` (unique), `description`, `isActive`, `createdAt`, `updatedAt` | Labour Category, Labour, Booking |
| `labours` (`Labour`) | Profiles of physical workers who do not log in. | `id`, `name`, `phone` *(no DB unique constraint)*, `address`, `dailyWage`, `isAvailable`, `isActive`, `categoryId` (FK), `executiveId` (FK), `createdAt`, `updatedAt` | Labour, Labour Assignment, Attendance |
| `bookings` (`Booking`) | Core customer work request header. | `id`, `bookingDate`, `siteAddress`, `description`, `status`, `customerId` (FK), `executiveId` (FK nullable), `createdAt`, `updatedAt` | Booking, Labour Assignment, Attendance |
| `booking_requirements` (`BookingRequirement`) | Line items describing how many workers per category a booking needs. | `id`, `requiredQuantity`, `description`, `bookingId` (FK, CASCADE), `categoryId` (FK, RESTRICT), `createdAt`, `updatedAt` | Booking, Labour Assignment |
| `booking_labours` (`BookingLabour`) | Many-to-many join assigning a specific worker to a booking with a locked-in wage. | `id`, `agreedDailyWage`, `status`, `assignedAt`, `updatedAt`, `bookingId` (FK, CASCADE), `labourId` (FK, RESTRICT) | Labour Assignment, Attendance |
| `attendances` (`Attendance`) | Daily work logs tied to a specific booking-labour assignment. | `id`, `attendanceDate`, `status`, `checkIn`, `checkOut`, `remarks`, `bookingLabourId` (FK, CASCADE), `createdAt`, `updatedAt` | Attendance |
| `payments` (`Payment`) | Financial ledger for customer payments and labour payouts *(no API yet)*. | `id`, `type`, `amount`, `method`, `status`, `transactionReference`, `paidAt`, `remarks`, `bookingId` (FK, RESTRICT), `bookingLabourId` (FK nullable, RESTRICT) | None yet |

### Simple Concrete Relationship Example
- **User #1 (`ADMIN`)** creates **User #2 (`EXECUTIVE`, Ravi)** and **LabourCategory #1 (`Mason`)**.
- **User #2 (Ravi)** onboards **Labour #10 (`Ramesh`)** with `categoryId = 1`, `executiveId = 2`.
- **User #3 (`CUSTOMER`, Anita)** creates **Booking #50** (`customerId = 3`, `executiveId = null`, `status = PENDING`) with **BookingRequirement #100** (`bookingId = 50`, `categoryId = 1`, `requiredQuantity = 2`).
- **User #1 (Admin)** assigns **User #2 (Ravi)** to **Booking #50** (`executiveId = 2`).
- **User #2 (Ravi)** assigns **Labour #10 (Ramesh)** to **Booking #50** via **BookingLabour #200** (`bookingId = 50`, `labourId = 10`, `agreedDailyWage = 600.00`).
- **User #2 (Ravi)** marks **Attendance #500** (`bookingLabourId = 200`, `attendanceDate = 2026-12-25`, `status = PRESENT`), which automatically moves **BookingLabour #200** to `STARTED`.

---

## 14. Complete Role and Permission Matrix

Verified directly against `authorize(...)` route guards and service-level checks:

| Operation | Admin | Executive | Customer | Labour |
| :--- | :--- | :--- | :--- | :--- |
| Public Registration (`signup`) | No (script only) | No (Admin creates) | **Yes** | No |
| Login / Forgot / Reset Password | **Yes** | **Yes** | **Yes** | No |
| View Own Profile | **Yes** | **Yes** | **Yes** | No |
| Create Executive | **Yes** | No | No | No |
| List / View Executives | **Yes** | No | No | No |
| Activate / Deactivate Executive | **Yes** | No | No | No |
| Create / Update / Delete Labour Category | **Yes** | No | No | No |
| List / View Labour Categories | **Yes** | No *(gap)* | No *(gap)* | No |
| Onboard Labour | **Yes** (must specify `executiveId`) | **Yes** (auto-assigned to self) | No | No |
| List / View Labourers | **Yes** (all) | **Yes** (own only) | No | No |
| Update Labour Details / Status / Availability | **Yes** (any) | **Yes** (own only) | No | No |
| Create Booking | **Yes** (must specify `customerId`) | No | **Yes** (self) | No |
| List / View Bookings | **Yes** (all + filters) | **Yes** (assigned only) | **Yes** (own only) | No |
| Update Booking Details | **Yes** (any) | **Yes** (assigned; `PENDING`/`CONFIRMED`) | **Yes** (own; `PENDING` only) | No |
| Update Booking Requirements | **Yes** (`PENDING` only) | **Yes** (assigned; `PENDING` only) | **Yes** (own; `PENDING` only) | No |
| Update Booking Status | **Yes** | **Yes** (assigned only) | No | No |
| Assign Executive to Booking | **Yes** | No | No | No |
| Assign Labour to Booking | **Yes** | **Yes** (assigned booking only) | No | No |
| View Assigned Labourers on Booking | **Yes** | **Yes** (assigned booking only) | **Yes** (own booking only) | No |
| Update Assignment Wage / Status / Remove | **Yes** | **Yes** (assigned booking only) | No | No |
| Mark Attendance | **Yes** | **Yes** (assigned booking only) | No | No |
| View Attendance for Booking / Assignment | **Yes** | **Yes** (assigned booking only) | **Yes** (own booking only) | No |
| List All Attendance Records | **Yes** | **Yes** (assigned bookings only) | No | No |
| Update Attendance Record | **Yes** | **Yes** (assigned booking only) | No | No |
| Manage Customers (Directory / Profile Edit) | Not Implemented | Not Implemented | Not Implemented | No |
| Manage Payments / Payouts | Not Implemented | Not Implemented | Not Implemented | No |

---

## 15. API Architecture Overview

### Route Mounting Reality Check (Critical for New Developers!)

In `src/app.js`, some routers are mounted with a prefix that is **repeated inside the route file itself**. The table below documents both the **Swagger-documented path** and the **actual mounted Express path**:

| Module | Mount in `app.js` | Internal Router Path | Actual Live URL | Swagger Doc URL |
| :--- | :--- | :--- | :--- | :--- |
| **Health** | `/` | `/`, `/api/health` | `/`, `/api/health` | *(not in Swagger)* |
| **Auth** | `/api/auth` | `/signup`, `/login`, `/profile` | `/api/auth/signup`, `/api/auth/login`, `/api/auth/profile` | Matches |
| **Password Reset** | `/api/auth` | `/forgot-password`, `/reset-password` | `/api/auth/forgot-password`, `/api/auth/reset-password` | Matches |
| **Admin (Executives)** | `/api/admin` | `/executives`, `/executives/:id`, `/executives/:id/status` | `/api/admin/executives...` | Matches |
| **Labour Categories** | `/api/admin` | `/labour-categories`, `/labour-categories/:id` | `/api/admin/labour-categories...` | Matches |
| **Labour** | `/api/admin` | `/labours`, `/labours/:id`, `.../status`, `.../availability` | `/api/admin/labours...` | Matches |
| **Bookings** | `/api/bookings` | `/bookings`, `/bookings/:id`, `.../status`, `.../assign-executive` | **`/api/bookings/bookings...`** ⚠️ | `/api/bookings...` |
| **Labour Assignment** | `/api/bookings` | `/bookings/:bookingId/labours...` | **`/api/bookings/bookings/:bookingId/labours...`** ⚠️ | `/api/bookings/:bookingId/labours...` |
| **Attendance** | `/api/bookings` **and** `/api/attendance` | `/bookings/:bookingId/labours/:labourId/attendance`, `/bookings/:bookingId/attendance`, `/attendance`, `/attendance/:id` | **`/api/bookings/bookings/.../attendance`**, **`/api/attendance/bookings/.../attendance`**, **`/api/bookings/attendance...`**, **`/api/attendance/attendance...`** ⚠️ | `/api/bookings/.../attendance`, `/api/attendance...` |
| **Payments** | *(none)* | *(none)* | **Not implemented** | Not implemented |

### Module-by-Module Purpose

1. **Authentication (`/api/auth`):** Public Customer onboarding (`signup`), universal credential exchange (`login` returning a 1-day JWT), and authenticated identity check (`profile`). Protected by IP rate limiting (`5 req/min`).
2. **Password Reset (`/api/auth`):** Supports account recovery using single-use, bcrypt-hashed, 15-minute expiring tokens. `forgot-password` is rate limited (`3 req/min`).
3. **Admin (`/api/admin/executives`):** Manages field operator accounts — creation, directory listing, inspection, and instant activation/deactivation.
4. **Labour Categories (`/api/admin/labour-categories`):** Maintains the master taxonomy of worker skills referenced by both `labours` and `booking_requirements`.
5. **Labour (`/api/admin/labours`):** Handles worker onboarding, profile updates, soft activation/deactivation (`isActive`), and booking readiness (`isAvailable`) with Executive-level tenant isolation.
6. **Booking:** Captures customer work requests with transactional `booking_requirements` line items, enforces booking status transitions, and lets Admin route bookings to an Executive.
7. **Labour Assignment:** Manages the many-to-many allocation of workers to bookings, freezes `agreedDailyWage`, tracks individual assignment statuses, and keeps `labours.isAvailable` synchronized.
8. **Attendance:** Tracks daily presence (`PRESENT`, `ABSENT`, `HALF_DAY`), check-in/out times, and remarks using transactional upsert per `(bookingLabourId, attendanceDate)`, automatically moving `ASSIGNED` workers to `STARTED`.
9. **Payments:** Not yet implemented beyond the `Payment` database entity.

### Consistent API Response Conventions
- **Success:** `{ success: true, message: "...", data: ... }` (list endpoints also include `count` or `pagination: { page, limit, total, totalPages }`).
- **Error:** `{ success: false, message: "..." }` (plus `errors: [...]` on validation failures, and `stack` only when `NODE_ENV === 'development'`).

---

## 16. Complete Real-World Scenario

**Scenario:** A new customer, **Anita**, wants to hire **1 Plumber** for a house repair job.

*(Note: This traces the intended business workflow alongside what actually happens internally in the current backend, noting gaps where the code diverges.)*

1. **Prerequisites (One-Time Setup)**
   - Admin account already exists (created via `node src/scripts/createAdmin.js`).
   - Admin has logged in, created the **`Plumber`** category (`id: 3`, `isActive: true`), and created **Executive Ravi** (`id: 2`, `role: EXECUTIVE`).
   - Ravi logged in and onboarded **Plumber Mohan** (`id: 7`, `categoryId: 3`, `executiveId: 2`, `dailyWage: 600`, `isAvailable: true`, `isActive: true`).

2. **Customer Registration**
   - *Actor:* Anita (Customer).
   - *Module:* Auth (`POST /api/auth/signup`).
   - *Internal:* Rate limiter checks IP → `validateSignup` checks fields → password hashed with bcrypt (12 rounds) → `users` row inserted (`id: 5`, `role: CUSTOMER`, `isActive: true`).

3. **Customer Login**
   - *Actor:* Anita.
   - *Module:* Auth (`POST /api/auth/login`).
   - *Internal:* Password verified with `bcrypt.compare` → JWT issued containing `{ id: 5, role: 'CUSTOMER' }`, valid for 24 hours.

4. **Customer Selects Plumber Category**
   - *Gap in Current Backend:* There is no `GET` category endpoint accessible to `CUSTOMER`. In a working frontend today, category ID `3` (`Plumber`) cannot be fetched using a Customer JWT.

5. **Customer Submits Booking**
   - *Actor:* Anita.
   - *Module:* Booking (`POST /api/bookings` in Swagger; `/api/bookings/bookings` in current router mounting).
   - *Internal:* `authenticate` attaches `req.user` → `authorize('ADMIN', 'CUSTOMER')` passes → `validateBookingCreate` confirms `bookingDate` is today or future, `siteAddress` is provided, and `requirements` has unique positive `categoryId`s and `requiredQuantity`s → transaction inserts:
     - `bookings` row (`id: 12`, `customerId: 5`, `executiveId: null`, `status: PENDING`)
     - `booking_requirements` row (`bookingId: 12`, `categoryId: 3`, `requiredQuantity: 1`).

6. **Admin Assigns Executive Ravi to the Booking**
   - *Actor:* Admin.
   - *Module:* Booking (`PATCH .../bookings/12/assign-executive`).
   - *Internal:* Verifies booking #12 is not `CANCELLED`/`COMPLETED` and user #2 is an `EXECUTIVE` → updates `bookings.executiveId = 2`.

7. **Executive Ravi Reviews Booking & Confirms**
   - *Actor:* Ravi.
   - *Module:* Booking (`GET .../bookings/12`, `PATCH .../bookings/12/status` with `{ status: 'CONFIRMED' }`).
   - *Internal:* Scoped query confirms `executiveId === 2` → validates transition `PENDING → CONFIRMED` → updates `bookings.status = 'CONFIRMED'`.

8. **Executive Ravi Finds an Available Plumber**
   - *Actor:* Ravi.
   - *Module:* Labour (`GET /api/admin/labours?categoryId=3&isAvailable=true&isActive=true`).
   - *Internal:* Scoped by `executiveId === 2` → returns **Mohan** (`id: 7`).

9. **Executive Ravi Assigns Mohan to Booking #12**
   - *Actor:* Ravi.
   - *Module:* Labour Assignment (`POST .../bookings/12/labours` with `{ labourId: 7, agreedDailyWage: 650 }`).
   - *Internal:* Verifies booking is active, Ravi is assigned Executive, Mohan is active & available, category `3` matches booking requirement, quantity limit not exceeded, no overlapping booking → transaction inserts `booking_labours` row (`id: 21`, `bookingId: 12`, `labourId: 7`, `agreedDailyWage: 650.00`, `status: ASSIGNED`) and sets `labours.isAvailable = false`.

10. **Work Begins & Attendance Is Marked**
    - *Actor:* Ravi.
    - *Modules:* Booking (`PATCH .../bookings/12/status` → `IN_PROGRESS`) and Attendance (`POST .../bookings/12/labours/7/attendance` with `{ status: 'PRESENT', attendanceDate: '...', checkIn: '09:00', checkOut: '17:00' }`).
    - *Internal:* Resolves `bookingLabourId = 21` → upserts row in `attendances` → detects `status === 'PRESENT'` while `booking_labours.status === 'ASSIGNED'` and automatically updates `booking_labours.status = 'STARTED'`.

11. **Work Is Completed**
    - *Actor:* Ravi.
    - *Modules:* Labour Assignment (`PATCH .../bookings/12/labours/7/status` → `COMPLETED`) and Booking (`PATCH .../bookings/12/status` → `COMPLETED`).
    - *Internal:* Assignment updated to `COMPLETED`; checks for other `ASSIGNED` assignments for Mohan; finds none → restores `labours.isAvailable = true`. Booking transitions `IN_PROGRESS → COMPLETED`.

12. **Payment & Final Closure**
    - *Status:* **Not implemented in backend.** Settlement (₹650 for 1 day of `PRESENT` attendance, paid in cash or online) currently happens completely offline outside the API.

---

## 17. Business Rules, Edge Cases, and Known Code Issues

### Implemented Business Rules
- **Role isolation:** Public signup always creates `CUSTOMER`; only `ADMIN` can create `EXECUTIVE` accounts or assign Executives to bookings.
- **Account deactivation:** Checked live against MySQL in `authenticate` middleware — deactivated users lose access immediately.
- **Password strength:** Minimum 8 chars, max 128 chars, must include uppercase, lowercase, and a number (on signup and password reset).
- **Rate limiting:** 5 req/min per IP on `/signup` and `/login`; 3 req/min per IP on `/forgot-password`.
- **Single-use expiring reset tokens:** 15-minute expiry, bcrypt-hashed in DB, cleared after use; generic message prevents email enumeration.
- **Unique constraints:** `users.email` and `labour_categories.name` are unique in MySQL; category deletion is blocked if labourers reference it (`409` + DB `RESTRICT`).
- **Labour duplicate phone check (on creation):** Phone whitespace stripped; duplicate phone returns `409`.
- **Booking date validation:** Must be today or a future date on create/update; requirements must be non-empty with no duplicate `categoryId`s, and each category must exist and be active.
- **Booking edit & status rules:** Customers edit only `PENDING` own bookings; Executives edit only `PENDING`/`CONFIRMED` assigned bookings; requirements editable only in `PENDING`; strict state machine prevents cancelling `IN_PROGRESS` or reopening terminal states.
- **Attendance rules:** Date cannot be in the future; `checkIn`/`checkOut` forbidden for `ABSENT`; `checkIn < checkOut`; upsert prevents duplicate rows for same assignment & date; marking `PRESENT`/`HALF_DAY` promotes `ASSIGNED` → `STARTED`.
- **Referential safety:** `onDelete: 'RESTRICT'` prevents accidental deletion of users, categories, labourers, or bookings that have dependent records; `CASCADE` cleans up requirements, assignments, and attendances when parent rows are deleted.

### Known Bugs & Missing Runtime Checks Discovered in the Codebase
*(Documented directly from source inspection — none of these files were modified during documentation.)*

1. **Double-prefixed routes vs. Swagger:** `app.js` mounts `bookingRoutes` and `labourAssignmentRoutes` at `/api/bookings`, and `attendanceRoutes` at both `/api/bookings` and `/api/attendance`, while those route files repeat `/bookings` and `/attendance`. Live paths are `/api/bookings/bookings...`, etc.
2. **Missing export in `BookingService.js`:** `BookingService.js` does not end with `module.exports = BookingService;`, so importing it returns `{}`.
3. **Undeclared entity identifiers in `BookingService.js`:** `queryRunner.manager.create(Booking, ...)` and `delete(BookingRequirement, ...)` reference undeclared variables instead of string entity names (`'Booking'`, `'BookingRequirement'`).
4. **TypeORM entity/service mismatches:**
   - `Booking` entity names its relation `assignedExecutive` (not `executive`) and does not define an inverse `requirements` relation on `Booking`.
   - Services frequently query/create using raw FK column names (`categoryId`, `executiveId`, `bookingId`, `labourId`, `bookingLabourId`) that are only defined as `joinColumn` names on `relations` rather than explicit properties in `columns`.
   - `BookingService.getAllBookings` uses `{ gte, lte }` plain objects instead of TypeORM query operators (`MoreThanOrEqual`, `LessThanOrEqual`, `Between`).
   - `AttendanceService.getAttendanceByBooking` passes an array in `where: { bookingLabourId: bookingLabourIds }` instead of `In(...)`.
   - `AttendanceService.getAllAttendance` ignores the `labourId` query param and joins alias `'bookingLabour'` twice when an `EXECUTIVE` also passes `bookingId`.
   - `LabourAssignmentService.assignLabour` executes raw SQL using snake_case column names (`booking_id`, `labour_id`, `booking_date`) while entity columns use camelCase.
5. **`validateId` parameter mismatch:** `validateId` validates `param('id')`, but routes such as `/bookings/:bookingId/labours`, `/bookings/:bookingId/labours/:labourId`, and `/bookings/:bookingId/attendance` name their parameters `bookingId` and `labourId`, causing `validateId` to reject valid requests with `400`.
6. **Plain `Error` thrown in `AdminService`:** Duplicate email in `AdminService.createExecutive` throws a generic `Error` object without `statusCode`, resulting in HTTP `500` instead of `409`. *(Resolved in `AuthService`.)*
7. **Missing validation middleware on several routes:**
   - `POST /api/admin/executives` has no body validation middleware.
   - `GET /api/attendance` has no pagination/query validation middleware.
   - `validateLabourAssignmentUpdate` allows empty PATCH payloads.
8. **MySQL duplicate errors in `error.middleware.js`:** Uses `err.code` / `err.driverError.code === 'ER_DUP_ENTRY'` (with case-insensitive `'duplicate'` fallback) and returns `409 Duplicate entry: record already exists`.
9. **Labour availability & requirement count logic bugs:**
   - `LabourAssignmentService.assignLabour` counts **all** assignments on the booking instead of only assignments matching `labour.categoryId`.
   - `updateAssignmentStatus` and `removeAssignment` check only `status: 'ASSIGNED'` (not `'STARTED'`) before restoring `labour.isAvailable = true`.
10. **Missing active-Executive checks:** `LabourService.createLabour` and `BookingService.assignExecutive` verify `role: 'EXECUTIVE'`, but do **not** verify `isActive: true`.
11. **Missing phone uniqueness on DB & updates:** `labours.phone` has no unique constraint in `Labour.js`, and `LabourService.updateLabour` does not re-check duplicates.
12. **Password reset scan bug:** `PasswordResetService.resetPassword` passes an empty object `resetPasswordToken: {}` in TypeORM `where` and loops over all token-holding users with `bcrypt.compare`.
13. **Security & operational issues:**
    - `src/scripts/createAdmin.js` hardcodes `admin@kaamsetu.com`. *(Plaintext password logging has been removed.)*
    - `cors()` is completely open (`app.use(cors())`).
    - `BookingService.updateBooking` saves the booking outside the requirements transaction (partial update risk).
    - `BookingService.updateBookingStatus` does not prevent marking a booking `COMPLETED` while assignments are unfinished.
    - `AttendanceService.markAttendance` / `updateAttendance` do not check whether the parent booking itself is `CANCELLED` or `COMPLETED`.
    - `src/routes/password-reset.routes.js` has no rate limiter on `/reset-password`.
    - `PasswordResetController` does not wrap handlers with `catchAsync` (inconsistent with other controllers).
    - `src/services/testrun.js` is a stray broken 2-line file.
    - `swagger.js` and `server.js` hardcode `http://localhost:5000`.
    - `validateLabourCategoryUpdate` rejects updates cleanly only when truthy strings are sent.
    - Timezone edge cases exist when comparing `new Date('YYYY-MM-DD')` (UTC midnight) against `today.setHours(0, 0, 0, 0)` (local midnight).

---

## 18. Current Implementation vs. Future Improvements

### Currently Implemented (Exists in Codebase)
- Express 5 + TypeORM (`mysql2`) backend foundation with CommonJS modules.
- Environment configuration via `dotenv` and `AppDataSource` auto-sync in non-production.
- Root welcome route (`GET /`), health check (`GET /api/health`), 404 handler, and centralized error handler (`AppError`, `catchAsync`, `errorHandler`).
- Interactive OpenAPI 3.0 / Swagger UI documentation at `/api-docs`.
- One-time CLI Admin bootstrap script (`src/scripts/createAdmin.js`).
- Customer public signup, universal login with bcrypt (12 rounds) and 1-day JWT, authenticated profile fetch, and rate limiting on auth endpoints.
- Forgot-password / reset-password workflow (hashed 15-minute single-use tokens; console/JSON output in dev only).
- Admin management of Executive accounts (create, list, get by ID, activate/deactivate).
- Admin CRUD management of Labour Categories (with deletion protection if referenced).
- Labour onboarding, listing with pagination & filters, detail fetch, profile update, active status toggle, and availability toggle (with Executive ownership scoping).
- Booking creation (with transactional requirements), role-scoped listing & detail view, status-restricted updates, booking status state machine, and Admin Executive assignment.
- Labour assignment to bookings (with wage snapshot, category/quantity/overlap checks, availability synchronization, status updates, and removal).
- Attendance marking with transactional upsert, auto-promotion from `ASSIGNED` → `STARTED`, per-assignment/per-booking/global listing, and updates.
- `Payment` TypeORM entity schema (`payments` table definition only).

### Not Implemented / Recommended Improvements
- **Fix known runtime bugs listed in Section 17** (especially route double-prefixing, `BookingService` export/entity references, `validateId` param names, TypeORM relation/operator mismatches, and `AppError` status codes).
- **Customer & Executive read access to Labour Categories** (so Customers can browse categories before booking and Executives can filter by category).
- **Payment Module & Settlement Tracking:** Routes, controllers, services, daily-wage calculation from attendance (`PRESENT` = 1×, `HALF_DAY` = 0.5×), cash vs. online payment recording, optional payment gateway integration (e.g., Razorpay/UPI), and labourer payout tracking.
- **Email / SMS / Push Notification Integration:** Deliver Executive credentials on creation, send password reset links in production, and notify Customers/Executives on booking confirmation, assignment, and completion.
- **Customer Management & Saved Addresses:** Admin/Executive endpoints to list/view Customers, plus optional reusable address book table.
- **Executive Profile Management & Reassignment:** Endpoints to edit Executive details and reassign a deactivated Executive's active bookings and labourers.
- **Labour History Endpoints & Reassignment:** Dedicated APIs to view a labourer's past bookings/attendance and transfer labourers between Executives.
- **Customer Booking Cancellation Workflow:** Allow Customers to cancel their own `PENDING` (or optionally `CONFIRMED`) bookings safely.
- **TypeORM Migrations & `.env.example`:** Replace reliance on `synchronize` for production deployments, and add a documented `.env.example`.
- **Database Integrity Hardening:** Add composite unique index on `attendances(bookingLabourId, attendanceDate)`, unique index on `labours.phone`, and unique index on `booking_labours(bookingId, labourId)`.
- **Security Hardening:** Restrict `cors()` origins via env var, add rate limiting to `/reset-password`, add refresh tokens / logout / revocation strategy, and add request audit logging. *(JWT `HS256` algorithm restriction, `JWT_SECRET` startup check, password-before-`isActive` login check, 8-char min password, and removal of plaintext password logging in `createAdmin.js` are already applied.)*
- **Automated Testing:** Unit and integration test suite (no tests exist today).
- **Documentation Sync & Cleanup:** Update `AGENTS.md` and `project-docs/*` to match the TypeORM architecture, remove unused `src/services/testrun.js`, and clarify or remove empty `src/models` and `src/utilscls` directories.
