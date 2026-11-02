import { prisma } from "../database/prisma";

async function seedData() {
  console.log("Seeding real packages & bookings into database...");

  const packagesData = [
    {
      packageName: "Manali-Leh-Srinagar Circuit",
      state: "Himachal Pradesh & Ladakh",
      country: "India",
      fromPlace: "Delhi",
      toPlace: "Leh Ladakh",
      totalDays: 8,
      totalNights: 7,
      activities: "High altitude passes, Monastery visits, Pangong Tso camping",
      ratings: 4.8,
      prices: 28999,
      overview: "An epic road trip covering Rohtang, Khardung La, Pangong Lake, and Nubra Valley.",
      itenaries: "Day 1: Delhi to Manali. Day 2: Jispa stay. Day 3: Sarchu & Leh. Day 4: Nubra Valley. Day 5: Pangong Tso.",
      inclusions: "Hotels & Swiss Tents, Breakfast & Dinner, Royal Enfield / SUV transfer, Oxygen cylinder",
      exclusions: "Lunch, personal expenses, bike fuel (if rental), permits fee",
      otherInfo: "Acclimatization day required in Leh.",
      importantDetails: "Warm thermals, gloves, valid driving license (for riders).",
      isLuxury: false,
      isDomestic: true,
      isDevine: false,
      isRomantic: false,
      isHeritage: true,
      isActive: true,
    },
    {
      packageName: "Bali Romantic Beach & Villa Escape",
      state: "Bali",
      country: "Indonesia",
      fromPlace: "Mumbai",
      toPlace: "Denpasar, Bali",
      totalDays: 7,
      totalNights: 6,
      activities: "Floating breakfast, Nusa Penida tour, Sunset dinner cruise",
      ratings: 4.9,
      prices: 48999,
      overview: "Experience tropical paradise with private pool villa, cliffside views at Uluwatu, and crystal clear beaches.",
      itenaries: "Day 1: Arrival & Villa check-in. Day 2: Ubud tour & swing. Day 3: Nusa Penida day trip. Day 4: Uluwatu & Kecak dance.",
      inclusions: "5-star Villa with Private Pool, Daily Breakfast, Inter-island speedboat, Private AC cab",
      exclusions: "International flights, Visa on Arrival fee, Water sports fees",
      otherInfo: "Passport must have at least 6 months validity.",
      importantDetails: "Flight tickets should be booked at least 15 days in advance.",
      isLuxury: true,
      isDomestic: false,
      isDevine: false,
      isRomantic: true,
      isHeritage: false,
      isActive: true,
    },
    {
      packageName: "Kashi Vishwanath & Ayodhya Ram Mandir",
      state: "Uttar Pradesh",
      country: "India",
      fromPlace: "Varanasi",
      toPlace: "Ayodhya & Prayagraj",
      totalDays: 4,
      totalNights: 3,
      activities: "Ganga Aarti, Kashi Vishwanath Darshan, Ram Mandir Darshan, Triveni Sangam",
      ratings: 4.9,
      prices: 14500,
      overview: "A deeply spiritual tour touching Varanasi's ghats, Sarnath, Sangam in Prayagraj, and the grand Ram Janmabhoomi temple.",
      itenaries: "Day 1: Varanasi arrival & evening Ganga Aarti. Day 2: Kashi Vishwanath temple & Sarnath. Day 3: Prayagraj Sangam snan & Ayodhya. Day 4: Ayodhya Darshan & departure.",
      inclusions: "3-star AC Hotel stay, All vegetarian meals, Dedicated AC tempo traveler, VIP Darshan guidance",
      exclusions: "Temple donation receipts, Boating on Ganga, Personal expenses",
      otherInfo: "Modest attire recommended for temple visits.",
      importantDetails: "Aadhaar Card or Government Photo ID mandatory for security checkpoints.",
      isLuxury: false,
      isDomestic: true,
      isDevine: true,
      isRomantic: false,
      isHeritage: false,
      isActive: true,
    },
    {
      packageName: "Royal Rajasthan Palaces & Desert Safari",
      state: "Rajasthan",
      country: "India",
      fromPlace: "Jaipur",
      toPlace: "Jodhpur & Jaisalmer",
      totalDays: 6,
      totalNights: 5,
      activities: "Amer Fort, Desert dune bashing, Camel safari, Rajasthani folk dance",
      ratings: 4.7,
      prices: 22999,
      overview: "Step back into royal history with majestic forts, colorful bazaars, and golden sand dunes under the starlit sky.",
      itenaries: "Day 1: Jaipur City Palace & Hawa Mahal. Day 2: Amer Fort & Jodhpur drive. Day 3: Mehrangarh Fort. Day 4: Jaisalmer Sam Sand Dunes camping. Day 5: Desert safari & cultural night.",
      inclusions: "Heritage Haveli stay, Desert Swiss Camp stay, Buffet breakfast & dinner, AC tourist cab",
      exclusions: "Monument entry camera tickets, Dune buggy rides",
      otherInfo: "Carry sunglasses, sunblock, and light jackets for desert evenings.",
      importantDetails: "Standard check-in 1:00 PM.",
      isLuxury: false,
      isDomestic: true,
      isDevine: false,
      isRomantic: false,
      isHeritage: true,
      isActive: true,
    },
    {
      packageName: "Kerala Serenity Backwaters & Munnar Hills",
      state: "Kerala",
      country: "India",
      fromPlace: "Cochin",
      toPlace: "Munnar & Alleppey",
      totalDays: 5,
      totalNights: 4,
      activities: "Tea garden tour, Houseboat cruise on backwaters, Kathakali show",
      ratings: 4.8,
      prices: 18999,
      overview: "Breathe in tea-scented mountain air in Munnar and drift along serene palm-fringed backwaters on a private houseboat.",
      itenaries: "Day 1: Cochin to Munnar scenic drive with Cheeyappara waterfalls. Day 2: Eravikulam National park & tea museum. Day 3: Thekkady spice plantation. Day 4: Alleppey houseboat cruise.",
      inclusions: "Premium Hill resort stay, Private AC Houseboat stay with all 3 meals, AC Sedan transfer",
      exclusions: "Spice plantation tickets, Elephant rides, Flight/Train fare",
      otherInfo: "Houseboat AC operates from 9:00 PM to 6:00 AM in standard package.",
      importantDetails: "Carry light woolens for Munnar.",
      isLuxury: false,
      isDomestic: true,
      isDevine: false,
      isRomantic: true,
      isHeritage: false,
      isActive: true,
    },
    {
      packageName: "Dubai Special Luxury Skyline & Desert Safari",
      state: "Dubai",
      country: "United Arab Emirates",
      fromPlace: "Delhi",
      toPlace: "Dubai, UAE",
      totalDays: 5,
      totalNights: 4,
      activities: "Burj Khalifa 124th floor, Desert 4x4 Safari, Marina Dhow cruise dinner",
      ratings: 4.9,
      prices: 39999,
      overview: "Experience futuristic architecture, luxury mega-malls, adrenaline-pumping desert dunes, and Arabian night dinner.",
      itenaries: "Day 1: Arrival & Marina Dhow cruise. Day 2: Dubai half-day city tour & Burj Khalifa. Day 3: Desert safari with BBQ dinner & belly dance. Day 4: Dubai Mall & Miracle Garden. Day 5: Departure.",
      inclusions: "4-star Hotel near Metro, Daily Breakfast, Desert safari with buffet dinner, Burj Khalifa non-peak tickets",
      exclusions: "Tourism Dirham fee paid at hotel, UAE Tourist Visa, Flights",
      otherInfo: "Alcohol not served during dry days as per UAE government guidelines.",
      importantDetails: "Passport copy required 7 days prior for visa processing.",
      isLuxury: true,
      isDomestic: false,
      isDevine: false,
      isRomantic: false,
      isHeritage: false,
      isActive: true,
    },
  ];

  for (const pkg of packagesData) {
    const existing = await prisma.allPackages.findFirst({
      where: { packageName: pkg.packageName },
    });

    let savedPkg;
    if (existing) {
      savedPkg = existing;
    } else {
      savedPkg = await prisma.allPackages.create({ data: pkg });
      console.log(`Created package: ${savedPkg.packageName} (ID: ${savedPkg.id})`);
    }

    // Check if booking departure exists for this package
    const existingBooking = await prisma.booking.findFirst({
      where: { packageId: savedPkg.id },
    });

    if (!existingBooking) {
      const now = new Date();
      const depDate = new Date(now.getTime() + (Math.floor(Math.random() * 10) + 3) * 24 * 60 * 60 * 1000);
      const arrDate = new Date(depDate.getTime() + savedPkg.totalDays * 24 * 60 * 60 * 1000);

      const booking = await prisma.booking.create({
        data: {
          packageId: savedPkg.id,
          departureTime: depDate,
          departurePlace: `${savedPkg.fromPlace} Central Hub`,
          arrivalTime: arrDate,
          arrivalPlace: `${savedPkg.toPlace} Main Station`,
          captianName: (["Captain Rajesh Sharma", "Captain Vikram Rathore", "Captain Amit Verma", "Captain Sunil Chhetri"][Math.floor(Math.random() * 4)]) || "Captain Rajesh Sharma",
          vehicleNumber: `HR-26-BR-${Math.floor(Math.random() * 9000 + 1000)}`,
          vehicleName: "Force Urbania Luxury (16-Seater)",
          totalSeats: 16,
          bookedSeats: Math.floor(Math.random() * 12) + 2,
          isWeekendTrip: savedPkg.totalDays <= 4,
          isLastMinute: savedPkg.prices < 25000,
          status: "OPEN",
          tripPrice: savedPkg.prices,
        },
      });
      console.log(`Created booking departure for package ${savedPkg.packageName}: ID ${booking.id}`);
    }
  }

  console.log("✅ Seed completed successfully!");
}

seedData()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
