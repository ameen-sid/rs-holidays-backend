/**
 * RS Holidays — Master End-to-End Integration, Security & Concurrency Test Suite
 * Runs against the Express app on an ephemeral port using isolated test records
 * that are completely cleaned up after execution.
 */
process.env.NODE_ENV = "test";

import assert from "node:assert/strict";
import http from "node:http";
import crypto from "node:crypto";
import app from "../server";
import { prisma } from "../database/prisma";
import { hashPassword } from "../utils/password";

const RUN_ID = `e2e_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`;

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    results.push({ name, passed: false, error: err?.message || String(err) });
    console.error(`  FAIL  ${name}: ${err?.message || err}`);
  }
}

async function api(
  baseUrl: string,
  method: string,
  path: string,
  options?: {
    body?: any;
    token?: string;
    headers?: Record<string, string>;
  }
) {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options?.headers || {}),
  };
  if (options?.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }
  let bodyPayload: any = undefined;
  if (options?.body !== undefined) {
    if (options.body instanceof FormData) {
      bodyPayload = options.body;
    } else {
      headers["Content-Type"] = "application/json";
      bodyPayload = JSON.stringify(options.body);
    }
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: bodyPayload,
  });
  let data: any = null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    data = await res.json();
  } else {
    data = await res.text();
  }
  return { status: res.status, headers: res.headers, data };
}

async function main() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  assert(address && typeof address === "object", "Failed to bind ephemeral port");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  console.log(`\nRunning RS Holidays Master E2E Suite (${RUN_ID}) on ${baseUrl}\n`);

  // Track created IDs for guaranteed cleanup
  const createdUserIds: number[] = [];
  const createdPackageIds: number[] = [];
  const createdDepartureIds: number[] = [];
  const createdCustomerBookingIds: number[] = [];
  const createdCouponIds: number[] = [];
  const createdEnquiryIds: number[] = [];
  let createdNewsletterEmail: string | null = null;

  try {
    const passwordPlain = "TestPass@123";
    const passwordHash = await hashPassword(passwordPlain);

    // Seed isolated test users: ADMIN, AGENT, CUSTOMER_A, CUSTOMER_B
    const [adminUser, agentUser, custA, custB] = await Promise.all([
      prisma.user.create({
        data: {
          name: `Admin ${RUN_ID}`,
          email: `admin_${RUN_ID}@test.rsholidays.local`,
          mobile: `91${String(Date.now()).slice(-8)}`,
          role: "ADMIN",
          passwordHash,
          isEmailVerified: true,
          accountStatus: "ACTIVE",
        },
      }),
      prisma.user.create({
        data: {
          name: `Agent ${RUN_ID}`,
          email: `agent_${RUN_ID}@test.rsholidays.local`,
          mobile: `92${String(Date.now()).slice(-8)}`,
          role: "AGENT",
          passwordHash,
          isEmailVerified: true,
          accountStatus: "ACTIVE",
        },
      }),
      prisma.user.create({
        data: {
          name: `Customer A ${RUN_ID}`,
          email: `custa_${RUN_ID}@test.rsholidays.local`,
          mobile: `93${String(Date.now()).slice(-8)}`,
          role: "USER",
          passwordHash,
          isEmailVerified: true,
          accountStatus: "ACTIVE",
        },
      }),
      prisma.user.create({
        data: {
          name: `Customer B ${RUN_ID}`,
          email: `custb_${RUN_ID}@test.rsholidays.local`,
          mobile: `94${String(Date.now()).slice(-8)}`,
          role: "USER",
          passwordHash,
          isEmailVerified: true,
          accountStatus: "ACTIVE",
        },
      }),
    ]);
    createdUserIds.push(adminUser.id, agentUser.id, custA.id, custB.id);

    // Login tokens
    const adminLoginRes = await api(baseUrl, "POST", "/api/admin/login", {
      body: { email: adminUser.email, password: passwordPlain },
    });
    assert.equal(adminLoginRes.status, 200, "Admin login should succeed");
    const adminToken: string = adminLoginRes.data.token;

    const agentLoginRes = await api(baseUrl, "POST", "/api/auth/login", {
      body: { email: agentUser.email, password: passwordPlain },
    });
    assert.equal(agentLoginRes.status, 200, "Agent website login should succeed");
    const agentToken: string = agentLoginRes.data.token;

    const custALoginRes = await api(baseUrl, "POST", "/api/auth/login", {
      body: { email: custA.email, password: passwordPlain },
    });
    assert.equal(custALoginRes.status, 200, "Customer A login should succeed");
    const custAToken: string = custALoginRes.data.token;

    const custBLoginRes = await api(baseUrl, "POST", "/api/auth/login", {
      body: { email: custB.email, password: passwordPlain },
    });
    assert.equal(custBLoginRes.status, 200, "Customer B login should succeed");
    const custBToken: string = custBLoginRes.data.token;

    // ─── SECURITY & RBAC TESTS ───────────────────────────────────────────
    await test("Security: Headers present (nosniff, DENY) & X-Powered-By removed", async () => {
      const res = await api(baseUrl, "GET", "/api/health");
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
      assert.equal(res.headers.get("x-frame-options"), "DENY");
      assert.equal(res.headers.get("x-powered-by"), null);
    });

    await test("Security: CORS allows trusted origin and rejects untrusted origin", async () => {
      const okRes = await api(baseUrl, "GET", "/api/health", {
        headers: { Origin: "http://localhost:3000" },
      });
      assert.equal(okRes.headers.get("access-control-allow-origin"), "http://localhost:3000");

      const badRes = await api(baseUrl, "OPTIONS", "/api/health", {
        headers: { Origin: "https://evil-attacker.example.com" },
      });
      assert.equal(badRes.status, 403);
      assert.equal(badRes.headers.get("access-control-allow-origin"), null);
    });

    await test("Security: AGENT and USER strictly rejected from Admin Portal & Admin-only endpoints (403)", async () => {
      const agentAdminLogin = await api(baseUrl, "POST", "/api/admin/login", {
        body: { email: agentUser.email, password: passwordPlain },
      });
      assert.equal(agentAdminLogin.status, 403);

      const agentAdminMe = await api(baseUrl, "GET", "/api/admin/me", { token: agentToken });
      assert.equal(agentAdminMe.status, 403);

      const agentUsers = await api(baseUrl, "GET", "/api/admin/users", { token: agentToken });
      assert.equal(agentUsers.status, 403);

      const custAdminStats = await api(baseUrl, "GET", "/api/admin/dashboard/stats", {
        token: custAToken,
      });
      assert.equal(custAdminStats.status, 403);

      const unauthUpload = await api(baseUrl, "POST", "/api/upload/single");
      assert.equal(unauthUpload.status, 401);

      const agentUpload = await api(baseUrl, "POST", "/api/upload/single", { token: agentToken });
      assert.equal(agentUpload.status, 403);
    });

    await test("Security: Upload rejects spoofed non-image magic bytes", async () => {
      const fd = new FormData();
      const fakeBlob = new Blob(["<script>alert(1)</script>"], { type: "image/jpeg" });
      fd.append("image", fakeBlob, "evil.jpg");
      const res = await api(baseUrl, "POST", "/api/upload/single", {
        token: adminToken,
        body: fd,
      });
      assert.equal(res.status, 400);
    });

    // ─── FLOW A: Package -> Departure -> Customer Booking -> Manifest -> Cancel ───
    let testPkgId = 0;
    let testDepId = 0;
    let flowABookingId = 0;

    await test("Flow A: Admin creates package & departure, customer discovers & books, admin sees manifest", async () => {
      const pkgRes = await api(baseUrl, "POST", "/api/packages", {
        token: adminToken,
        body: {
          packageName: `Kashmir E2E ${RUN_ID}`,
          state: "Jammu & Kashmir",
          country: "India",
          fromPlace: "Delhi",
          toPlace: "Srinagar",
          totalDays: 5,
          totalNights: 4,
          activities: "Shikara Ride, Gondola",
          prices: 20000,
          overview: "E2E test package",
          itenaries: JSON.stringify([{ day: "Day 1", title: "Arrival", details: "Arrive" }]),
          inclusions: JSON.stringify(["Hotel", "Meals"]),
          exclusions: JSON.stringify(["Flights"]),
          importantDetails: "Carry warm clothes",
          isDomestic: true,
          isActive: true,
          images: ["/images/kashmir-paradise.png"],
        },
      });
      assert.equal(pkgRes.status, 201, `Create package failed: ${JSON.stringify(pkgRes.data)}`);
      testPkgId = pkgRes.data.data.id;
      createdPackageIds.push(testPkgId);

      // Customer sees package
      const getPkgRes = await api(baseUrl, "GET", `/api/packages/${testPkgId}`);
      assert.equal(getPkgRes.status, 200);
      assert.equal(getPkgRes.data.data.id, testPkgId);

      // Admin creates future departure (4 seats)
      const depTime = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
      const arrTime = new Date(Date.now() + 19 * 24 * 60 * 60 * 1000).toISOString();
      const depRes = await api(baseUrl, "POST", "/api/bookings", {
        token: adminToken,
        body: {
          packageId: testPkgId,
          departureTime: depTime,
          departurePlace: "Delhi Airport",
          arrivalTime: arrTime,
          arrivalPlace: "Srinagar",
          captianName: "Captain Test",
          vehicleNumber: "DL01AB1234",
          vehicleName: "Tempo Traveller",
          totalSeats: 4,
          tripPrice: 20000,
          status: "OPEN",
        },
      });
      assert.equal(depRes.status, 201, `Create departure failed: ${JSON.stringify(depRes.data)}`);
      testDepId = depRes.data.data.id;
      createdDepartureIds.push(testDepId);

      // Customer A books 2 seats
      const bookRes = await api(baseUrl, "POST", "/api/customer-bookings/my", {
        token: custAToken,
        body: {
          packageId: testPkgId,
          departureId: testDepId,
          totalTravelers: 2,
          passengers: [
            { firstName: "Alice", lastName: "Test", age: 29, gender: "Female", isPrimary: true },
            { firstName: "Bob", lastName: "Test", age: 31, gender: "Male", isPrimary: false },
          ],
        },
      });
      assert.equal(bookRes.status, 201, `Customer booking failed: ${JSON.stringify(bookRes.data)}`);
      flowABookingId = bookRes.data.data.id;
      createdCustomerBookingIds.push(flowABookingId);
      assert.equal(Number(bookRes.data.data.totalAmount), 40000);

      // Admin sees passenger manifest with 2 booked seats & 2 passengers
      const manifestRes = await api(baseUrl, "GET", `/api/bookings/${testDepId}/manifest`, {
        token: adminToken,
      });
      assert.equal(manifestRes.status, 200);
      assert.equal(manifestRes.data.data.summary.bookedSeats, 2);
      assert.equal(manifestRes.data.data.passengers.length, 2);

      // Customer A sees booking in own history
      const myRes = await api(baseUrl, "GET", "/api/customer-bookings/my", { token: custAToken });
      assert.equal(myRes.status, 200);
      assert(myRes.data.data.some((b: any) => b.id === flowABookingId));
    });

    await test("Security: Customer B cannot view or cancel Customer A's booking (403)", async () => {
      const viewRes = await api(baseUrl, "GET", `/api/customer-bookings/my/${flowABookingId}`, {
        token: custBToken,
      });
      assert.equal(viewRes.status, 403);

      const cancelRes = await api(
        baseUrl,
        "PATCH",
        `/api/customer-bookings/my/${flowABookingId}/cancel`,
        { token: custBToken, body: { reason: "Unauthorized attempt" } }
      );
      assert.equal(cancelRes.status, 403);
    });

    // ─── FLOW C: Admin creates coupon -> Customer validates & books with discount ───
    await test("Flow C: Admin creates coupon, customer validates & books with server-side discount", async () => {
      const couponCode = `SAVE10_${RUN_ID.slice(-6).toUpperCase()}`;
      const couponRes = await api(baseUrl, "POST", "/api/coupons", {
        token: adminToken,
        body: {
          couponCode,
          title: `E2E 10% Off ${RUN_ID}`,
          description: "10 percent discount",
          discountType: "PERCENTAGE",
          discountAmount: 10,
          minBookingAmount: 5000,
          maxBookingAmount: 5000,
          validFrom: new Date(Date.now() - 86400000).toISOString(),
          validUntil: new Date(Date.now() + 7 * 86400000).toISOString(),
          redemptionLimit: 10,
          isApplicableToAll: true,
          isActive: true,
        },
      });
      assert.equal(couponRes.status, 201, `Create coupon failed: ${JSON.stringify(couponRes.data)}`);
      createdCouponIds.push(couponRes.data.data.id);

      const valRes = await api(baseUrl, "POST", "/api/coupons/validate", {
        token: custBToken,
        body: { couponCode, bookingAmount: 20000, packageId: testPkgId },
      });
      assert.equal(valRes.status, 200);
      assert.equal(valRes.data.data.discountAmount, 2000);
      assert.equal(valRes.data.data.finalAmount, 18000);

      // Customer B books 1 seat with coupon (leaves 1 seat on departure!)
      const bookWithCoupon = await api(baseUrl, "POST", "/api/customer-bookings/my", {
        token: custBToken,
        body: {
          packageId: testPkgId,
          departureId: testDepId,
          totalTravelers: 1,
          couponCode,
          passengers: [
            { firstName: "Charlie", lastName: "Coupon", age: 28, gender: "Male", isPrimary: true },
          ],
        },
      });
      assert.equal(bookWithCoupon.status, 201);
      createdCustomerBookingIds.push(bookWithCoupon.data.data.id);
      assert.equal(Number(bookWithCoupon.data.data.discountAmount), 2000);
      assert.equal(Number(bookWithCoupon.data.data.totalAmount), 18000);
    });

    // ─── FLOW D: Concurrent Last-Seat Reservation Race Condition ───
    await test("Flow D: Two customers concurrently race for the last seat -> only 1 succeeds, zero overbooking", async () => {
      // Currently 3 of 4 seats are booked -> exactly 1 seat left!
      const reqA = api(baseUrl, "POST", "/api/customer-bookings/my", {
        token: custAToken,
        body: {
          packageId: testPkgId,
          departureId: testDepId,
          totalTravelers: 1,
          passengers: [{ firstName: "RaceA", lastName: "User", isPrimary: true }],
        },
      });
      const reqB = api(baseUrl, "POST", "/api/customer-bookings/my", {
        token: custBToken,
        body: {
          packageId: testPkgId,
          departureId: testDepId,
          totalTravelers: 1,
          passengers: [{ firstName: "RaceB", lastName: "User", isPrimary: true }],
        },
      });

      const [resA, resB] = await Promise.all([reqA, reqB]);
      const statuses = [resA.status, resB.status].sort();
      if (resA.status === 201 && resA.data?.data?.id) createdCustomerBookingIds.push(resA.data.data.id);
      if (resB.status === 201 && resB.data?.data?.id) createdCustomerBookingIds.push(resB.data.data.id);

      assert.equal(statuses.filter((s) => s === 201).length, 1, `Expected exactly 1 success, got ${statuses}`);
      assert.equal(statuses.filter((s) => s === 409 || s === 400).length, 1, `Expected 1 conflict/reject, got ${statuses}`);

      const depAfter = await prisma.booking.findUnique({ where: { id: testDepId } });
      assert.equal(depAfter?.bookedSeats, 4, "bookedSeats must never exceed totalSeats");
      assert.equal(depAfter?.status, "FULL", "Departure should auto-transition to FULL");
    });

    // ─── Customer Self-Cancellation Restores Seats ───
    await test("Business Rule: Customer A cancels own booking -> seats restored & departure reopened", async () => {
      const cancelRes = await api(
        baseUrl,
        "PATCH",
        `/api/customer-bookings/my/${flowABookingId}/cancel`,
        { token: custAToken, body: { reason: "Plans changed" } }
      );
      assert.equal(cancelRes.status, 200);
      assert.equal(cancelRes.data.data.status, "CANCELLED");

      const depAfter = await prisma.booking.findUnique({ where: { id: testDepId } });
      assert.equal(depAfter?.bookedSeats, 2);
      assert.equal(depAfter?.status, "OPEN");
    });

    // ─── FLOW E: Admin cancels departure -> linked bookings cancelled & seats zeroed ───
    await test("Flow E: Admin cancels departure -> linked active bookings cancelled & seats consistent", async () => {
      const cancelDepRes = await api(baseUrl, "PUT", `/api/bookings/${testDepId}`, {
        token: adminToken,
        body: { status: "CANCELLED" },
      });
      assert.equal(cancelDepRes.status, 200);
      assert.equal(cancelDepRes.data.data.status, "CANCELLED");
      assert.equal(cancelDepRes.data.data.bookedSeats, 0);

      const remainingActive = await prisma.customerBooking.count({
        where: { departureId: testDepId, status: { in: ["PENDING", "CONFIRMED"] } },
      });
      assert.equal(remainingActive, 0, "All active customer bookings must be cancelled");
    });

    // ─── FLOW B: Customer Enquiry -> Admin Assigns Agent -> Agent Resolves -> Admin Verifies ───
    await test("Flow B: Customer enquiry -> Admin assigns agent -> Agent resolves -> Admin sees resolution", async () => {
      const createEnqRes = await api(baseUrl, "POST", "/api/enquiries", {
        token: custAToken,
        body: {
          enquiryType: "PACKAGE_ENQUIRY",
          customerName: custA.name,
          email: custA.email,
          phone: custA.mobile,
          subject: "Custom Honeymoon Itinerary",
          destination: "Kashmir",
          travelers: 2,
          packageId: testPkgId,
          message: "Looking for 5-star houseboat stay in Srinagar.",
        },
      });
      assert.equal(createEnqRes.status, 201);
      const enquiryId = createEnqRes.data.data.id;
      createdEnquiryIds.push(enquiryId);

      // Admin assigns to active agent
      const assignRes = await api(baseUrl, "PATCH", `/api/enquiries/${enquiryId}/assign`, {
        token: adminToken,
        body: { assignedAgentId: agentUser.id, note: "High priority honeymoon lead" },
      });
      assert.equal(assignRes.status, 200);
      assert.equal(assignRes.data.data.status, "ASSIGNED");
      assert.equal(assignRes.data.data.assignedAgentId, agentUser.id);

      // Agent sees assigned enquiry and updates to RESOLVED
      const agentListRes = await api(baseUrl, "GET", "/api/enquiries/assigned", {
        token: agentToken,
      });
      assert.equal(agentListRes.status, 200);
      assert(agentListRes.data.data.some((e: any) => e.id === enquiryId));

      const agentResolveRes = await api(baseUrl, "PATCH", `/api/enquiries/${enquiryId}`, {
        token: agentToken,
        body: {
          status: "RESOLVED",
          resolutionNotes: "Sent custom itinerary quote via email.",
        },
      });
      assert.equal(agentResolveRes.status, 200);
      assert.equal(agentResolveRes.data.data.status, "RESOLVED");

      // Admin verifies resolution & audit history
      const adminGetRes = await api(baseUrl, "GET", `/api/enquiries/${enquiryId}`, {
        token: adminToken,
      });
      assert.equal(adminGetRes.status, 200);
      assert.equal(adminGetRes.data.data.status, "RESOLVED");
      assert(adminGetRes.data.data.history.length >= 3);
    });

    // ─── Wishlist, Newsletter, Profile & Dashboard Stats ───
    await test("Features: Wishlist, Newsletter, Customer Profile Update, and Admin Dashboard Stats", async () => {
      const addWish = await api(baseUrl, "POST", "/api/wishlist", {
        token: custAToken,
        body: { packageId: testPkgId },
      });
      assert.equal(addWish.status, 201);

      const listWish = await api(baseUrl, "GET", "/api/wishlist", { token: custAToken });
      assert.equal(listWish.status, 200);
      assert(listWish.data.data.some((w: any) => w.packageId === testPkgId));

      const delWish = await api(baseUrl, "DELETE", `/api/wishlist/${testPkgId}`, {
        token: custAToken,
      });
      assert.equal(delWish.status, 200);

      createdNewsletterEmail = `news_${RUN_ID}@test.rsholidays.local`;
      const newsRes = await api(baseUrl, "POST", "/api/newsletter/subscribe", {
        body: { email: createdNewsletterEmail },
      });
      assert.equal(newsRes.status, 201);

      const updateMe = await api(baseUrl, "PUT", "/api/auth/me", {
        token: custAToken,
        body: { name: `Customer A Updated ${RUN_ID}` },
      });
      assert.equal(updateMe.status, 200);
      assert.equal(updateMe.data.user.name, `Customer A Updated ${RUN_ID}`);

      const dashStats = await api(baseUrl, "GET", "/api/admin/dashboard/stats", {
        token: adminToken,
      });
      assert.equal(dashStats.status, 200);
      assert.equal(typeof dashStats.data.data.customerBookings.bookedRevenue, "number");
    });

    // ─── Session Revocation Test ───
    await test("Security: Admin terminating user session immediately revokes user's active JWT (401)", async () => {
      const termRes = await api(baseUrl, "POST", `/api/admin/users/${custB.id}/logout`, {
        token: adminToken,
      });
      assert.equal(termRes.status, 200);

      const afterTerm = await api(baseUrl, "GET", "/api/auth/me", { token: custBToken });
      assert.equal(afterTerm.status, 401);
    });

    // ─── CSRF Origin Guard & Generic Forgot Password ───
    await test("Security: CSRF Origin Guard blocks cross-site cookie POST (403) & forgot-password returns generic 200", async () => {
      const csrfBad = await api(baseUrl, "POST", "/api/wishlist", {
        headers: {
          Cookie: `token=${custAToken}`,
          Origin: "https://evil-csrf.example.com",
        },
        body: { packageId: testPkgId },
      });
      assert.equal(csrfBad.status, 403);

      const forgotUnknown = await api(baseUrl, "POST", "/api/auth/forgot-password", {
        body: { email: `nonexistent_${RUN_ID}@test.rsholidays.local` },
      });
      assert.equal(forgotUnknown.status, 200);
      assert.equal(forgotUnknown.data.success, true);
    });
  } finally {
    // Guaranteed cleanup of isolated test records in safe FK order
    if (createdEnquiryIds.length > 0) {
      await prisma.enquiry.deleteMany({ where: { id: { in: createdEnquiryIds } } });
    }
    if (createdCustomerBookingIds.length > 0) {
      await prisma.customerBooking.deleteMany({
        where: { id: { in: createdCustomerBookingIds } },
      });
    }
    if (createdDepartureIds.length > 0) {
      await prisma.booking.deleteMany({ where: { id: { in: createdDepartureIds } } });
    }
    if (createdCouponIds.length > 0) {
      await prisma.discountCoupon.deleteMany({ where: { id: { in: createdCouponIds } } });
    }
    if (createdPackageIds.length > 0) {
      await prisma.allPackages.deleteMany({ where: { id: { in: createdPackageIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (createdNewsletterEmail) {
      await prisma.newsletterSubscriber.deleteMany({
        where: { email: createdNewsletterEmail },
      });
    }

    await prisma.$disconnect();
    server.close();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSummary: ${passed}/${results.length} passed, ${failed} failed.\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal test runner error:", err);
  process.exit(1);
});
