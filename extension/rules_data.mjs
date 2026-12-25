// Auto-generated from rules/irs_2026_w2_obbba.json (Single Source of Truth)
export const RULES = Object.freeze({
  "schema_version": "1.0.0",
  "tax_year": 2026,
  "filing_due_date": "2027-02-01",
  "statutes": {
    "public_law": "P.L. 119-21 (One Big Beautiful Bill Act, enacted 2025-07-04)",
    "w2_instructions": "IRS 2026 General Instructions for Forms W-2 and W-3",
    "tips_final_rule": "TD 10044, 91 FR 19026 (published 2026-04-13, effective 2026-06-12, 26 CFR 1.224-1)",
    "overtime_statute": "IRC Section 225 / FLSA Section 7 (29 U.S.C. 207)",
    "trump_account_statute": "IRC Section 128 / REG-101355-26 (91 FR 51611, published 2026-08-11)",
    "reporting_threshold_rule": "P.L. 119-21 / REG-113229-25 (91 FR 20599, published 2026-04-17)"
  },
  "thresholds": {
    "no_withholding_wage_reporting_usd": "2000.00",
    "legacy_no_withholding_threshold_usd": "600.00",
    "social_security_wage_base_usd": "184500.00",
    "monthly_cash_tips_withholding_threshold_usd": "20.00",
    "box_12_paper_copy_a_max_items": 4,
    "box_14b_max_codes": 2,
    "overtime_flsa_weekly_hours": "40.00",
    "overtime_flsa_premium_factor": "0.5",
    "overtime_schedule_1a_single_cap_usd": "12500.00",
    "overtime_schedule_1a_mfj_cap_usd": "25000.00",
    "tips_schedule_1a_cap_usd": "25000.00",
    "trump_account_effective_date": "2026-07-04",
    "trump_account_employer_annual_cap_usd": "2500.00",
    "trump_account_combined_annual_cap_usd": "5000.00"
  },
  "box_12_obbba_codes": {
    "TT": "Total amount of qualified overtime compensation (FLSA Section 7 premium portion only)",
    "TP": "Total amount of cash tips reported to the employer (voluntary cash, charged, and tip-pool tips; excludes mandatory service charges)",
    "TA": "Employer contributions under a section 128 Trump account contribution program (starting July 4, 2026; up to ,500/yr)"
  },
  "valid_box_12_codes_2026": [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "H",
    "J",
    "K",
    "L",
    "M",
    "N",
    "P",
    "Q",
    "R",
    "S",
    "T",
    "V",
    "W",
    "Y",
    "Z",
    "AA",
    "BB",
    "DD",
    "EE",
    "FF",
    "GG",
    "HH",
    "II",
    "TA",
    "TP",
    "TT"
  ],
  "w3_box_12a_deferred_comp_codes": [
    "D",
    "E",
    "F",
    "G",
    "H",
    "S"
  ],
  "nonqualifying_ttoc": {
    "code": "000",
    "category": "Nonqualifying Tipped Occupation",
    "title": "Nonqualifying Occupation (Tips Outside Treasury List)",
    "description": "Required in Box 14b if any reported cash tips were received in an occupation not on the official 71-occupation Treasury list.",
    "examples": "Tips received outside TD 10044 Table 1 occupations",
    "soc_codes": ""
  },
  "ttoc_codes": [
    {
      "code": "101",
      "category": "Beverage and Food Service",
      "title": "Bartenders",
      "description": "Mix and serve drinks or other refreshments to patrons, directly or through waitstaff",
      "examples": "Barkeep, mixologist, taproom attendant, sommelier",
      "soc_codes": "35-3011"
    },
    {
      "code": "102",
      "category": "Beverage and Food Service",
      "title": "Wait Staff",
      "description": "Take orders and serve food and beverages to patrons at tables in dining establishments or at catered events",
      "examples": "Cocktail waitress, dining car server, banquet staff",
      "soc_codes": "35-3031"
    },
    {
      "code": "103",
      "category": "Beverage and Food Service",
      "title": "Food or Beverage Servers, Non-restaurant",
      "description": "Serve food or beverages to individuals outside of a restaurant environment, such as in hotel rooms, residential care facilities, or cars",
      "examples": "Room service food server, boat hop, beer cart server",
      "soc_codes": "35-3041"
    },
    {
      "code": "104",
      "category": "Beverage and Food Service",
      "title": "Dining Room and Cafeteria Attendants and Bartender Helpers",
      "description": "Facilitate food service. Clean tables; remove dirty dishes; replace soiled table linens; set tables; replenish supply of clean linens, silverware, glassware, and dishes; supply service bar with food; and serve items such as water, condiments, and coffee to patrons",
      "examples": "Bar back, bar helper, busser",
      "soc_codes": "35-9011"
    },
    {
      "code": "105",
      "category": "Beverage and Food Service",
      "title": "Chefs and Cooks",
      "description": "Direct and may participate in the preparation, seasoning, and cooking of salads, soups, fish, meats, vegetables, desserts, or other foods",
      "examples": "Executive chef, pastry chef, sous chef, fast food cook, private chef, restaurant cook, saucier, food truck cook, banquet cook, caterer, chocolatier, confectioner",
      "soc_codes": "35-1011, 35-2011, 35-2013, 35-2014, 35-2019"
    },
    {
      "code": "106",
      "category": "Beverage and Food Service",
      "title": "Food Preparation Workers",
      "description": "Perform a variety of food preparation duties other than cooking, such as preparing cold foods and shellfish, slicing meat, and brewing coffee or tea",
      "examples": "Salad maker, sandwich maker, fruit and vegetable parer, kitchen steward",
      "soc_codes": "35-1012, 35-2021, 35-9099"
    },
    {
      "code": "107",
      "category": "Beverage and Food Service",
      "title": "Fast Food and Counter Workers",
      "description": "Serve customers at counter or from a steam table. Perform duties such as taking orders and serving food and beverages. May take payment. May prepare food and beverages",
      "examples": "Barista, ice cream server, cafeteria server",
      "soc_codes": "35-3023"
    },
    {
      "code": "108",
      "category": "Beverage and Food Service",
      "title": "Dishwashers",
      "description": "Clean dishes, kitchen, food preparation equipment, or utensils",
      "examples": "Dish room worker, silverware cleaner",
      "soc_codes": "35-9021"
    },
    {
      "code": "109",
      "category": "Beverage and Food Service",
      "title": "Host Staff, Restaurant, Lounge, and Coffee Shop",
      "description": "Welcome patrons, seat them at tables or in lounge, and help ensure quality of facilities and service",
      "examples": "Maître d'hôtel, dining room host",
      "soc_codes": "35-9031"
    },
    {
      "code": "110",
      "category": "Beverage and Food Service",
      "title": "Bakers",
      "description": "Mix and bake ingredients to produce breads, rolls, cookies, cakes, pies, pastries, or other baked goods",
      "examples": "Bread baker, cake baker, bagel baker, pastry finisher",
      "soc_codes": "51-3011"
    },
    {
      "code": "201",
      "category": "Entertainment and Events",
      "title": "Gambling Dealers",
      "description": "Operate gambling games. Stand or sit behind table and operate games of chance by dispensing the appropriate number of cards or blocks to players or operating other gambling equipment. Distribute winnings or collect players' money or chips. May compare the house's hand against players' hands",
      "examples": "Blackjack dealer, craps dealer, poker dealer, roulette dealer, pit clerk",
      "soc_codes": "39-3011, 39-1013"
    },
    {
      "code": "202",
      "category": "Entertainment and Events",
      "title": "Gambling Change Persons and Booth Cashiers",
      "description": "Exchange coins, tokens, and chips for patrons' money. May issue payoffs and obtain customer's signature on receipt. May operate a booth in the slot machine area and furnish change persons with money bank at the start of the shift, or count and audit money in drawers",
      "examples": "Slot attendant, mutuel teller",
      "soc_codes": "41-2012"
    },
    {
      "code": "203",
      "category": "Entertainment and Events",
      "title": "Gambling Cage Workers",
      "description": "In a gambling establishment, conduct financial transactions for patrons. Accept patron's credit application and verify credit references to provide check-cashing authorization or to establish house credit accounts. May reconcile daily summaries of transactions to balance books. May sell gambling chips, tokens, or tickets to patrons, or to other workers for resale to patrons. May convert gambling chips, tokens, or tickets to currency upon patron's request. May use a cash register or computer to record transaction",
      "examples": "Casino cashier, cage cashier",
      "soc_codes": "43-3041"
    },
    {
      "code": "204",
      "category": "Entertainment and Events",
      "title": "Gambling and Sports Book Writers and Runners",
      "description": "Post information enabling patrons to wager on various races and sporting events. Assist in the operation of games such as keno and bingo. May operate random number-generating equipment and announce the numbers for patrons. Receive, verify, and record patrons' wagers. Scan and process winning tickets presented by patrons and pay out winnings for those wagers",
      "examples": "Betting runner, bingo worker, keno runner, race book writer",
      "soc_codes": "39-3012"
    },
    {
      "code": "205",
      "category": "Entertainment and Events",
      "title": "Dancers",
      "description": "Perform dances",
      "examples": "Club dancer, dance artist",
      "soc_codes": "27-2031"
    },
    {
      "code": "206",
      "category": "Entertainment and Events",
      "title": "Musicians and Singers",
      "description": "Play one or more musical instruments or sing",
      "examples": "Instrumentalist, accompanist, lounge singer",
      "soc_codes": "27-2042"
    },
    {
      "code": "207",
      "category": "Entertainment and Events",
      "title": "Disc Jockeys, Except Radio",
      "description": "Play prerecorded music for live audiences at venues or events such as clubs, parties, or wedding receptions. May use techniques such as mixing, cutting, or sampling to manipulate recordings. May also perform as emcee (master of ceremonies)",
      "examples": "Deejay, club DJ",
      "soc_codes": "27-2091"
    },
    {
      "code": "208",
      "category": "Entertainment and Events",
      "title": "Entertainers and Performers",
      "description": "Entertain audiences with artistic expression",
      "examples": "Comedian, clown, magician, street performer",
      "soc_codes": "27-2099"
    },
    {
      "code": "209",
      "category": "Entertainment and Events",
      "title": "Digital Content Creators",
      "description": "Produce and publish on digital platforms original entertainment and personality-driven content, such as live streams, short-form videos, or podcasts",
      "examples": "Streamer, online video creator, social media influencer, podcaster",
      "soc_codes": "27-2099"
    },
    {
      "code": "210",
      "category": "Entertainment and Events",
      "title": "Ushers, Lobby Attendants, and Ticket Takers",
      "description": "Assist patrons at entertainment events by performing duties, such as collecting admission tickets and passes from patrons, assisting in finding seats, searching for lost articles, and helping patrons locate such facilities as restrooms and telephones",
      "examples": "Ticket collector, theater usher",
      "soc_codes": "39-3031"
    },
    {
      "code": "211",
      "category": "Entertainment and Events",
      "title": "Locker Room, Coatroom, and Dressing Room Attendants",
      "description": "Provide personal items to patrons or customers in locker rooms, dressing rooms, or coatrooms",
      "examples": "Coat checker, washroom attendant, bathhouse attendant",
      "soc_codes": "39-3093"
    },
    {
      "code": "301",
      "category": "Hospitality and Guest Services",
      "title": "Baggage Porters and Bellhops",
      "description": "Handle baggage for travelers at transportation terminals or for guests at hotels or similar establishments",
      "examples": "Hotel baggage handler, curbside airport check-in assistant, doorman",
      "soc_codes": "39-6011"
    },
    {
      "code": "302",
      "category": "Hospitality and Guest Services",
      "title": "Concierges",
      "description": "Assist patrons at hotels or apartment buildings with personal services. May take messages; arrange or give advice on transportation, business services, or entertainment; or monitor guest requests for housekeeping and maintenance",
      "examples": "Hotel guest service agent, activities concierge",
      "soc_codes": "39-6012"
    },
    {
      "code": "303",
      "category": "Hospitality and Guest Services",
      "title": "Hotel, Motel, and Resort Desk Clerks",
      "description": "Accommodate hotel, motel, and resort patrons by registering and assigning rooms to guests, issuing room keys or cards, transmitting and receiving messages, keeping records of occupied rooms and guests' accounts, making and confirming reservations, and presenting statements to and collecting payments from departing guests",
      "examples": "Front desk clerk, registration clerk",
      "soc_codes": "43-4081"
    },
    {
      "code": "304",
      "category": "Hospitality and Guest Services",
      "title": "Maids and Housekeeping Cleaners",
      "description": "Perform any combination of light cleaning duties to maintain commercial establishments, such as hotels, in a clean and orderly manner. Duties may include making beds, replenishing linens, cleaning rooms and halls, and vacuuming",
      "examples": "Hotel maid, housekeeping staff",
      "soc_codes": "37-2012"
    },
    {
      "code": "401",
      "category": "Home Services",
      "title": "Home Maintenance and Repair Workers",
      "description": "Perform work to keep machines, mechanical equipment, or the structure of a building in repair. May maintain and repair musical instruments, furniture, antiques, and non-fixtures",
      "examples": "Handyman, roofer, window repairer, house painter (interior or exterior), flooring installer, piano tuner, furniture restorer, antique repairer",
      "soc_codes": "49-9071, 49-9098, 49-9099, 49-9063, 49-2097, 51-7021"
    },
    {
      "code": "402",
      "category": "Home Services",
      "title": "Home Landscaping and Groundskeeping Workers",
      "description": "Landscape or maintain grounds of property using hand or power tools or equipment. Workers typically perform a variety of tasks, which may include any combination of the following: sod laying, mowing, trimming, planting, watering, fertilizing, digging, raking, sprinkler installation, and installation of mortarless segmental concrete masonry wall units",
      "examples": "Lawn mower, gardener, tree trimmer, weed sprayer",
      "soc_codes": "37-3011"
    },
    {
      "code": "403",
      "category": "Home Services",
      "title": "Home Electricians",
      "description": "Install, maintain, and repair electrical wiring, equipment, and fixtures. Ensure that work is in accordance with relevant codes. May install or service exterior lights, intercom systems, or electrical control systems",
      "examples": "Electrician",
      "soc_codes": "47-2111"
    },
    {
      "code": "404",
      "category": "Home Services",
      "title": "Home Plumbers",
      "description": "Assemble, install, alter, and repair pipelines or pipe systems that carry water, steam, air, or other liquids or gases. May install heating and cooling equipment and mechanical control systems",
      "examples": "Plumber, pipefitter, steamfitter, sprinkler installer",
      "soc_codes": "47-2152"
    },
    {
      "code": "405",
      "category": "Home Services",
      "title": "Home Heating and Air Conditioning Mechanics and Installers",
      "description": "Install or repair heating, central air conditioning, HVAC, or refrigeration systems, including oil burners, hot-air furnaces, and heating stoves",
      "examples": "Air conditioning repairer, heating system installer, chimney sweep",
      "soc_codes": "49-9021"
    },
    {
      "code": "406",
      "category": "Home Services",
      "title": "Home Appliance Installers and Repairers",
      "description": "Repair, adjust, or install all types of electric or gas household appliances, such as refrigerators, washers, dryers, and ovens",
      "examples": "Washing machine installer, dishwasher repairer",
      "soc_codes": "49-9031"
    },
    {
      "code": "407",
      "category": "Home Services",
      "title": "Home Cleaning Service Workers",
      "description": "Perform any combination of light cleaning duties to maintain private households in a clean and orderly manner. Duties may include making beds, replenishing linens, cleaning rooms and halls, and vacuuming",
      "examples": "House cleaner, pool cleaner, carpet cleaner, window washer",
      "soc_codes": "37-2012"
    },
    {
      "code": "408",
      "category": "Home Services",
      "title": "Locksmiths",
      "description": "Repair and open locks, make keys, change locks and safe combinations, and install and repair safes",
      "examples": "Safe installer, key maker",
      "soc_codes": "49-9094"
    },
    {
      "code": "409",
      "category": "Home Services",
      "title": "Roadside Assistance Workers",
      "description": "Provide on-road assistance to drivers whose vehicles have broken down",
      "examples": "Tow truck driver, car battery technician, tire repairer, tire changer, car fuel deliverer",
      "soc_codes": "49-3023, 53-3032"
    },
    {
      "code": "501",
      "category": "Personal Services",
      "title": "Personal Care and Service Workers",
      "description": "Provide personalized assistance to individuals with disabilities or illness who require help with personal care and activities of daily living support (for example, feeding, bathing, dressing, grooming, toileting, and ambulation). May also provide help with tasks such as preparing meals, doing light housekeeping, and doing laundry. Work is performed in various settings depending on the needs of the care recipient and may include locations such as their home, place of work, out in the community, at a daytime nonresidential facility, or a residential facility",
      "examples": "Elderly companion, personal care aide, butler, house sitter, personal valet",
      "soc_codes": "31-1122, 39-9099"
    },
    {
      "code": "502",
      "category": "Personal Services",
      "title": "Private Event Planners",
      "description": "Coordinate activities of staff or clients to make arrangements for private events. May provide creative design for décor and invitations",
      "examples": "Wedding planner, party planner",
      "soc_codes": "13-1121"
    },
    {
      "code": "503",
      "category": "Personal Services",
      "title": "Private Event and Portrait Photographers",
      "description": "Photograph people, landscapes, or other subjects. May use lighting equipment to enhance a subject's appearance. May use editing software to produce finished images and prints",
      "examples": "Wedding photographer, headshot photographer",
      "soc_codes": "27-4021"
    },
    {
      "code": "504",
      "category": "Personal Services",
      "title": "Private Event Videographers",
      "description": "Operate video or film camera to record images or scenes of private events",
      "examples": "Wedding videographer",
      "soc_codes": "27-4031"
    },
    {
      "code": "505",
      "category": "Personal Services",
      "title": "Event Officiants",
      "description": "Lead and facilitate the ceremony for life events such as weddings or funerals. Ceremonies may be religious or civil services",
      "examples": "Wedding officiant, funeral celebrant, clergy, vow renewal officiant",
      "soc_codes": "21-2011"
    },
    {
      "code": "506",
      "category": "Personal Services",
      "title": "Pet and Show Animal Caretakers",
      "description": "Feed, water, groom, bathe, exercise, or otherwise provide care to promote and maintain the well-being of pets or show animals",
      "examples": "Pet groomer, pet sitter, pet walker, kennel worker, pet trainer, horse groomer",
      "soc_codes": "39-2021"
    },
    {
      "code": "507",
      "category": "Personal Services",
      "title": "Tutors",
      "description": "Instruct individual students or small groups of students in academic subjects to supplement formal class instruction or to prepare students for standardized or admissions tests. May provide instruction in person or remotely",
      "examples": "Reading tutor, math tutor, language tutor",
      "soc_codes": "25-3041"
    },
    {
      "code": "508",
      "category": "Personal Services",
      "title": "Nannies and Babysitters",
      "description": "Attend to children at businesses and private households. Perform a variety of tasks, such as dressing, feeding, bathing, and overseeing play",
      "examples": "Au pair, child sitter at hotels and gyms",
      "soc_codes": "39-9011"
    },
    {
      "code": "509",
      "category": "Personal Services",
      "title": "Visual Artists",
      "description": "Create original visual artwork using any of a wide variety of media and techniques",
      "examples": "Ice sculptor, caricature sketch artist",
      "soc_codes": "27-1013"
    },
    {
      "code": "510",
      "category": "Personal Services",
      "title": "Floral Designers",
      "description": "Design, cut, and arrange live, dried, or artificial flowers and foliage",
      "examples": "Corsage maker, florist, flower arranger, event florist",
      "soc_codes": "27-1023"
    },
    {
      "code": "601",
      "category": "Personal Appearance and Wellness",
      "title": "Skincare Specialists",
      "description": "Provide skincare treatments to face and body to enhance an individual's appearance",
      "examples": "Facialist, electrologist, spa esthetician",
      "soc_codes": "39-5094"
    },
    {
      "code": "602",
      "category": "Personal Appearance and Wellness",
      "title": "Massage Therapists",
      "description": "Perform therapeutic massages of soft tissues and joints. May assist in the assessment of range of motion and muscle strength or propose client therapy plans",
      "examples": "Masseuse, deep tissue massage therapist, sports massage therapist",
      "soc_codes": "31-9011"
    },
    {
      "code": "603",
      "category": "Personal Appearance and Wellness",
      "title": "Barbers, Hairdressers, Hairstylists, and Cosmetologists",
      "description": "Provide beauty or barbering services, such as cutting, coloring, and styling hair, massaging and treating scalps, trimming beards or giving shaves",
      "examples": "Wig stylist, beautician, hair colorist, hair cutter",
      "soc_codes": "39-5012, 39-5011"
    },
    {
      "code": "604",
      "category": "Personal Appearance and Wellness",
      "title": "Shampooers",
      "description": "Shampoo and rinse customers' hair",
      "examples": "Scalp treatment specialist, shampoo assistant",
      "soc_codes": "39-5093"
    },
    {
      "code": "605",
      "category": "Personal Appearance and Wellness",
      "title": "Manicurists and Pedicurists",
      "description": "Clean and shape customers' fingernails and toenails. May polish or decorate nails",
      "examples": "Nail technician, fingernail sculptor, nail painter",
      "soc_codes": "39-5092"
    },
    {
      "code": "606",
      "category": "Personal Appearance and Wellness",
      "title": "Eyebrow and Eyelash Technicians",
      "description": "Enhance and maintain clients' eyebrows using techniques such as threading, waxing, or tweezing. Enhance clients' eyelashes using techniques such as tinting or applying extensions",
      "examples": "Eyebrow waxer",
      "soc_codes": "39-5012"
    },
    {
      "code": "607",
      "category": "Personal Appearance and Wellness",
      "title": "Makeup Artists",
      "description": "Design and apply makeup looks",
      "examples": "Wedding makeup artist, party makeup artist",
      "soc_codes": "39-5091"
    },
    {
      "code": "608",
      "category": "Personal Appearance and Wellness",
      "title": "Exercise Trainers and Group Fitness Instructors",
      "description": "Instruct or coach groups or individuals in exercise activities for the primary purpose of personal fitness. Demonstrate techniques and form, observe participants, and explain to them corrective measures necessary to improve their skills. Develop and implement individualized approaches to exercise",
      "examples": "Aerobics trainer, yoga instructor, personal trainer",
      "soc_codes": "39-9031"
    },
    {
      "code": "609",
      "category": "Personal Appearance and Wellness",
      "title": "Tattoo Artists and Piercers",
      "description": "Design and execute tattoos on a client's skin, often using a needle and ink. Create openings in the human body for the insertion of jewelry. May consult clients on aftercare to promote healing and prevent infection",
      "examples": "Tattoo artist, ear piercer, nose piercer",
      "soc_codes": "27-1019"
    },
    {
      "code": "610",
      "category": "Personal Appearance and Wellness",
      "title": "Tailors",
      "description": "Design, make, alter, repair, or fit garments",
      "examples": "Tailor, seamstress, clothing alterations worker",
      "soc_codes": "51-6052"
    },
    {
      "code": "611",
      "category": "Personal Appearance and Wellness",
      "title": "Shoe and Leather Workers and Repairers",
      "description": "Construct, decorate, or repair leather and leather-like products, such as luggage, shoes, and saddles. May use hand tools",
      "examples": "Cobbler, shoe shiner",
      "soc_codes": "51-6041"
    },
    {
      "code": "701",
      "category": "Recreation and Instruction",
      "title": "Golf Caddies",
      "description": "Assist a golfer during a round of golf by providing practical support and strategic advice. May carry the golfer's bag, manage their clubs, offer guidance on club selection or course strategy",
      "examples": "Golf caddie, golf cart attendant",
      "soc_codes": "39-3091"
    },
    {
      "code": "702",
      "category": "Recreation and Instruction",
      "title": "Self-Enrichment Teachers",
      "description": "Teach or instruct individuals or groups for the primary purpose of self-enrichment, rather than for an occupational objective, educational attainment, competition, or fitness",
      "examples": "Knitting instructor, piano teacher, art instructor, dance teacher",
      "soc_codes": "25-3021"
    },
    {
      "code": "703",
      "category": "Recreation and Instruction",
      "title": "Recreational and Tour Pilots",
      "description": "Pilot and navigate the flight of fixed-wing aircraft, helicopters, or other airborne vehicle for recreational or touring purposes. Excludes regional national, and international airline pilots, and emergency services pilots",
      "examples": "Helicopter tour pilot, hot air balloon aeronaut, skydiving pilot",
      "soc_codes": "53-2012"
    },
    {
      "code": "704",
      "category": "Recreation and Instruction",
      "title": "Tour Guides",
      "description": "Guide individuals or groups on sightseeing tours or through places of interest, such as industrial establishments, public buildings, and art galleries",
      "examples": "Museum guide, sightseeing guide",
      "soc_codes": "39-7011"
    },
    {
      "code": "705",
      "category": "Recreation and Instruction",
      "title": "Travel Guides",
      "description": "Plan, organize, and conduct long-distance travel, tours, and expeditions for individuals and groups (covering both indoor and outdoor locations)",
      "examples": "Cruise director, river expedition guide",
      "soc_codes": "39-7012"
    },
    {
      "code": "706",
      "category": "Recreation and Instruction",
      "title": "Sports and Recreation Instructors",
      "description": "Teach or instruct individuals or groups for the primary purpose of recreation, rather than for an occupational objective, educational attainment, competition, or fitness",
      "examples": "Diving instructor, ski instructor, tennis teacher, surfing instructor",
      "soc_codes": "25-3021"
    },
    {
      "code": "801",
      "category": "Transportation and Delivery",
      "title": "Parking and Valet Attendants",
      "description": "Park vehicles or issue tickets for customers in a parking lot or garage. May park or tend vehicles in environments such as a hotel or restaurant. May collect fee",
      "examples": "Parking garage attendant, valet parker",
      "soc_codes": "53-6021"
    },
    {
      "code": "802",
      "category": "Transportation and Delivery",
      "title": "Taxi and Rideshare Drivers and Chauffeurs",
      "description": "Drive a motor vehicle to transport passengers on a planned or unplanned basis",
      "examples": "Cab driver, personal driver, platform/app-based rideshare driver",
      "soc_codes": "53-3054"
    },
    {
      "code": "803",
      "category": "Transportation and Delivery",
      "title": "Shuttle Drivers",
      "description": "Drive a motor vehicle to transport passengers on a planned route and scheduled basis. May collect a fare. Excludes taxi and rideshare drivers, chauffeurs, municipal bus drivers, and school bus drivers",
      "examples": "Airport shuttle driver, hotel shuttle driver, rental car shuttle driver",
      "soc_codes": "53-3053"
    },
    {
      "code": "804",
      "category": "Transportation and Delivery",
      "title": "Goods Delivery People",
      "description": "Drive truck or other vehicle to deliver goods, such as food products, appliances, or furniture, or pick up or deliver packages. May also take orders or collect payment at point of delivery",
      "examples": "Pizza delivery driver, grocery delivery driver, floral delivery, bicycle courier, package delivery person, appliance delivery driver, furniture delivery person, app/platform-based delivery person",
      "soc_codes": "53-3031"
    },
    {
      "code": "805",
      "category": "Transportation and Delivery",
      "title": "Personal Vehicle and Equipment Cleaners",
      "description": "Wash or otherwise clean personal vehicles, machinery, and other equipment. Use such materials as water, cleaning agents, brushes, cloths, and hoses",
      "examples": "Car wash attendant, auto detailer, boat waxer",
      "soc_codes": "53-7061"
    },
    {
      "code": "806",
      "category": "Transportation and Delivery",
      "title": "Private and Charter Bus Drivers",
      "description": "Drive bus or motor coach for charters or private carriage. May assist passengers with baggage",
      "examples": "Motor coach bus driver, tour bus driver",
      "soc_codes": "53-3052"
    },
    {
      "code": "807",
      "category": "Transportation and Delivery",
      "title": "Water Taxi Operators and Charter Boat Workers",
      "description": "Operate water taxi boats or provide services to passengers on private charter boats. May assist in navigational activities",
      "examples": "Water taxi captain, air boat operator, charter boat deckhand, charter boat steward",
      "soc_codes": "53-5022"
    },
    {
      "code": "808",
      "category": "Transportation and Delivery",
      "title": "Rickshaw, Pedicab, and Carriage Drivers",
      "description": "Operate rickshaw, pedicab, or carriage to transport passengers",
      "examples": "Horse drawn carriage driver, bike taxi driver",
      "soc_codes": "53-6099"
    },
    {
      "code": "809",
      "category": "Transportation and Delivery",
      "title": "Home Movers",
      "description": "Manually move furniture, music instruments, art, antiques, boxes, luggage, or other materials to or from a home or dwelling",
      "examples": "Furniture mover, packer, piano mover, art mover",
      "soc_codes": "53-7062"
    },
    {
      "code": "810",
      "category": "Transportation and Delivery",
      "title": "Gas Pump Attendant",
      "description": "Pump gas for customers at a gas station. May also clean the windshield, check the oil level, or check the tire pressure of the customer's car in conjunction with the car being refueled",
      "examples": "Gas pumper",
      "soc_codes": "53-6031"
    }
  ]
})
