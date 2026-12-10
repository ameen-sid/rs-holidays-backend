# RS Holidays — Backend Project Documentation (`rs-holidays-backend`)

## 1. Project Overview

`rs-holidays-backend` is the REST API server for the **RS Holidays** travel platform. It powers authentication, role-based access control (Customer `USER`, B2B Travel `AGENT`, and `ADMIN`), tour package catalog management, scheduled departure/trip inventory, travel blog CMS, email notifications, and local image uploads.

### Overall Ecosystem Completion Snapshot

| Project | Overall Completion | Summary |
|---|---|---|
| **Backend (`rs-holidays-backend`)** | **~58%** | Auth, Admin User/Agent approval, Packages CRUD, Scheduled Departures CRUD, Blogs CRUD, Email templates, and local Uploads are built (~85% of CMS foundation). Missing customer booking/orders, payments, enquiries, coupons, CRM, and production hardening. |
| **Frontend (`rs-holidays-frontend`)** | **~62%** | 27 Next.js pages, Auth lifecycle, Catalog/Blog reads, and Agent Packages/Bookings CRUD are live. User Dashboard, Booking checkout, Blog detail page, and Home/State pages are still mock/missing. |
| **Admin Panel (`rs-holidays-admin-panel`)** | **~52%** | Login, Packages CRUD, Bookings/Departures CRUD, Blogs CRUD + Uploads, and Agent Approval are live. Dashboard/Users are hybrid; Coupons, Customer CRM, Agent CRM, and Operations are UI-complete with mock data. |

---

## 2. Tech Stack & Project Structure

| Layer | Technology |
|---|---|
| **Runtime & Language** | Node.js + TypeScript (`typescript ^7.0.2`, `tsx ^4.23.15`, `strict: true`) |
| **Framework** | Express `^4.22.3` |
| **Database & ORM** | Microsoft SQL Server (`sqlserver`) via Prisma `^5.22.0` (`@prisma/client`) |
| **Validation** | Zod `^4.6.7` |
| **Authentication** | JWT (`jsonwebtoken ^9.0.3`), `bcryptjs ^3.0.3`, `cookie-parser ^1.4.7` |
| **Email Service** | Nodemailer `^10.2.1` (SMTP with graceful dev fallback) |
| **File Uploads** | Multer `^2.5.0` (local disk storage in `public/uploads`) |

> **Note on unused packages:** `bcrypt`, `uuid`, `winston`, and `winston-daily-rotate-file` are installed in `package.json` but not currently wired into the codebase.

### NPM Scripts
- `npm run dev` — Starts development server with `nodemon` + `tsx src/server.ts`
- `npm run build` — Runs `prisma generate && tsc`
- `npm run start` — Runs compiled server `node dist/server.js`
- `npm run seed:admin` — Seeds an initial admin account (`src/database/seed-admin.ts`)

### Environment Variables (Names Only)
- **Server & URLs:** `PORT`, `BACKEND_URL`, `FRONTEND_URL`, `NODE_ENV`
- **Database:** `DATABASE_URL`
- **Auth & Tokens:** `JWT_SECRET`, `JWT_EXPIRES_IN`, `EMAIL_VERIFICATION_TOKEN_TTL_MINUTES`
- **SMTP Email:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ADMIN_EMAIL`
- **Admin Seeding:** `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_MOBILE`

### Folder Structure
```text
rs-holidays-backend/
├── prisma/
│   └── schema.prisma              # 5 SQL Server models
├── public/uploads/                # Local image upload storage
├── src/
│   ├── server.ts                  # Express app entry, CORS, static uploads, routers
│   ├── configs/index.ts           # Typed environment configuration
│   ├── database/                  # Prisma singleton & admin seeder
│   ├── middlewares/               # auth.middleware.ts, error.middleware.ts
│   ├── routers/                   # auth, adminAuth, package, booking, blog, upload
│   ├── controllers/               # Route controllers
│   ├── services/                  # Business logic & Nodemailer email service
│   ├── validators/                # Zod request validation schemas
│   ├── templates/                 # 6 HTML + plain-text email templates
│   ├── utils/                     # password, token, AppError, UserRole/AccountStatus enums
│   ├── scripts/                   # Ad-hoc SQL ALTER scripts & sample data seeders
│   └── tests/test-suite.ts        # Manual fetch test script (outdated)
```

---

## 3. Database Schema — Complete Table & Field Reference

- **Database Engine:** Microsoft SQL Server (`sqlserver`)
- **Total Database Tables:** **5 tables** (defined in `prisma/schema.prisma`)

### Table 1: `User`
Stores customers (`USER`), B2B travel agents (`AGENT`), and administrators (`ADMIN`), along with email verification and agent approval workflow state.

| Field | Type & Constraints | Purpose / Used For |
|---|---|---|
| `id` | `Int` (PK, autoincrement) | Unique user identifier |
| `name` | `NVarChar(150)` | Full name of user, agent, or admin |
| `email` | `String` (`@unique`) | Lowercased email used for login & notifications |
| `mobile` | `NVarChar(15)` (`@unique`) | Unique contact phone number |
| `role` | `NVarChar(50)`, default `"USER"` | RBAC role: `"USER"`, `"AGENT"`, or `"ADMIN"` |
| `passwordHash` | `NVarChar(255)` | `bcryptjs`-hashed password |
| `isEmailVerified` | `Boolean`, default `false` | Whether the user verified their email link |
| `accountStatus` | `NVarChar(50)`, default `"PENDING_VERIFICATION"` | Account lifecycle state: `PENDING_VERIFICATION`, `PENDING_APPROVAL`, `ACTIVE`, `REJECTED`, `SUSPENDED` |
| `approvedAt` | `DateTime?` | Timestamp when an `AGENT` account was approved |
| `approvedBy` | `Int?` | Admin user ID who approved the agent |
| `rejectedAt` | `DateTime?` | Timestamp when an `AGENT` account was rejected |
| `rejectionReason` | `NVarChar(500)?` | Reason entered by admin upon agent rejection |
| `createdAt` | `DateTime` | Record creation timestamp |
| `updatedAt` | `DateTime` | Last update timestamp |
| `verificationTokens` | Relation (`VerificationToken[]`) | One-to-many link to verification & password reset tokens |

### Table 2: `VerificationToken`
Stores single-use, expiring tokens for email verification and password reset flows.  
*Indexes:* `[userId]`, `[tokenHash]`

| Field | Type & Constraints | Purpose / Used For |
|---|---|---|
| `id` | `Int` (PK, autoincrement) | Unique token record ID |
| `tokenHash` | `NVarChar(255)` (`@unique`) | Token string used to validate verification/reset links *(note: currently stored raw rather than SHA-256 hashed)* |
| `userId` | `Int` (FK → `User.id`, Cascade) | Links token to the owning user |
| `type` | `NVarChar(50)?`, default `"EMAIL_VERIFICATION"` | Distinguishes `"EMAIL_VERIFICATION"` vs `"PASSWORD_RESET"` |
| `expiresAt` | `DateTime` | Token expiration timestamp (24h for verify, 1h for reset) |
| `usedAt` | `DateTime?` | Timestamp set once token is consumed or invalidated |
| `createdAt` | `DateTime` | Record creation timestamp |

### Table 3: `AllPackages`
Stores the holiday & tour package catalog, including itineraries, pricing, inclusions/exclusions, and category flags.

| Field | Type & Constraints | Purpose / Used For |
|---|---|---|
| `id` | `Int` (PK, autoincrement) | Unique package ID |
| `packageName` | `NVarChar(255)` | Display title of the tour package |
| `state` | `NVarChar(150)` | State or region (e.g., Himachal Pradesh, Kashmir) |
| `country` | `NVarChar(150)`, default `"India"` | Destination country |
| `fromPlace` | `NVarChar(255)` | Starting / origin city |
| `toPlace` | `NVarChar(255)` | Primary destination city |
| `totalDays` | `Int` | Number of days in the tour |
| `totalNights` | `Int` | Number of nights in the tour |
| `activities` | `NVarChar(MAX)` | Included activities / highlights |
| `ratings` | `Float`, default `0` | Package rating (0–5) |
| `prices` | `Int` | Base price per person (INR) |
| `overview` | `NVarChar(MAX)` | Summary overview of the package |
| `itenaries` | `NVarChar(MAX)` | Day-by-day itinerary text *(schema spelling: `itenaries`)* |
| `inclusions` | `NVarChar(MAX)` | Services included in the package price |
| `exclusions` | `NVarChar(MAX)` | Items excluded from the package price |
| `otherInfo` | `NVarChar(MAX)?` | Optional supplementary notes |
| `importantDetails` | `NVarChar(MAX)` | Essential travel advisories / requirements |
| `isLuxury` | `Boolean`, default `false` | Flags package for `/luxury-packages` |
| `isDomestic` | `Boolean`, default `true` | Distinguishes domestic vs international packages |
| `isDevine` | `Boolean`, default `false` | Flags package for spiritual/divine category *(schema spelling: `isDevine`)* |
| `isRomantic` | `Boolean`, default `false` | Flags package for `/romantic-escapes` |
| `isHeritage` | `Boolean`, default `false` | Flags package for `/india-heritage` |
| `video` | `NVarChar(500)?` | Optional promotional video URL |
| `isActive` | `Boolean`, default `true` | Controls active/draft visibility |
| `createdAt` | `DateTime` | Record creation timestamp |
| `updatedAt` | `DateTime` | Last update timestamp |
| `bookings` | Relation (`Booking[]`) | One-to-many link to scheduled departures for this package |

### Table 4: `Booking` (SQL Table: `Bookings`)
Stores **admin-scheduled trip departures / vehicle batches** linked to a package (this is departure/fleet inventory, not individual customer bookings).  
*Indexes:* `[packageId]`, `[isWeekendTrip, isLastMinute]`

| Field | Type & Constraints | Purpose / Used For |
|---|---|---|
| `id` | `Int` (PK, autoincrement) | Unique departure/batch ID |
| `packageId` | `Int` (FK → `AllPackages.id`, Cascade) | References the parent tour package |
| `departureTime` | `DateTime` | Scheduled departure date & time |
| `departurePlace` | `NVarChar(255)` | Boarding / pickup location |
| `arrivalTime` | `DateTime` | Scheduled return/arrival date & time |
| `arrivalPlace` | `NVarChar(255)` | Drop-off / destination arrival location |
| `captianName` | `NVarChar(150)` | Assigned trip captain / driver name *(schema spelling: `captianName`)* |
| `vehicleNumber` | `NVarChar(50)` | Vehicle registration plate number |
| `vehicleName` | `NVarChar(100)` | Vehicle model/type (e.g., Force Urbania, Volvo) |
| `totalSeats` | `Int` | Total seat capacity for the departure |
| `bookedSeats` | `Int`, default `0` | Current number of occupied seats |
| `isWeekendTrip` | `Boolean`, default `false` | Flags departure for weekend getaways |
| `isLastMinute` | `Boolean`, default `false` | Flags departure for last-minute trips |
| `status` | `NVarChar(50)`, default `"OPEN"` | Trip status: `OPEN`, `FAST_FILLING`, `FULL`, `COMPLETED`, `CANCELLED` |
| `tripPrice` | `Int?` | Optional price override for this departure (defaults to `package.prices`) |
| `createdAt` | `DateTime` | Record creation timestamp |
| `updatedAt` | `DateTime` | Last update timestamp |

### Table 5: `Blogs` (SQL Table: `Blogs`)
Stores travel blog posts with SEO metadata, cover/gallery images, publishing status, and view counters.  
*Indexes:* `[status, publishedAt]`

| Field | Type & Constraints | Purpose / Used For |
|---|---|---|
| `id` | `Int` (PK, autoincrement) | Unique blog post ID |
| `title` | `NVarChar(200)` | Article headline |
| `slug` | `NVarChar(250)` (`@unique`) | SEO-friendly URL slug (auto-generated if omitted) |
| `description` | `NVarChar(MAX)` | Full HTML/rich-text article body |
| `image` | `NVarChar(500)?` | Primary cover image URL |
| `images` | `NVarChar(MAX)?` | JSON-serialized array of gallery image URLs |
| `category` | `NVarChar(100)` | Content category (e.g., Travel Tips, Destinations) |
| `destination` | `NVarChar(150)?` | Associated travel destination |
| `author` | `NVarChar(150)` | Author display name |
| `tags` | `NVarChar(MAX)?` | Comma-separated tags |
| `status` | `NVarChar(20)`, default `"DRAFT"` | Publication workflow: `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `featured` | `Boolean`, default `false` | Highlights article on blog listing hero |
| `views` | `Int`, default `0` | View counter incremented on single-post fetch |
| `metaTitle` | `NVarChar(200)?` | SEO meta title |
| `metaDesc` | `NVarChar(500)?` | SEO meta description |
| `publishedAt` | `DateTime?` | Timestamp set automatically when published |
| `createdAt` | `DateTime` | Record creation timestamp |
| `updatedAt` | `DateTime` | Last update timestamp |

---

## 4. Backend Functionalities & Complete API Endpoints

*(All API routers are mounted on both `/api/...` and `/api/v1/...`.)*

### 4.1 System & Static
| Method | Endpoint | Auth | Purpose | Integrated By |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | Returns server status, `dbConfigured`, and timestamp | Monitoring / manual checks |
| `GET` | `/uploads/*` | Public | Serves uploaded image files from `public/uploads` | Admin Panel & Frontend blog images |

### 4.2 Public Authentication (`/api/auth/*`)
| Method | Endpoint | Auth | Purpose | Integrated By |
|---|---|---|---|---|
| `POST` | `/api/auth/signup` | Public | Registers `USER` (sends verification email) or `AGENT` (sets `PENDING_APPROVAL` + notifies admin) | Frontend (`/login`, `navbar.tsx`) |
| `POST` / `GET` | `/api/auth/verify-email` | Public | Validates email token, activates account, sends welcome email | Frontend (`/verify-email`) |
| `POST` | `/api/auth/login` | Public | Authenticates active verified user/agent, sets `httpOnly` cookie + returns JWT | Frontend (`/login`, `navbar.tsx`, `AgentDashboardShell`) |
| `POST` | `/api/auth/forgot-password` | Public | Creates 1-hour `PASSWORD_RESET` token and sends reset email | Frontend (`/login` Forgot tab) |
| `GET` / `POST` | `/api/auth/verify-reset-token` | Public | Validates password reset token before showing reset form | Frontend (`/reset-password`) |
| `POST` | `/api/auth/reset-password` | Public | Updates password hash, marks token used, sends confirmation email | Frontend (`/reset-password`) |

### 4.3 Admin Authentication & User Management (`/api/admin/*`)
| Method | Endpoint | Auth | Purpose | Integrated By |
|---|---|---|---|---|
| `POST` | `/api/admin/login` | Public | Logs in `ADMIN` or active `AGENT`, sets cookie + returns JWT | Admin Panel (`LoginPage.jsx`) |
| `POST` | `/api/admin/logout` | Public | Clears `token` cookie | Admin Panel (`Navbar.jsx`) |
| `GET` | `/api/admin/me` | `requireAdmin` | Returns authenticated admin/agent profile | Defined in Admin `api.js` (not yet called) |
| `GET` | `/api/admin/users` | `requireAdmin` | Paginated user/agent directory with role/status/search filters & counts | Admin Panel (`UsersView.jsx`) |
| `PATCH` | `/api/admin/agents/:id/approve` | `requireAdmin` | Approves pending agent (`ACTIVE`), sends approval email | Admin Panel (`UsersView.jsx`) |
| `PATCH` | `/api/admin/agents/:id/reject` | `requireAdmin` | Rejects pending agent (`REJECTED`) with optional reason | Admin Panel (`UsersView.jsx`) |
| `PATCH` | `/api/admin/users/:id/status` | `requireAdmin` | Updates any user's status (`ACTIVE`, `SUSPENDED`, etc.) | Defined in Admin `api.js` (not yet called by `UsersView.jsx`) |

### 4.4 Tour Packages (`/api/packages/*`)
| Method | Endpoint | Auth | Purpose | Integrated By |
|---|---|---|---|---|
| `GET` | `/api/packages` | Public | Paginated packages with search, state, country, and category filters | Frontend (`/packages`, category pages, `/agent-dashboard`) & Admin Panel (`DashboardView`, `PackagesView`, `BookingsView`) |
| `GET` | `/api/packages/luxury` *(+ `/api/luxury-packages`)* | Public | Returns luxury packages (`isLuxury=true`) | Defined in Frontend `api.ts` (category pages use query param instead) |
| `GET` | `/api/packages/domestic` | Public | Returns domestic packages (`isDomestic=true`) | Available for Frontend |
| `GET` | `/api/packages/devine` | Public | Returns spiritual/divine packages (`isDevine=true`) | Available for Frontend |
| `GET` | `/api/packages/romantic` | Public | Returns romantic packages (`isRomantic=true`) | Available for Frontend |
| `GET` | `/api/packages/heritage` | Public | Returns heritage packages (`isHeritage=true`) | Available for Frontend |
| `GET` | `/api/packages/:id` | Public | Fetches single package + ordered departures | Frontend (`/packages/[slug]`) |
| `POST` | `/api/packages` | `requireAdmin` | Creates a new tour package | Admin Panel (`PackagesView.jsx`) & Frontend (`/agent-dashboard/packages`) |
| `PUT` | `/api/packages/:id` | `requireAdmin` | Updates an existing tour package | Admin Panel (`PackagesView.jsx`) & Frontend (`/agent-dashboard/packages`) |
| `DELETE` | `/api/packages/:id` | `requireAdmin` | Deletes a package (cascades to its departures) | Admin Panel (`PackagesView.jsx`) & Frontend (`/agent-dashboard/packages`) |

### 4.5 Scheduled Trips / Bookings (`/api/bookings/*`)
| Method | Endpoint | Auth | Purpose | Integrated By |
|---|---|---|---|---|
| `GET` | `/api/bookings` | Public | Paginated scheduled departures with `package` info & computed `availableSeats` | Admin Panel (`DashboardView`, `BookingsView`) & Frontend (`/agent-dashboard`, `/agent-dashboard/bookings`) |
| `GET` | `/api/bookings/weekend` | Public | Returns weekend trip departures | Defined in Frontend `api.ts` (not yet called) |
| `GET` | `/api/bookings/last-minute` | Public | Returns last-minute departures | Defined in Frontend `api.ts` (not yet called) |
| `GET` | `/api/bookings/package/:packageId` | Public | Returns departures for a specific package | Defined in Frontend `api.ts` (not yet called) |
| `GET` | `/api/bookings/:id` | Public | Fetches single scheduled departure | Defined in both `api.js` / `api.ts` (not yet called) |
| `POST` | `/api/bookings` | `requireAdmin` | Schedules a new trip departure for an active package | Admin Panel (`BookingsView.jsx`) & Frontend (`/agent-dashboard/bookings`) |
| `PUT` | `/api/bookings/:id` | `requireAdmin` | Updates departure details/seats (auto-sets `FULL` if seats filled) | Admin Panel (`BookingsView.jsx`) & Frontend (`/agent-dashboard/bookings`) |
| `DELETE` | `/api/bookings/:id` | `requireAdmin` | Deletes a scheduled departure | Admin Panel (`BookingsView.jsx`) & Frontend (`/agent-dashboard/bookings`) |

### 4.6 Blogs (`/api/blogs/*`)
| Method | Endpoint | Auth | Purpose | Integrated By |
|---|---|---|---|---|
| `GET` | `/api/blogs` | Public | Paginated blogs with search, category, destination, status, featured filters | Admin Panel (`BlogsView.jsx`) & Frontend (`/blogs`) |
| `GET` | `/api/blogs/:idOrSlug` | Public | Fetches single blog by numeric ID or slug & increments `views` | Defined in Frontend `api.ts` (waiting for `/blogs/[slug]` page) |
| `POST` | `/api/blogs` | `requireAdmin` | Creates blog post (auto-generates unique slug & `publishedAt`) | Admin Panel (`BlogsView.jsx`) |
| `PUT` | `/api/blogs/:id` | `requireAdmin` | Updates blog post, status, or featured flag | Admin Panel (`BlogsView.jsx`) |
| `DELETE` | `/api/blogs/:id` | `requireAdmin` | Deletes blog post | Admin Panel (`BlogsView.jsx`) |

### 4.7 File Uploads (`/api/upload/*`)
| Method | Endpoint | Auth | Purpose | Integrated By |
|---|---|---|---|---|
| `POST` | `/api/upload/single` | **Public (needs auth)** | Uploads 1 image (`image`, max 15MB) to `public/uploads` | Admin Panel (`BlogsView.jsx`) |
| `POST` | `/api/upload/multiple` | **Public (needs auth)** | Uploads up to 30 images (`images`, max 15MB each) | Admin Panel (`BlogsView.jsx`) |
| `POST` | `/api/upload/` | **Public (needs auth)** | Uploads any image fields | Available |

### 4.8 Email Templates (`src/templates/`)
Six styled HTML + plain-text templates powered by Nodemailer:
1. `user-verification-email.ts`
2. `welcome-email.ts`
3. `agent-approval-email.ts` (notifies `ADMIN_EMAIL` of new agent signup)
4. `agent-verified-email.ts`
5. `forgot-password-email.ts`
6. `password-reset-success-email.ts`

---

## 5. Completion Breakdown & Known Gaps

### Module-by-Module Backend Completion (~58% Overall)

| Area | Completion | Notes |
|---|---|---|
| Core Server, Prisma, Validation & Error Handling | 90% | Clean Express + Zod + Prisma error mapping; lacks Helmet, rate limiting, and Prisma migration history. |
| Auth & Email Workflows | 85% | Signup, verify, login, forgot/reset, and 6 email templates work. Missing `/auth/me`, resend verification, and token hashing. |
| Packages, Departures & Blogs CMS | 85% | Full CRUD + pagination + filters. `AllPackages` lacks image/gallery columns. |
| File Uploads | 60% | Local Multer works, but lacks auth middleware and cloud storage (S3/Cloudinary). |
| Customer Booking & Payment Lifecycle | 0% | No `CustomerBooking` / `Order` / `Passenger` tables, no seat reservation lock, no Razorpay/Stripe payments. |
| Coupons, Enquiries, CRM & Operations APIs | 0% | No backend tables or endpoints yet for Coupons, Customer CRM, Agent CRM/Commissions, Operations, Wishlist, Reviews, or Support tickets. |

### Priority Security & Engineering Fixes
1. **Protect `/api/upload/*`** with `requireAdmin` middleware.
2. **Fix `requireAdmin` RBAC:** Currently allows `AGENT` role on all admin routes (including user management and approving/rejecting agents). Separate `requireAdminOnly` (`ADMIN`) from `requireAdminOrAgent`.
3. **Hash verification/reset tokens** using `hashToken()` in `src/utils/token.ts` before storing in `VerificationToken.tokenHash`.
4. **Tighten CORS** to an explicit allowlist of frontend/admin origins instead of reflecting arbitrary origins with `credentials: true`.
5. **Add `image` / `images` fields to `AllPackages`** and build the **Customer Booking + Payment + Coupons + CRM** tables/APIs.
