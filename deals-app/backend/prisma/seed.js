const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const merchants = [
  {
    businessName: 'Casa Nica',
    slug: 'casa-nica',
    category: 'DINING',
    address: '3302 Woodroffe Ave, Nepean, ON K2J 4G3',
    postalCode: 'K2J 4G3',
    lat: 45.2741,
    lng: -75.7449,
    contactEmail: 'info@casanica.ca',
    phone: '613-555-0101',
    photos: [],
    hours: { mon: null, tue: { open: '11:00', close: '22:00' }, wed: { open: '11:00', close: '22:00' }, thu: { open: '11:00', close: '22:00' }, fri: { open: '11:00', close: '23:00' }, sat: { open: '10:00', close: '23:00' }, sun: { open: '10:00', close: '21:00' } },
    deal: { headline: '25% Off Your Entire Bill', type: 'PERCENTAGE_OFF', description: 'Enjoy 25% off your entire food bill at Casa Nica. Perfect for family dinners!', terms: ['Dine-in only', 'Minimum 2 people', 'Not valid with other offers', 'Gratuity on pre-discount amount'], estimatedSavings: 18, redemptionLimit: 2 }
  },
  {
    businessName: 'Oz Café',
    slug: 'oz-cafe',
    category: 'CAFE_BRUNCH',
    address: '334 Richmond Rd, Ottawa, ON K2A 0E8',
    postalCode: 'K2A 0E8',
    lat: 45.3926,
    lng: -75.7418,
    contactEmail: 'hello@ozcafe.ca',
    phone: '613-555-0102',
    photos: [],
    hours: { mon: { open: '08:00', close: '16:00' }, tue: { open: '08:00', close: '16:00' }, wed: { open: '08:00', close: '16:00' }, thu: { open: '08:00', close: '16:00' }, fri: { open: '08:00', close: '16:00' }, sat: { open: '09:00', close: '17:00' }, sun: { open: '09:00', close: '17:00' } },
    deal: { headline: 'BOGO on Any Brunch Entrée', type: 'BOGO', description: 'Buy one brunch entrée and get one free! Great way to bring a friend.', terms: ['Dine-in only', 'Valid on brunch entrées only', 'Lower-priced item is free', 'Not valid on weekends'], estimatedSavings: 16, redemptionLimit: 2 }
  },
  {
    businessName: 'The Beirut House',
    slug: 'the-beirut-house',
    category: 'DINING',
    address: '215 Somerset St W, Ottawa, ON K2P 0J2',
    postalCode: 'K2P 0J2',
    lat: 45.4149,
    lng: -75.6957,
    contactEmail: 'contact@beiruthouse.ca',
    phone: '613-555-0103',
    photos: [],
    hours: { mon: null, tue: { open: '11:30', close: '22:00' }, wed: { open: '11:30', close: '22:00' }, thu: { open: '11:30', close: '22:00' }, fri: { open: '11:30', close: '23:00' }, sat: { open: '12:00', close: '23:00' }, sun: { open: '12:00', close: '21:00' } },
    deal: { headline: 'Free Mezze Platter with $50+ Spend', type: 'FREE_ITEM', description: 'Spend $50 or more and receive a complimentary mezze platter for the table.', terms: ['Dine-in only', 'Minimum $50 spend before taxes', 'One mezze platter per table', 'Not valid on holidays'], estimatedSavings: 24, redemptionLimit: 2 }
  },
  {
    businessName: 'Ritual Wellness',
    slug: 'ritual-wellness',
    category: 'WELLNESS',
    address: '793 Bank St, Ottawa, ON K1S 3V5',
    postalCode: 'K1S 3V5',
    lat: 45.4006,
    lng: -75.6892,
    contactEmail: 'book@ritualwellness.ca',
    phone: '613-555-0104',
    photos: [],
    hours: { mon: { open: '10:00', close: '20:00' }, tue: { open: '10:00', close: '20:00' }, wed: { open: '10:00', close: '20:00' }, thu: { open: '10:00', close: '20:00' }, fri: { open: '10:00', close: '20:00' }, sat: { open: '09:00', close: '18:00' }, sun: null },
    deal: { headline: '30% Off Your First Massage', type: 'PERCENTAGE_OFF', description: 'New clients get 30% off any massage service. 60 or 90 minutes available.', terms: ['New clients only', 'Appointment required', 'Not valid on spa packages'], estimatedSavings: 30, redemptionLimit: 1 }
  },
  {
    businessName: 'Kanata Grill House',
    slug: 'kanata-grill-house',
    category: 'DINING',
    address: '0 Kanata Ave, Kanata, ON K2T 0B6',
    postalCode: 'K2T 0B6',
    lat: 45.3082,
    lng: -75.8946,
    contactEmail: 'info@kanatagrill.ca',
    phone: '613-555-0105',
    photos: [],
    hours: { mon: null, tue: { open: '11:00', close: '22:00' }, wed: { open: '11:00', close: '22:00' }, thu: { open: '11:00', close: '22:00' }, fri: { open: '11:00', close: '23:00' }, sat: { open: '12:00', close: '23:00' }, sun: { open: '12:00', close: '21:00' } },
    deal: { headline: '20% Off Dinner for 2+', type: 'PERCENTAGE_OFF', description: 'Bring a friend and save 20% on your dinner. Perfect for date night in Kanata.', terms: ['Dine-in only', 'Minimum 2 guests', 'Dinner service only (after 5pm)', 'Excludes alcohol'], estimatedSavings: 22, redemptionLimit: 2 }
  },
  {
    businessName: 'East Side Pho',
    slug: 'east-side-pho',
    category: 'DINING',
    address: '1980 Tenth Line Rd, Orleans, ON K4A 4W3',
    postalCode: 'K4A 4W3',
    lat: 45.4797,
    lng: -75.5271,
    contactEmail: 'hello@eastsidepho.ca',
    phone: '613-555-0106',
    photos: [],
    hours: { mon: { open: '11:00', close: '21:00' }, tue: { open: '11:00', close: '21:00' }, wed: { open: '11:00', close: '21:00' }, thu: { open: '11:00', close: '21:00' }, fri: { open: '11:00', close: '22:00' }, sat: { open: '11:00', close: '22:00' }, sun: { open: '12:00', close: '21:00' } },
    deal: { headline: 'BOGO on Any Large Bowl', type: 'BOGO', description: 'Get two large pho bowls for the price of one. Dine-in or take-out.', terms: ['Valid for dine-in and take-out', 'Lower-priced bowl is free', 'Not valid on combo meals'], estimatedSavings: 14, redemptionLimit: 3 }
  },
  {
    businessName: 'The Brunch Lab',
    slug: 'the-brunch-lab',
    category: 'CAFE_BRUNCH',
    address: '422 Churchill Ave N, Ottawa, ON K1Z 5B8',
    postalCode: 'K1Z 5B8',
    lat: 45.3973,
    lng: -75.7315,
    contactEmail: 'hi@thebrunchlab.ca',
    phone: '613-555-0107',
    photos: [],
    hours: { mon: null, tue: null, wed: { open: '09:00', close: '15:00' }, thu: { open: '09:00', close: '15:00' }, fri: { open: '09:00', close: '15:00' }, sat: { open: '08:00', close: '16:00' }, sun: { open: '08:00', close: '16:00' } },
    deal: { headline: 'Free Mimosa with Any Brunch', type: 'FREE_ITEM', description: 'Order any brunch entrée and enjoy a complimentary house mimosa on us.', terms: ['Dine-in only', 'One mimosa per entrée ordered', 'Must be 19+'], estimatedSavings: 9, redemptionLimit: 2 }
  },
  {
    businessName: 'Escape Ottawa',
    slug: 'escape-ottawa',
    category: 'ENTERTAINMENT',
    address: '64 Sparks St, Ottawa, ON K1P 5A9',
    postalCode: 'K1P 5A9',
    lat: 45.4215,
    lng: -75.6982,
    contactEmail: 'book@escapeottawa.ca',
    phone: '613-555-0108',
    photos: [],
    hours: { mon: { open: '12:00', close: '22:00' }, tue: { open: '12:00', close: '22:00' }, wed: { open: '12:00', close: '22:00' }, thu: { open: '12:00', close: '22:00' }, fri: { open: '12:00', close: '23:00' }, sat: { open: '10:00', close: '23:00' }, sun: { open: '10:00', close: '22:00' } },
    deal: { headline: '25% Off Any Escape Room Booking', type: 'PERCENTAGE_OFF', description: 'Save 25% on any escape room experience. Groups of 2–8 people welcome.', terms: ['Advance booking required', 'Subject to availability', 'Not valid on holidays or special events'], estimatedSavings: 8, redemptionLimit: 1 }
  },
  {
    businessName: 'Glebe Pasta Co.',
    slug: 'glebe-pasta-co',
    category: 'DINING',
    address: '858 Bank St, Ottawa, ON K1S 3W4',
    postalCode: 'K1S 3W4',
    lat: 45.4011,
    lng: -75.6901,
    contactEmail: 'ciao@glebepasta.ca',
    phone: '613-555-0109',
    photos: [],
    hours: { mon: null, tue: { open: '11:30', close: '21:30' }, wed: { open: '11:30', close: '21:30' }, thu: { open: '11:30', close: '21:30' }, fri: { open: '11:30', close: '22:30' }, sat: { open: '12:00', close: '22:30' }, sun: { open: '12:00', close: '21:00' } },
    deal: { headline: 'BOGO on Pasta Mains', type: 'BOGO', description: 'Buy one pasta main and get another of equal or lesser value free. Fresh pasta daily.', terms: ['Dine-in only', 'Lower-priced pasta is free', 'Excludes specials board'], estimatedSavings: 19, redemptionLimit: 2 }
  },
  {
    businessName: 'Barrhaven Spa & Wellness',
    slug: 'barrhaven-spa',
    category: 'WELLNESS',
    address: '3500 Fallowfield Rd, Nepean, ON K2J 4A7',
    postalCode: 'K2J 4A7',
    lat: 45.2739,
    lng: -75.7595,
    contactEmail: 'relax@barrhavenspa.ca',
    phone: '613-555-0110',
    photos: [],
    hours: { mon: { open: '10:00', close: '19:00' }, tue: { open: '10:00', close: '19:00' }, wed: { open: '10:00', close: '19:00' }, thu: { open: '10:00', close: '20:00' }, fri: { open: '10:00', close: '20:00' }, sat: { open: '09:00', close: '18:00' }, sun: { open: '10:00', close: '17:00' } },
    deal: { headline: '20% Off Any Spa Package', type: 'PERCENTAGE_OFF', description: 'Save 20% on any spa package. Choose from relaxation, deep tissue, or hot stone packages.', terms: ['Appointment required', '48-hour cancellation policy', 'Not valid with other promotions'], estimatedSavings: 25, redemptionLimit: 2 }
  },
  {
    businessName: 'Westboro Kitchen',
    slug: 'westboro-kitchen',
    category: 'DINING',
    address: '375 Richmond Rd, Ottawa, ON K2A 0E9',
    postalCode: 'K2A 0E9',
    lat: 45.3931,
    lng: -75.7432,
    contactEmail: 'eat@westborokitchen.ca',
    phone: '613-555-0111',
    photos: [],
    hours: { mon: null, tue: { open: '11:00', close: '22:00' }, wed: { open: '11:00', close: '22:00' }, thu: { open: '11:00', close: '22:00' }, fri: { open: '11:00', close: '23:00' }, sat: { open: '10:00', close: '23:00' }, sun: { open: '10:00', close: '21:00' } },
    deal: { headline: '$10 Off Any Order Over $40', type: 'FIXED_AMOUNT_OFF', description: 'Spend $40 or more and get $10 off your bill. Fresh farm-to-table cuisine.', terms: ['Dine-in only', 'Minimum $40 spend before taxes', 'Not valid on alcohol'], estimatedSavings: 10, redemptionLimit: 2 }
  },
  {
    businessName: 'Centretown Ramen',
    slug: 'centretown-ramen',
    category: 'DINING',
    address: '340 Somerset St W, Ottawa, ON K2P 0J9',
    postalCode: 'K2P 0J9',
    lat: 45.4155,
    lng: -75.6969,
    contactEmail: 'slurp@centretownramen.ca',
    phone: '613-555-0112',
    photos: [],
    hours: { mon: null, tue: { open: '11:30', close: '21:00' }, wed: { open: '11:30', close: '21:00' }, thu: { open: '11:30', close: '21:00' }, fri: { open: '11:30', close: '22:00' }, sat: { open: '12:00', close: '22:00' }, sun: { open: '12:00', close: '21:00' } },
    deal: { headline: 'Free Gyoza with Any Ramen', type: 'FREE_ITEM', description: 'Order any ramen bowl and receive 6 pan-fried gyoza on the house.', terms: ['Dine-in only', 'One order of gyoza per ramen bowl', 'Not valid for take-out'], estimatedSavings: 11, redemptionLimit: 3 }
  },
  {
    businessName: 'Gloucester Bowl & Bar',
    slug: 'gloucester-bowl-bar',
    category: 'ENTERTAINMENT',
    address: '1980 Ogilvie Rd, Gloucester, ON K1J 7N5',
    postalCode: 'K1J 7N5',
    lat: 45.4391,
    lng: -75.6076,
    contactEmail: 'play@gloucesterbowl.ca',
    phone: '613-555-0113',
    photos: [],
    hours: { mon: { open: '12:00', close: '23:00' }, tue: { open: '12:00', close: '23:00' }, wed: { open: '12:00', close: '23:00' }, thu: { open: '12:00', close: '23:00' }, fri: { open: '12:00', close: '01:00' }, sat: { open: '10:00', close: '01:00' }, sun: { open: '12:00', close: '23:00' } },
    deal: { headline: '2 Hours of Bowling for the Price of 1', type: 'BOGO', description: 'Get two hours of bowling lane rental for the price of one. Shoe rental included.', terms: ['Subject to lane availability', 'Shoe rental included', 'Valid Sun–Thu only', 'Maximum 6 people per lane'], estimatedSavings: 28, redemptionLimit: 2 }
  },
  {
    businessName: 'Orleans Sushi & Sake',
    slug: 'orleans-sushi',
    category: 'DINING',
    address: '2121 St. Joseph Blvd, Orleans, ON K1C 1E8',
    postalCode: 'K1C 1E8',
    lat: 45.4758,
    lng: -75.5483,
    contactEmail: 'reserve@orleanssushi.ca',
    phone: '613-555-0114',
    photos: [],
    hours: { mon: null, tue: { open: '11:30', close: '21:30' }, wed: { open: '11:30', close: '21:30' }, thu: { open: '11:30', close: '21:30' }, fri: { open: '11:30', close: '22:30' }, sat: { open: '12:00', close: '22:30' }, sun: { open: '12:00', close: '21:00' } },
    deal: { headline: '20% Off Omakase for Two', type: 'PERCENTAGE_OFF', description: 'Reserve the omakase experience for two and save 20%. Book at least 48 hours in advance.', terms: ['Reservation required', 'Must book 48 hours in advance', 'For 2 people only', 'Excludes sake pairing'], estimatedSavings: 30, redemptionLimit: 1 }
  },
  {
    businessName: 'Glebe Yoga & Movement',
    slug: 'glebe-yoga',
    category: 'WELLNESS',
    address: '910 Bank St, Ottawa, ON K1S 3W7',
    postalCode: 'K1S 3W7',
    lat: 45.4002,
    lng: -75.6893,
    contactEmail: 'namaste@glebeyoga.ca',
    phone: '613-555-0115',
    photos: [],
    hours: { mon: { open: '06:00', close: '21:00' }, tue: { open: '06:00', close: '21:00' }, wed: { open: '06:00', close: '21:00' }, thu: { open: '06:00', close: '21:00' }, fri: { open: '06:00', close: '20:00' }, sat: { open: '08:00', close: '18:00' }, sun: { open: '08:00', close: '18:00' } },
    deal: { headline: '30% Off Monthly Membership', type: 'PERCENTAGE_OFF', description: 'Join Glebe Yoga and save 30% on your first month. Unlimited classes.', terms: ['New members only', 'First month only', 'Auto-renews at regular rate'], estimatedSavings: 35, redemptionLimit: 1 }
  },
  {
    businessName: 'Barrhaven Burger Co.',
    slug: 'barrhaven-burger-co',
    category: 'DINING',
    address: '3700 Strandherd Dr, Nepean, ON K2J 4B1',
    postalCode: 'K2J 4B1',
    lat: 45.2688,
    lng: -75.7542,
    contactEmail: 'munch@barrhavenberger.ca',
    phone: '613-555-0116',
    photos: [],
    hours: { mon: { open: '11:00', close: '22:00' }, tue: { open: '11:00', close: '22:00' }, wed: { open: '11:00', close: '22:00' }, thu: { open: '11:00', close: '22:00' }, fri: { open: '11:00', close: '23:00' }, sat: { open: '11:00', close: '23:00' }, sun: { open: '12:00', close: '21:00' } },
    deal: { headline: 'BOGO Craft Burgers', type: 'BOGO', description: 'Get two craft burgers for the price of one. Choose from our classic or signature menu.', terms: ['Dine-in and take-out valid', 'Lower-priced burger is free', 'Excludes loaded fries add-ons'], estimatedSavings: 17, redemptionLimit: 3 }
  },
  {
    businessName: 'Kanata Cinema Pub',
    slug: 'kanata-cinema-pub',
    category: 'ENTERTAINMENT',
    address: '150 Earl Grey Dr, Kanata, ON K2T 1C2',
    postalCode: 'K2T 1C2',
    lat: 45.3089,
    lng: -75.9057,
    contactEmail: 'popcorn@kanatagrill.ca',
    phone: '613-555-0117',
    photos: [],
    hours: { mon: null, tue: { open: '14:00', close: '23:00' }, wed: { open: '14:00', close: '23:00' }, thu: { open: '14:00', close: '23:00' }, fri: { open: '14:00', close: '01:00' }, sat: { open: '12:00', close: '01:00' }, sun: { open: '12:00', close: '23:00' } },
    deal: { headline: 'Free Appetizer with Movie Ticket', type: 'FREE_ITEM', description: 'Show your ticket stub and get a free appetizer from our cinema pub menu.', terms: ['Valid same day as movie', 'One appetizer per person', 'Excludes loaded nachos'], estimatedSavings: 14, redemptionLimit: 2 }
  },
  {
    businessName: 'Westboro Florist & Gifts',
    slug: 'westboro-florist',
    category: 'RETAIL',
    address: '350 Richmond Rd, Ottawa, ON K2A 0E7',
    postalCode: 'K2A 0E7',
    lat: 45.3928,
    lng: -75.7422,
    contactEmail: 'bloom@westboroflorist.ca',
    phone: '613-555-0118',
    photos: [],
    hours: { mon: { open: '09:00', close: '18:00' }, tue: { open: '09:00', close: '18:00' }, wed: { open: '09:00', close: '18:00' }, thu: { open: '09:00', close: '18:00' }, fri: { open: '09:00', close: '18:00' }, sat: { open: '09:00', close: '17:00' }, sun: null },
    deal: { headline: '25% Off Any Floral Arrangement', type: 'PERCENTAGE_OFF', description: 'Save 25% on any in-store or custom floral arrangement. Same-day delivery available.', terms: ['In-store purchase only for discount', 'Custom orders require 24 hrs notice', 'Not valid on sale items'], estimatedSavings: 15, redemptionLimit: 2 }
  },
  {
    businessName: 'Gloucester Auto Spa',
    slug: 'gloucester-auto-spa',
    category: 'SERVICES',
    address: '2002 Mer Bleue Rd, Orleans, ON K4A 3T2',
    postalCode: 'K4A 3T2',
    lat: 45.4703,
    lng: -75.5401,
    contactEmail: 'shine@gloucesterautospa.ca',
    phone: '613-555-0119',
    photos: [],
    hours: { mon: { open: '08:00', close: '18:00' }, tue: { open: '08:00', close: '18:00' }, wed: { open: '08:00', close: '18:00' }, thu: { open: '08:00', close: '18:00' }, fri: { open: '08:00', close: '18:00' }, sat: { open: '08:00', close: '17:00' }, sun: null },
    deal: { headline: '$15 Off Full Detail Package', type: 'FIXED_AMOUNT_OFF', description: 'Get $15 off our premium full detail package. Interior + exterior + wax included.', terms: ['Appointment required', 'Valid on full detail package only', 'One per vehicle per month'], estimatedSavings: 15, redemptionLimit: 1 }
  },
  {
    businessName: 'Centretown Coffee Roasters',
    slug: 'centretown-coffee',
    category: 'CAFE_BRUNCH',
    address: '288 Elgin St, Ottawa, ON K2P 1M3',
    postalCode: 'K2P 1M3',
    lat: 45.4189,
    lng: -75.6913,
    contactEmail: 'brew@centretowncoffee.ca',
    phone: '613-555-0120',
    photos: [],
    hours: { mon: { open: '07:00', close: '18:00' }, tue: { open: '07:00', close: '18:00' }, wed: { open: '07:00', close: '18:00' }, thu: { open: '07:00', close: '18:00' }, fri: { open: '07:00', close: '19:00' }, sat: { open: '08:00', close: '19:00' }, sun: { open: '08:00', close: '17:00' } },
    deal: { headline: 'BOGO on Any Specialty Coffee', type: 'BOGO', description: 'Get two specialty coffees for the price of one. Lattes, cappuccinos, pour-overs — your choice.', terms: ['Valid on specialty drinks only', 'Not valid on drip coffee', 'Dine-in or take-out'], estimatedSavings: 7, redemptionLimit: 5 }
  }
];

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminHash = await bcrypt.hash('admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@dealsottawa.ca' },
    update: {},
    create: {
      email: 'admin@dealsottawa.ca',
      passwordHash: adminHash,
      firstName: 'Admin',
      lastName: 'DEALS',
      role: 'ADMIN',
      subscriptionStatus: 'ACTIVE',
      onboardingComplete: true
    }
  });
  console.log('✅ Admin user created:', admin.email);

  // Create demo subscriber
  const subscriberHash = await bcrypt.hash('demo1234!', 12);
  const subscriber = await prisma.user.upsert({
    where: { email: 'demo@dealsottawa.ca' },
    update: {},
    create: {
      email: 'demo@dealsottawa.ca',
      passwordHash: subscriberHash,
      firstName: 'John',
      lastName: 'Demo',
      role: 'SUBSCRIBER',
      postalCode: 'K2J 4G3',
      subscriptionStatus: 'ACTIVE',
      subscriptionPlan: 'INDIVIDUAL_MONTHLY',
      subscriptionEnds: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      neighbourhoods: ['Barrhaven', 'Glebe'],
      interests: ['DINING', 'CAFE_BRUNCH'],
      onboardingComplete: true
    }
  });
  console.log('✅ Demo subscriber created:', subscriber.email);

  // Create merchants and deals
  for (const merchantData of merchants) {
    const { deal, ...merchantFields } = merchantData;

    const merchant = await prisma.merchant.upsert({
      where: { slug: merchantFields.slug },
      update: {},
      create: {
        ...merchantFields,
        status: 'ACTIVE'
      }
    });

    await prisma.deal.create({
      data: {
        merchantId: merchant.id,
        type: deal.type,
        headline: deal.headline,
        description: deal.description,
        terms: deal.terms,
        estimatedSavings: deal.estimatedSavings,
        redemptionLimit: deal.redemptionLimit,
        validDays: [0, 1, 2, 3, 4, 5, 6],
        validFrom: new Date(),
        isActive: true
      }
    });

    console.log(`✅ Merchant + deal created: ${merchant.businessName}`);
  }

  console.log('\n🎉 Seed complete!');
  console.log('\nLogin credentials:');
  console.log('  Admin:      admin@dealsottawa.ca / admin123!');
  console.log('  Subscriber: demo@dealsottawa.ca  / demo1234!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
