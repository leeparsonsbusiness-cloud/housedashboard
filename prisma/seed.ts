import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Bohemian Oasis Lodge Co-Living Database...");

  // Clean existing tables
  await prisma.mgmtReminder.deleteMany();
  await prisma.urgentAlert.deleteMany();
  await prisma.maintenanceTicket.deleteMany();
  await prisma.paymentTransaction.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.room.deleteMany();
  await prisma.property.deleteMany();

  const currentMonth = "2026-08";

  // 1. Create Property 1: VICTORY Valley Lodge (6 Rooms Total)
  const prop1 = await prisma.property.create({
    data: {
      name: "VICTORY Valley Lodge",
      address: "11420 Burbank Blvd, Valley Glen / North Hollywood, CA 91601",
      imageUrl: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fit=crop&q=80",
      totalRooms: 6,
    },
  });

  // 2. Create Property 2: WEST's Bohemian USC Mansion (6 Rooms Total)
  const prop2 = await prisma.property.create({
    data: {
      name: "WEST's Bohemian USC Mansion",
      address: "5230 Magnolia Blvd, West Adams / Los Angeles, CA 90018",
      imageUrl: "/properties/west-adams.jpg",
      totalRooms: 6,
    },
  });

  // 3. Fig House (seed image for local/prisma path)
  await prisma.property.create({
    data: {
      name: "Fig House",
      address: "Los Angeles, CA",
      imageUrl: "/properties/fig-house.jpg",
      totalRooms: 6,
    },
  });

  // Sample Documents generator
  const getMockDocs = (name: string, moveIn: string) => JSON.stringify([
    {
      name: `Month-to-Month Lease Agreement - ${name}.pdf`,
      type: "LEASE_AGREEMENT",
      size: "2.4 MB",
      verified: true,
      uploadDate: moveIn,
      url: "#",
    },
    {
      name: `Government Photo ID (Driver License) - ${name}.pdf`,
      type: "GOVERNMENT_ID",
      size: "1.1 MB",
      verified: true,
      uploadDate: moveIn,
      url: "#",
    },
    {
      name: `Proof of Income & Employer Verification - ${name}.pdf`,
      type: "PROOF_OF_INCOME",
      size: "850 KB",
      verified: true,
      uploadDate: moveIn,
      url: "#",
    },
    {
      name: `Bohemian Oasis Community Rules & Quiet Hours Addendum.pdf`,
      type: "HOUSE_RULES",
      size: "520 KB",
      verified: true,
      uploadDate: moveIn,
      url: "#",
    },
  ]);

  // Victory Valley Lodge Tenants (Room 1 - Room 6)
  const victoryRoomTenants = [
    [
      { name: "Marcus Vance", phone: "(818) 555-0192", email: "m.vance@mediaworks.la", rent: 1150, paid: true },
      { name: "Tyler Brooks", phone: "(818) 555-0189", email: "tbrooks@soundmix.io", rent: 950, paid: true },
      { name: "David K. Chen", phone: "(818) 555-0118", email: "dchen@nohoarts.org", rent: 950, paid: true },
    ],
    [
      { name: "Elena Rostova", phone: "(818) 555-0144", email: "elena.r@animstudio.com", rent: 975, paid: true },
      { name: "Sarah Jenkins", phone: "(818) 555-0231", email: "sjenkins@ucla.edu", rent: 1050, paid: true },
      { name: "Maya Patel", phone: "(818) 555-0320", email: "maya.patel@designla.com", rent: 920, paid: true },
    ],
    [
      { name: "Jordan Reed", phone: "(818) 555-0455", email: "jreed@cinemaworks.com", rent: 1100, paid: true },
      { name: "Aaliyah Washington", phone: "(818) 555-0612", email: "awashington@medla.org", rent: 950, paid: true },
      { name: "Brendan Miller", phone: "(818) 555-0774", email: "bmiller@productionhub.com", rent: 980, paid: true },
      { name: "Chloe Dupont", phone: "(818) 555-0891", email: "cdupont@artscollective.org", rent: 875, paid: true },
    ],
    [
      { name: "Anthony Ricci", phone: "(818) 555-0923", email: "aricci@culinarynoho.com", rent: 1200, paid: false },
      { name: "Hannah Zimmerman", phone: "(818) 555-0133", email: "hzimmerman@musiclab.io", rent: 1025, paid: true },
      { name: "Kevin O'Connor", phone: "(818) 555-0245", email: "koconnor@vfxstudio.la", rent: 1050, paid: true },
    ],
    [
      { name: "Devon James", phone: "(818) 555-0367", email: "djames@freightla.com", rent: 950, paid: true },
      { name: "Rachel Goldberg", phone: "(818) 555-0489", email: "rachel.g@galleryla.org", rent: 975, paid: true },
      { name: "Samuel Ortiz", phone: "(818) 555-0511", email: "sortiz@cityservice.gov", rent: 920, paid: true },
    ],
    [
      { name: "Victoria Sterling", phone: "(818) 555-0633", email: "vsterling@financelab.com", rent: 1150, paid: true },
      { name: "Isaac Smith", phone: "(818) 555-0755", email: "ismith@caltech.edu", rent: 1000, paid: true },
    ],
  ];

  for (let i = 1; i <= 6; i++) {
    const tenantsList = victoryRoomTenants[i - 1] || [];
    const totalRoomRent = tenantsList.reduce((acc, t) => acc + t.rent, 0) || 2000;

    const room = await prisma.room.create({
      data: {
        propertyId: prop1.id,
        roomNumber: `Room ${i}`,
        monthlyRent: totalRoomRent,
        status: i === 6 ? "NOTICE_GIVEN" : "OCCUPIED",
      },
    });

    for (const tInfo of tenantsList) {
      const tenant = await prisma.tenant.create({
        data: {
          roomId: room.id,
          name: tInfo.name,
          phone: tInfo.phone,
          email: tInfo.email,
          moveInDate: new Date("2025-10-01"),
          status: "ACTIVE",
          emergencyContact: `Family Contact: (${tInfo.phone.slice(0, 5)} 555-0199)`,
          documents: getMockDocs(tInfo.name, "2025-10-01"),
          notes: "Active resident at Bohemian Oasis Victory Lodge.",
        },
      });

      await prisma.paymentTransaction.create({
        data: {
          tenantId: tenant.id,
          propertyId: prop1.id,
          rawSenderName: tInfo.name,
          amount: tInfo.rent,
          paymentMethod: "ZELLE",
          status: tInfo.paid ? "PAID" : "NOT_PAID",
          month: currentMonth,
          rawEmailSnippet: tInfo.paid
            ? `Payment verified: $${tInfo.rent}.00 received via Zelle from ${tInfo.name}.`
            : `Pending rent for August 2026: $${tInfo.rent}.00.`,
        },
      });
    }
  }

  // West Adams USC Mansion Tenants (Room 1 - Room 6)
  const westAdamsRoomTenants = [
    [
      { name: "Zachary Thorne", phone: "(818) 555-1102", email: "zthorne@filmedit.la", rent: 1200, paid: true },
      { name: "Brooke Adams", phone: "(818) 555-1144", email: "badams@studiomedia.com", rent: 1050, paid: true },
      { name: "Carlos Mendoza", phone: "(818) 555-1118", email: "cmendoza@postpro.net", rent: 1050, paid: true },
    ],
    [
      { name: "Danielle Wright", phone: "(818) 555-1231", email: "dwright@theaterarts.org", rent: 980, paid: true },
      { name: "Ethan Walker", phone: "(818) 555-1189", email: "ewalker@digitalcraft.io", rent: 980, paid: false },
      { name: "Fiona Gallagher", phone: "(818) 555-1320", email: "fiona.g@nonprofitla.org", rent: 1250, paid: true },
    ],
    [
      { name: "Gabriel Santos", phone: "(818) 555-1455", email: "gsantos@biotech.la", rent: 920, paid: true },
      { name: "Haley Morgan", phone: "(818) 555-1612", email: "hmorgan@urbanplan.gov", rent: 920, paid: true },
      { name: "Ian MacLeod", phone: "(818) 555-1774", email: "imacleod@distribtech.com", rent: 1100, paid: false },
    ],
    [
      { name: "Jessica Liu", phone: "(818) 555-1891", email: "jliu@medresearch.edu", rent: 900, paid: true },
      { name: "Kyle Henderson", phone: "(818) 555-1923", email: "khenderson@automotivela.com", rent: 1250, paid: true },
      { name: "Lauren Diaz", phone: "(818) 555-1133", email: "ldiaz@publichealth.org", rent: 1075, paid: true },
    ],
    [
      { name: "Mason Cooper", phone: "(818) 555-1245", email: "mcooper@finadvisors.net", rent: 1075, paid: true },
      { name: "Nadia Belov", phone: "(818) 555-1367", email: "nbelov@dancestudiola.org", rent: 990, paid: true },
      { name: "Oliver Grant", phone: "(818) 555-1489", email: "ogrant@renewables.io", rent: 1150, paid: true },
    ],
    [
      { name: "Sophia Martinez", phone: "(818) 555-1877", email: "smartinez@voiceover.la", rent: 1250, status: "NOTICE_GIVEN", paid: true },
      { name: "Thomas Vance", phone: "(818) 555-1999", email: "tvance@studioprod.la", rent: 1100, paid: true },
    ],
  ];

  for (let i = 1; i <= 6; i++) {
    const tenantsList = westAdamsRoomTenants[i - 1] || [];
    const totalRoomRent = tenantsList.reduce((acc, t) => acc + t.rent, 0) || 2200;
    const hasNotice = tenantsList.some((t: any) => t.status === "NOTICE_GIVEN");

    const room = await prisma.room.create({
      data: {
        propertyId: prop2.id,
        roomNumber: `Room ${i}`,
        monthlyRent: totalRoomRent,
        status: hasNotice ? "NOTICE_GIVEN" : "OCCUPIED",
      },
    });

    for (const tInfo of tenantsList) {
      const isNotice = (tInfo as any).status === "NOTICE_GIVEN";
      const tenant = await prisma.tenant.create({
        data: {
          roomId: room.id,
          name: tInfo.name,
          phone: tInfo.phone,
          email: tInfo.email,
          moveInDate: new Date("2026-01-15"),
          moveOutDate: isNotice ? new Date("2026-09-01") : null,
          status: isNotice ? "NOTICE_GIVEN" : "ACTIVE",
          emergencyContact: `Contact: (${tInfo.phone.slice(0, 5)} 555-0911)`,
          documents: getMockDocs(tInfo.name, "2026-01-15"),
          notes: isNotice ? "Vacating Sept 1st for relocation." : "All-inclusive suite resident.",
        },
      });

      await prisma.paymentTransaction.create({
        data: {
          tenantId: tenant.id,
          propertyId: prop2.id,
          rawSenderName: tInfo.name,
          amount: tInfo.rent,
          paymentMethod: "ZELLE",
          status: tInfo.paid ? "PAID" : "NOT_PAID",
          month: currentMonth,
          rawEmailSnippet: tInfo.paid
            ? `Payment verified: $${tInfo.rent}.00 received via Zelle from ${tInfo.name}.`
            : `Pending rent for August 2026: $${tInfo.rent}.00.`,
        },
      });
    }
  }

  // 3. Maintenance Tickets (Submitted by Manager Lee)
  const ticket1 = await prisma.maintenanceTicket.create({
    data: {
      propertyId: prop1.id,
      roomNumber: "Room 1",
      title: "Main Line Water Valve Pressure Leak",
      description: "Water valve leak near laundry room water heater. Emergency shut-off verified.",
      category: "PLUMBING",
      urgency: "P1_URGENT",
      status: "OPEN",
      submittedBy: "MANAGER",
    },
  });

  const ticket2 = await prisma.maintenanceTicket.create({
    data: {
      propertyId: prop2.id,
      roomNumber: "Room 4",
      title: "HVAC Zone 2 Condenser Fan Stalled",
      description: "Upstairs AC cooling fan locked up. Service technician requested.",
      category: "ELECTRICAL",
      urgency: "P1_URGENT",
      status: "OPEN",
      submittedBy: "MANAGER",
    },
  });

  // 4. Urgent Alerts
  await prisma.urgentAlert.create({
    data: {
      propertyId: prop1.id,
      title: "P1 Urgent Maintenance: Basement Water Valve Leak",
      message: "VICTORY Valley Lodge — Active water leak reported in laundry room. Submitted by Manager Lee.",
      type: "MAINTENANCE_P1",
      referenceId: ticket1.id,
      isDismissed: false,
    },
  });

  await prisma.urgentAlert.create({
    data: {
      propertyId: prop2.id,
      title: "P1 Urgent Maintenance: HVAC Zone 2 Stalled",
      message: "WEST's Bohemian USC Mansion — AC compressor locked. Submitted by Manager Lee.",
      type: "MAINTENANCE_P1",
      referenceId: ticket2.id,
      isDismissed: false,
    },
  });

  // 5. MGMT Reminders (Set by Owner to auto-send weekly to Lee)
  await prisma.mgmtReminder.create({
    data: {
      title: "Weekly Deep Clean & Kitchen Supply Audit",
      description: "Inspect common kitchens, restock paper towels, dish soap, and verify spice rack organization.",
      frequency: "WEEKLY",
      dayOfWeek: "MONDAY",
      targetEmail: "leeparsonsbusiness@gmail.com",
      isActive: true,
    },
  });

  await prisma.mgmtReminder.create({
    data: {
      title: "Keyless Door Lock Batteries & Wi-Fi Check",
      description: "Verify electronic deadbolt battery levels for all 6 rooms and test common area high-speed router.",
      frequency: "WEEKLY",
      dayOfWeek: "WEDNESDAY",
      targetEmail: "leeparsonsbusiness@gmail.com",
      isActive: true,
    },
  });

  await prisma.mgmtReminder.create({
    data: {
      title: "Trash & Recycling Bin Curbside Staging",
      description: "Stage large bins curbside on Tuesday evening and return to enclosure Wednesday morning.",
      frequency: "WEEKLY",
      dayOfWeek: "TUESDAY",
      targetEmail: "leeparsonsbusiness@gmail.com",
      isActive: true,
    },
  });

  await prisma.mgmtReminder.create({
    data: {
      title: "Monthly AC Air Filter & Gazebo Inspection",
      description: "Replace HVAC return air filters and inspect outdoor gazebos and recording studio soundproofing.",
      frequency: "MONTHLY",
      dayOfWeek: "FRIDAY",
      targetEmail: "leeparsonsbusiness@gmail.com",
      isActive: true,
    },
  });

  // 6. Pipeline Leads
  await prisma.lead.create({
    data: {
      propertyId: prop1.id,
      name: "Samantha Wright",
      phone: "(818) 555-9011",
      email: "swright.research@usc.edu",
      source: "SPAREROOM",
      status: "TOUR_SCHEDULED",
      initialMessage: "Inquiring about private room co-living at Victory Valley Lodge.",
      osintStatus: "CLEAR",
      osintDossier: JSON.stringify({
        carrier: "Verizon Wireless (Mobile)",
        isVoip: false,
        nsopwStatus: "CLEAR",
        courtStatus: "CLEAR",
        riskScore: 10,
        riskLevel: "LOW",
        recommendation: "Approved for walkthrough tour.",
      }),
      autoReplySent: true,
      monthBatch: currentMonth,
    },
  });

  await prisma.lead.create({
    data: {
      propertyId: prop2.id,
      name: "Morgan Vance",
      phone: "(818) 555-9012",
      email: "morgan.v@nursingla.org",
      source: "AIRBNB",
      status: "RUNNING_BACKGROUND_CHECK",
      initialMessage: "Travel nurse inquiring about West Adams USC Mansion suite.",
      osintStatus: "CLEAR",
      osintDossier: JSON.stringify({
        carrier: "AT&T Mobility (Mobile)",
        isVoip: false,
        nsopwStatus: "CLEAR",
        courtStatus: "CLEAR",
        riskScore: 18,
        riskLevel: "LOW",
        recommendation: "Background check in progress.",
      }),
      autoReplySent: true,
      monthBatch: currentMonth,
    },
  });

  console.log("🎉 Bohemian Oasis Lodge database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
