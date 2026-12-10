"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../database/prisma");
const BASE_URL = "http://localhost:3000";
let passedCount = 0;
let failedCount = 0;
function assert(condition, testName, detail) {
    if (condition) {
        console.log(`[PASS] ${testName}`);
        passedCount++;
    }
    else {
        console.error(`[FAIL] ${testName}`, detail || "");
        failedCount++;
    }
}
async function runTestSuite() {
    console.log("==================================================");
    console.log("STARTING SIGNUP, VERIFY-EMAIL & LOGIN TEST SUITE");
    console.log("==================================================\n");
    const timestamp = Date.now();
    const testUserEmail = `user_${timestamp}@example.com`;
    const testUserMobile = `+1${String(timestamp).slice(-10)}`;
    const testPassword = "Password@123";
    // Clean up any test users if leftover
    await prisma_1.prisma.verificationToken.deleteMany({});
    await prisma_1.prisma.user.deleteMany({
        where: {
            email: {
                in: [
                    testUserEmail,
                    `agent_${timestamp}@example.com`,
                    `dup_${timestamp}@example.com`,
                ],
            },
        },
    });
    // ------------------------------------------------------------------------
    // TEST 1: Regular User Signup (role != AGENT)
    // ------------------------------------------------------------------------
    console.log("--- 1. Testing Regular User Signup ---");
    const signupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "John Doe",
            email: testUserEmail,
            mobile: testUserMobile,
            password: testPassword,
            role: "USER",
        }),
    });
    const signupData = await signupRes.json();
    assert(signupRes.status === 201, "User signup returns 201 Created", signupData);
    assert(signupData.data.role === "USER", "User role is 'USER'");
    assert(signupData.data.isEmailVerified === false, "User isEmailVerified is false");
    assert(signupData.data.accountStatus === "PENDING_VERIFICATION", "Status is PENDING_VERIFICATION");
    const userInDb = await prisma_1.prisma.user.findUnique({ where: { email: testUserEmail } });
    assert(!!userInDb, "User persisted in database");
    // Check token created for regular user
    const tokenInDb = await prisma_1.prisma.verificationToken.findFirst({ where: { userId: userInDb.id } });
    assert(!!tokenInDb, "Verification token created in DB for regular user");
    assert(!!tokenInDb?.tokenHash, "Token has valid token string in DB");
    // ------------------------------------------------------------------------
    // TEST 2: Login Before Verification Fails
    // ------------------------------------------------------------------------
    console.log("\n--- 2. Testing Login Before Verification ---");
    const unverifiedLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: testUserEmail,
            password: testPassword,
        }),
    });
    const unverifiedLoginData = await unverifiedLoginRes.json();
    assert(unverifiedLoginRes.status === 403, "Unverified user login returns 403 Forbidden", unverifiedLoginData);
    assert(unverifiedLoginData.message.includes("verify your email"), "Correct 403 message for unverified email");
    // ------------------------------------------------------------------------
    // TEST 3: Duplicate Email / Mobile Signup Rejection
    // ------------------------------------------------------------------------
    console.log("\n--- 3. Testing Duplicate Email / Mobile Rejection ---");
    const dupEmailRes = await fetch(`${BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Duplicate Email",
            email: testUserEmail,
            mobile: `+2${String(timestamp).slice(-10)}`,
            password: testPassword,
        }),
    });
    assert(dupEmailRes.status === 409, "Duplicate email returns 409 Conflict");
    const dupMobileRes = await fetch(`${BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Duplicate Mobile",
            email: `other_${timestamp}@example.com`,
            mobile: testUserMobile,
            password: testPassword,
        }),
    });
    assert(dupMobileRes.status === 409, "Duplicate mobile returns 409 Conflict");
    // ------------------------------------------------------------------------
    // TEST 4: Agent Signup (role == AGENT)
    // ------------------------------------------------------------------------
    console.log("\n--- 4. Testing Agent Signup ---");
    const agentEmail = `agent_${timestamp}@example.com`;
    const agentMobile = `+3${String(timestamp).slice(-10)}`;
    const agentSignupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Agent Alice",
            email: agentEmail,
            mobile: agentMobile,
            password: testPassword,
            role: "AGENT",
        }),
    });
    const agentSignupData = await agentSignupRes.json();
    assert(agentSignupRes.status === 201, "Agent signup returns 201 Created", agentSignupData);
    assert(agentSignupData.data.role === "AGENT", "Agent assigned role 'AGENT'");
    assert(agentSignupData.data.accountStatus === "PENDING_APPROVAL", "Agent status is 'PENDING_APPROVAL'");
    const agentInDb = await prisma_1.prisma.user.findUnique({ where: { email: agentEmail } });
    const agentTokens = await prisma_1.prisma.verificationToken.findMany({ where: { userId: agentInDb.id } });
    assert(agentTokens.length === 0, "No verification token created for Agent (as required)");
    // ------------------------------------------------------------------------
    // TEST 5: Verify Email via req.body token
    // ------------------------------------------------------------------------
    console.log("\n--- 5. Testing Email Verification via req.body ---");
    const rawToken = tokenInDb.tokenHash;
    const verifyRes = await fetch(`${BASE_URL}/api/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: rawToken }),
    });
    const verifyData = await verifyRes.json();
    assert(verifyRes.status === 200, "POST /verify-email returns 200 OK", verifyData);
    assert(verifyData.message.includes("verified"), "Success message returned upon email verification");
    const verifiedUserInDb = await prisma_1.prisma.user.findUnique({ where: { id: userInDb.id } });
    assert(verifiedUserInDb?.isEmailVerified === true, "User isEmailVerified updated to true");
    assert(verifiedUserInDb?.accountStatus === "ACTIVE", "User accountStatus updated to ACTIVE");
    const usedTokenInDb = await prisma_1.prisma.verificationToken.findUnique({ where: { id: tokenInDb.id } });
    assert(!!usedTokenInDb?.usedAt, "Token marked as used (usedAt set)");
    // ------------------------------------------------------------------------
    // TEST 6: Login API with Cookies & Token
    // ------------------------------------------------------------------------
    console.log("\n--- 6. Testing Login API with Cookies & Credentials ---");
    // Invalid password
    const wrongPasswordRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testUserEmail, password: "WrongPassword@999" }),
    });
    assert(wrongPasswordRes.status === 401, "Invalid password returns 401 Unauthorized");
    // Invalid email
    const wrongEmailRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "doesnotexist@example.com", password: testPassword }),
    });
    assert(wrongEmailRes.status === 401, "Non-existent user email returns 401 Unauthorized");
    // Successful login
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testUserEmail, password: testPassword }),
    });
    const loginData = await loginRes.json();
    const setCookieHeader = loginRes.headers.get("set-cookie");
    assert(loginRes.status === 200, "Verified user login returns 200 OK", loginData);
    assert(!!loginData.token, "JWT token returned in login response body");
    assert(loginData.user.email === testUserEmail, "User object returned in login response");
    assert(!!setCookieHeader && setCookieHeader.includes("token="), "HttpOnly cookie 'token' set in response headers");
    // ------------------------------------------------------------------------
    // TEST 7: Verify Email Token Re-use & Invalid Token Protection
    // ------------------------------------------------------------------------
    console.log("\n--- 7. Testing Token Re-use & Invalid Token Protection ---");
    const reUsedRes = await fetch(`${BASE_URL}/api/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: rawToken }),
    });
    assert(reUsedRes.status === 400, "Re-using verification token returns 400 Bad Request");
    // ------------------------------------------------------------------------
    // TEST 8: Package CRUD Operations
    // ------------------------------------------------------------------------
    console.log("\n--- 8. Testing Package CRUD APIs ---");
    // A. Create Package (POST /api/packages)
    const newPackagePayload = {
        packageName: "Splendid Himachal Tour",
        totalDays: 5,
        totalNights: 4,
        fromPlace: "Delhi",
        toPlace: "Manali",
        departureTime: new Date(Date.now() + 86400000).toISOString(),
        arrivalTime: new Date(Date.now() + 86400000 * 5).toISOString(),
        totalDuration: "5 Days / 4 Nights",
        includedInPackage: "Hotel, Breakfast, Sightseeing",
        packageDescription: "Breathtaking experience across Himachal Pradesh",
        activities: "Paragliding, River Rafting, Trekking",
        packageHighlights: "Solang Valley, Rohtang Pass, Mall Road",
        itenary: "Day 1: Arrival, Day 2: Solang Valley...",
        inclusions: "Stay, Meals, Transfers",
        exclusions: "Personal expenses, Airfare",
        price: 15999,
        ratings: 4.8,
        importantDetails: "Carry valid ID proof and warm clothes",
        totalSeats: 30,
        occupiedSeats: 5,
        packageVideo: "https://example.com/himachal.mp4",
        isActive: true,
    };
    const createPkgRes = await fetch(`${BASE_URL}/api/packages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPackagePayload),
    });
    const createPkgData = await createPkgRes.json();
    assert(createPkgRes.status === 201, "POST /api/packages returns 201 Created", createPkgData);
    assert(createPkgData.data?.packageName === "Splendid Himachal Tour", "Package name matches payload");
    assert(createPkgData.data?.availableSeats === 25, "Available seats automatically calculated (30 - 5 = 25)");
    const createdPkgId = createPkgData.data?.id;
    // B. Get All Packages (GET /api/packages)
    const getAllPkgRes = await fetch(`${BASE_URL}/api/packages?search=Himachal&page=1&limit=10`);
    const getAllPkgData = await getAllPkgRes.json();
    assert(getAllPkgRes.status === 200, "GET /api/packages returns 200 OK", getAllPkgData);
    assert(Array.isArray(getAllPkgData.data), "GET /api/packages returns packages array");
    assert(getAllPkgData.data.some((p) => p.id === createdPkgId), "Created package found in list");
    assert(getAllPkgData.pagination?.total >= 1, "Pagination total count is accurate");
    // C. Get Package By ID (GET /api/packages/:id)
    const getSinglePkgRes = await fetch(`${BASE_URL}/api/packages/${createdPkgId}`);
    const getSinglePkgData = await getSinglePkgRes.json();
    assert(getSinglePkgRes.status === 200, "GET /api/packages/:id returns 200 OK", getSinglePkgData);
    assert(getSinglePkgData.data?.id === createdPkgId, "Returned package ID matches requested ID");
    assert(getSinglePkgData.data?.price === 15999, "Returned package price matches");
    // D. Update Package By ID (PUT /api/packages/:id)
    const updatePkgPayload = {
        price: 17999,
        occupiedSeats: 10,
        packageHighlights: "Updated: Solang Valley, Rohtang Pass, Kasol",
    };
    const updatePkgRes = await fetch(`${BASE_URL}/api/packages/${createdPkgId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePkgPayload),
    });
    const updatePkgData = await updatePkgRes.json();
    assert(updatePkgRes.status === 200, "PUT /api/packages/:id returns 200 OK", updatePkgData);
    assert(updatePkgData.data?.price === 17999, "Package price successfully updated to 17999");
    assert(updatePkgData.data?.occupiedSeats === 10, "Occupied seats updated to 10");
    assert(updatePkgData.data?.availableSeats === 20, "Available seats recalculated to 20 (30 - 10)");
    // E. Delete Package By ID (DELETE /api/packages/:id)
    const deletePkgRes = await fetch(`${BASE_URL}/api/packages/${createdPkgId}`, {
        method: "DELETE",
    });
    const deletePkgData = await deletePkgRes.json();
    assert(deletePkgRes.status === 200, "DELETE /api/packages/:id returns 200 OK", deletePkgData);
    // F. Verify Package Not Found after Deletion
    const getDeletedPkgRes = await fetch(`${BASE_URL}/api/packages/${createdPkgId}`);
    assert(getDeletedPkgRes.status === 404, "GET /api/packages/:id after delete returns 404 Not Found");
    // G. Test Validation Error on Invalid Creation Payload
    const invalidPkgRes = await fetch(`${BASE_URL}/api/packages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageName: "" }), // missing required fields
    });
    assert(invalidPkgRes.status === 400, "Invalid POST /api/packages payload returns 400 Bad Request");
    console.log("\n==================================================");
    console.log(`TEST RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log("==================================================");
    if (failedCount > 0) {
        process.exit(1);
    }
}
runTestSuite()
    .catch((e) => {
    console.error("Test execution error:", e);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
});
//# sourceMappingURL=test-suite.js.map