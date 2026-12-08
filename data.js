/* =========================================================
   Synthetic Civic Data & Presets for Project Swachh: Jabalpur
   18 Verified Jabalpur Localities across 5 Municipal Zones
   Zero paid APIs — all baseline data simulated for prototype demo
   ========================================================= */

window.SWACHH_DATA = {
  center: [23.1815, 79.9864],
  defaultZoom: 12,

  geofenceBounds: {
    minLat: 23.10,
    maxLat: 23.25,
    minLng: 79.86,
    maxLng: 80.02
  },

  depot: {
    id: "JMC-DEPOT",
    lat: 23.1686,
    lng: 79.9318,
    nameEn: "Central Dispatch Depot (Prototype)",
    nameHi: "केंद्रीय डिस्पैच डिपो (प्रोटोटाइप)"
  },

  zones: [
    {
      id: "west",
      shortEn: "West / Garha",
      shortHi: "पश्चिम / गढ़ा",
      nameEn: "West & Shakti Nagar Zone",
      nameHi: "पश्चिम व शक्ति नगर ज़ोन",
      truckEn: "West Zone Truck #1",
      truckHi: "पश्चिम ज़ोन ट्रक #1",
      baseEfficiencyPct: 83
    },
    {
      id: "central",
      shortEn: "Central",
      shortHi: "मध्य क्षेत्र",
      nameEn: "Central & Commercial Zone",
      nameHi: "मध्य व व्यावसायिक ज़ोन",
      truckEn: "Central Zone Truck #2",
      truckHi: "मध्य ज़ोन ट्रक #2",
      baseEfficiencyPct: 87
    },
    {
      id: "south",
      shortEn: "South / Cantt",
      shortHi: "दक्षिण / कैंट",
      nameEn: "South & Cantt Zone",
      nameHi: "दक्षिण व कैंट ज़ोन",
      truckEn: "South Zone Truck #3",
      truckHi: "दक्षिण ज़ोन ट्रक #3",
      baseEfficiencyPct: 91
    },
    {
      id: "north",
      shortEn: "North / Adhartal",
      shortHi: "उत्तर / अधारताल",
      nameEn: "North & Adhartal Zone",
      nameHi: "उत्तर व अधारताल ज़ोन",
      truckEn: "North Zone Truck #4",
      truckHi: "उत्तर ज़ोन ट्रक #4",
      baseEfficiencyPct: 79
    },
    {
      id: "vijay_nagar",
      shortEn: "Vijay Nagar",
      shortHi: "विजय नगर",
      nameEn: "New Jabalpur & Vijay Nagar Zone",
      nameHi: "नया जबलपुर व विजय नगर ज़ोन",
      truckEn: "Vijay Nagar Truck #5",
      truckHi: "विजय नगर ट्रक #5",
      baseEfficiencyPct: 89
    }
  ],

  localities: [
    // West & Shakti Nagar Zone
    { id: "Badanpur", zoneId: "west", lat: 23.1485, lng: 79.9082, ward: "Ward 48", wardHi: "वार्ड 48", lowLying: true },
    { id: "Shakti Nagar", zoneId: "west", lat: 23.1512, lng: 79.9145, ward: "Ward 46", wardHi: "वार्ड 46", lowLying: false },
    { id: "Garha", zoneId: "west", lat: 23.1448, lng: 79.8962, ward: "Ward 51", wardHi: "वार्ड 51", lowLying: true },
    { id: "Madan Mahal", zoneId: "west", lat: 23.1565, lng: 79.9198, ward: "Ward 45", wardHi: "वार्ड 45", lowLying: false },
    { id: "Tilwara Ghat", zoneId: "west", lat: 23.1125, lng: 79.8824, ward: "Ward 54", wardHi: "वार्ड 54", lowLying: true },

    // Central & Commercial Zone
    { id: "Wright Town", zoneId: "central", lat: 23.1642, lng: 79.9278, ward: "Ward 24", wardHi: "वार्ड 24", lowLying: true },
    { id: "Napier Town", zoneId: "central", lat: 23.1668, lng: 79.9395, ward: "Ward 26", wardHi: "वार्ड 26", lowLying: false },
    { id: "Civic Center / Marhatal", zoneId: "central", lat: 23.1695, lng: 79.9348, ward: "Ward 28", wardHi: "वार्ड 28", lowLying: false },
    { id: "Russel Chowk", zoneId: "central", lat: 23.1625, lng: 79.9362, ward: "Ward 27", wardHi: "वार्ड 27", lowLying: false },
    { id: "Gol Bazar", zoneId: "central", lat: 23.1718, lng: 79.9315, ward: "Ward 25", wardHi: "वार्ड 25", lowLying: false },

    // South & Cantt Zone
    { id: "Sadar Bazar", zoneId: "south", lat: 23.1558, lng: 79.9515, ward: "Cantt / Ward 31", wardHi: "कैंट / वार्ड 31", lowLying: false },
    { id: "Gwarighat", zoneId: "south", lat: 23.1195, lng: 79.9268, ward: "Ward 52", wardHi: "वार्ड 52", lowLying: true },
    { id: "Rampur", zoneId: "south", lat: 23.1385, lng: 79.9255, ward: "Ward 49", wardHi: "वार्ड 49", lowLying: false },

    // North & Adhartal Zone
    { id: "Adhartal", zoneId: "north", lat: 23.2045, lng: 79.9482, ward: "Ward 68", wardHi: "वार्ड 68", lowLying: false },
    { id: "Ranjhi", zoneId: "north", lat: 23.1895, lng: 79.9985, ward: "Ward 71", wardHi: "वार्ड 71", lowLying: false },
    { id: "Gohalpur", zoneId: "north", lat: 23.1862, lng: 79.9295, ward: "Ward 60", wardHi: "वार्ड 60", lowLying: false },

    // New Jabalpur & Vijay Nagar Zone
    { id: "Vijay Nagar", zoneId: "vijay_nagar", lat: 23.1825, lng: 79.9045, ward: "Ward 57", wardHi: "वार्ड 57", lowLying: false },
    { id: "Dhanwantari Nagar", zoneId: "vijay_nagar", lat: 23.1535, lng: 79.8842, ward: "Ward 55", wardHi: "वार्ड 55", lowLying: false }
  ],

  weatherFallback: {
    temperature: 24.5,
    humidity: 62,
    rainMm: 0,
    isFallback: true
  },

  aqiFallback: {
    usAqi: 74,
    pm25: 22.4,
    pm10: 48.1
  },

  initialHotspots: [
    {
      id: "HSP-01",
      trackingId: "#JBP-101",
      locality: "Badanpur",
      zoneId: "west",
      lat: 23.1485,
      lng: 79.9082,
      wasteType: "Wet",
      status: "Overflowing",
      descriptionEn: "Community bin near Badanpur Main Road overflowing since morning (simulated baseline).",
      descriptionHi: "बदनपुर मुख्य मार्ग के पास सामुदायिक कचरा पेटी सुबह से भरी हुई है (सिम्युलेटेड)।",
      offsetMs: 25 * 60 * 1000
    },
    {
      id: "HSP-02",
      trackingId: "#JBP-102",
      locality: "Shakti Nagar",
      zoneId: "west",
      lat: 23.1512,
      lng: 79.9145,
      wasteType: "Dry",
      status: "Collection Scheduled",
      descriptionEn: "Plastic & packaging pile near Shakti Nagar Crossing; simulated pickup at 2:00 PM.",
      descriptionHi: "शक्ति नगर चौराहे के पास प्लास्टिक कचरा; दोपहर 2:00 बजे पिकअप निर्धारित (सिम्युलेटेड)।",
      offsetMs: 60 * 60 * 1000
    },
    {
      id: "HSP-03",
      trackingId: "#JBP-103",
      locality: "Wright Town",
      zoneId: "central",
      lat: 23.1642,
      lng: 79.9278,
      wasteType: "Construction",
      status: "Overflowing",
      descriptionEn: "Renovation debris blocking roadside drain near Wright Town Stadium lane (simulated baseline).",
      descriptionHi: "राइट टाउन स्टेडियम गली के पास निर्माण मलबे से नाली अवरुद्ध (सिम्युलेटेड)।",
      offsetMs: 2 * 60 * 60 * 1000
    },
    {
      id: "HSP-04",
      trackingId: null,
      locality: "Sadar Bazar",
      zoneId: "south",
      lat: 23.1558,
      lng: 79.9515,
      wasteType: "Wet",
      status: "Cleared",
      descriptionEn: "Sadar Bazar food-lane bins emptied and sanitized during morning round (simulated).",
      descriptionHi: "सदर बाजार फूड लेन की कचरा पेटियां सुबह के राउंड में साफ की गईं (सिम्युलेटेड)।",
      offsetMs: 3 * 60 * 60 * 1000
    },
    {
      id: "HSP-05",
      trackingId: null,
      locality: "Vijay Nagar",
      zoneId: "vijay_nagar",
      lat: 23.1825,
      lng: 79.9045,
      wasteType: "Dry",
      status: "Collection Scheduled",
      descriptionEn: "Segregated dry waste sacks near Vijay Nagar Zero Degree awaiting MRF pickup (simulated).",
      descriptionHi: "विजय नगर में अलग किया गया सूखा कचरा संग्रहण वाहन की प्रतीक्षा में (सिम्युलेटेड)।",
      offsetMs: 3 * 60 * 60 * 1000
    },
    {
      id: "HSP-06",
      trackingId: null,
      locality: "Civic Center / Marhatal",
      zoneId: "central",
      lat: 23.1695,
      lng: 79.9348,
      wasteType: "Dry",
      status: "Cleared",
      descriptionEn: "Commercial market packaging waste cleared during morning sweep (simulated).",
      descriptionHi: "सिविक सेंटर व्यावसायिक क्षेत्र का कचरा सुबह की सफाई में हटाया गया (सिम्युलेटेड)।",
      offsetMs: 4 * 60 * 60 * 1000
    },
    {
      id: "HSP-07",
      trackingId: null,
      locality: "Adhartal",
      zoneId: "north",
      lat: 23.2045,
      lng: 79.9482,
      wasteType: "Hazardous",
      status: "Overflowing",
      descriptionEn: "Discarded fluorescent tubes and battery packs spotted near Adhartal Tiraha (simulated).",
      descriptionHi: "अधारताल तिराहे के पास खराब ट्यूबलाइट और बैटरी पैक पड़े हैं (सिम्युलेटेड)।",
      offsetMs: 5 * 60 * 60 * 1000
    },
    {
      id: "HSP-08",
      trackingId: null,
      locality: "Gwarighat",
      zoneId: "south",
      lat: 23.1195,
      lng: 79.9268,
      wasteType: "Wet",
      status: "Overflowing",
      descriptionEn: "Narmada ghat floral & organic bin approaching capacity near Gwarighat (simulated).",
      descriptionHi: "ग्वारीघाट के पास फूल व जैविक कचरा पेटी भरने की कगार पर है (सिम्युलेटेड)।",
      offsetMs: 4.5 * 60 * 60 * 1000
    },
    {
      id: "HSP-09",
      trackingId: null,
      locality: "Ranjhi",
      zoneId: "north",
      lat: 23.1895,
      lng: 79.9985,
      wasteType: "Dry",
      status: "Collection Scheduled",
      descriptionEn: "Ranjhi main bazaar dry waste collection cart scheduled for afternoon shift (simulated).",
      descriptionHi: "रांझी मुख्य बाजार में सूखे कचरे का संग्रहण दोपहर की पाली में निर्धारित (सिम्युलेटेड)।",
      offsetMs: 5.5 * 60 * 60 * 1000
    },
    {
      id: "HSP-10",
      trackingId: null,
      locality: "Garha",
      zoneId: "west",
      lat: 23.1448,
      lng: 79.8962,
      wasteType: "Wet",
      status: "Overflowing",
      descriptionEn: "Vegetable market organic waste pile near Garha Bajrang Nagar (simulated).",
      descriptionHi: "गढ़ा सब्जी मंडी के पास जैविक कचरे का ढेर जमा है (सिम्युलेटेड)।",
      offsetMs: 3.5 * 60 * 60 * 1000
    },
    {
      id: "HSP-11",
      trackingId: null,
      locality: "Dhanwantari Nagar",
      zoneId: "vijay_nagar",
      lat: 23.1535,
      lng: 79.8842,
      wasteType: "Construction",
      status: "Cleared",
      descriptionEn: "Roadside construction rubble cleared from Dhanwantari Nagar sector B (simulated).",
      descriptionHi: "धन्वंतरि नगर सेक्टर बी से सड़क किनारे का मलबा साफ किया गया (सिम्युलेटेड)।",
      offsetMs: 6 * 60 * 60 * 1000
    },
    {
      id: "HSP-12",
      trackingId: null,
      locality: "Gol Bazar",
      zoneId: "central",
      lat: 23.1718,
      lng: 79.9315,
      wasteType: "Wet",
      status: "Cleared",
      descriptionEn: "Gol Bazar perimeter bins sanitized and compost waste collected (simulated).",
      descriptionHi: "गोल बाजार की कचरा पेटियां साफ कर जैविक कचरा उठाया गया (सिम्युलेटेड)।",
      offsetMs: 6.5 * 60 * 60 * 1000
    }
  ],

  sorterPresets: [
    {
      id: "plastic-bottle",
      nameEn: "Plastic Bottle",
      nameHi: "प्लास्टिक की बोतल",
      categoryKey: "catDry",
      binColor: "blue",
      binKey: "binBlueLabel",
      icon: "🧴",
      confidence: 97,
      instructionsEn: "Empty any remaining liquid, crush the PET bottle to save space, keep the cap on, and drop it into the Blue Dry Waste Bin.",
      instructionsHi: "बचा हुआ तरल खाली करें, जगह बचाने के लिए बोतल को दबाएं, ढक्कन बंद रखें और नीले सूखे कचरे के डस्टबिन में डालें।",
      tipEn: "Recycling Tip: Clean PET bottles can be routed to local Material Recovery Facilities (MRF).",
      tipHi: "रीसाइक्लिंग टिप: साफ प्लास्टिक बोतलें स्थानीय MRF केंद्रों में रीसाइक्लिंग के लिए भेजी जा सकती हैं।",
      svgMarkup: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#EFF6FF'/><rect x='49' y='16' width='22' height='10' rx='3' fill='#1D4ED8'/><path d='M45 30h30l6 14v52a8 8 0 0 1-8 8H47a8 8 0 0 1-8-8V44l6-14z' fill='#93C5FD' stroke='#1D4ED8' stroke-width='3'/><rect x='42' y='56' width='36' height='20' rx='3' fill='#FFFFFF' opacity='0.9'/><text x='60' y='70' font-family='sans-serif' font-size='10' font-weight='bold' text-anchor='middle' fill='#1D4ED8'>PET</text></svg>`
    },
    {
      id: "vegetable-peels",
      nameEn: "Vegetable Peels",
      nameHi: "सब्जियों के छिलके",
      categoryKey: "catWet",
      binColor: "green",
      binKey: "binGreenLabel",
      icon: "🥕",
      confidence: 99,
      instructionsEn: "Drain excess water, keep free from plastic bags, and place organic kitchen scraps in the Green Wet Waste Bin for composting.",
      instructionsHi: "अतिरिक्त पानी निकाल दें, प्लास्टिक थैली अलग रखें और खाद बनाने के लिए इसे हरे गीले कचरे के डस्टबिन में डालें।",
      tipEn: "Composting Tip: Segregated wet waste helps produce organic manure in ward composters.",
      tipHi: "कम्पोस्ट टिप: अलग किया गया गीला कचरा वार्ड कम्पोस्टर में जैविक खाद बनाने के काम आता है।",
      svgMarkup: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#F0FDF4'/><path d='M36 74c8-20 28-34 46-30-2 20-16 38-36 42-6 1-12-5-10-12z' fill='#F97316' stroke='#15803D' stroke-width='3'/><path d='M78 44c4-8 12-12 18-10-2 8-8 14-16 14' fill='#22C55E'/><circle cx='46' cy='84' r='10' fill='#84CC16' stroke='#15803D' stroke-width='2.5'/></svg>`
    },
    {
      id: "old-battery",
      nameEn: "Old Battery",
      nameHi: "पुरानी बैटरी",
      categoryKey: "catHazardous",
      binColor: "red",
      binKey: "binRedLabel",
      icon: "🔋",
      confidence: 98,
      instructionsEn: "Do NOT mix with household trash. Tape the battery terminals and deposit in the Red Hazardous Bin or an authorized e-waste drop box.",
      instructionsHi: "इसे घरेलू कचरे में न मिलाएं। बैटरी के सिरों पर टेप लगाएं और लाल खतरनाक कचरा डस्टबिन या ई-कचरा बॉक्स में डालें।",
      tipEn: "Watershed Tip: Prevents toxic heavy-metal runoff into Narmada tributaries during monsoon.",
      tipHi: "जल सुरक्षा टिप: मानसून में नर्मदा की सहायक नदियों में जहरीले रसायनों के रिसाव को रोकता है।",
      svgMarkup: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#FEF2F2'/><rect x='48' y='20' width='24' height='8' rx='2' fill='#991B1B'/><rect x='36' y='28' width='48' height='68' rx='8' fill='#FCA5A5' stroke='#B91C1C' stroke-width='3'/><path d='M63 44L50 64h11l-4 18 14-21H60l3-17z' fill='#B91C1C'/></svg>`
    },
    {
      id: "cardboard-box",
      nameEn: "Cardboard Box",
      nameHi: "गत्ते का डिब्बा",
      categoryKey: "catDry",
      binColor: "blue",
      binKey: "binBlueLabel",
      icon: "📦",
      confidence: 95,
      instructionsEn: "Remove packing tape if possible, flatten the cardboard box completely so it stays dry, and place it in the Blue Dry Waste Bin.",
      instructionsHi: "पैकिंग टेप हटा दें, गत्ते के डिब्बे को मोड़कर समतल करें ताकि वह सूखा रहे और नीले डस्टबिन में डालें।",
      tipEn: "Dry Waste Tip: Clean flattened cardboard can also be handed directly to door-to-door dry-waste collectors.",
      tipHi: "सूखा कचरा टिप: साफ और सूखा गत्ता घर-घर आने वाले स्वच्छता वाहन को सीधे भी दिया जा सकता है।",
      svgMarkup: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='18' fill='#EFF6FF'/><polygon points='60,24 94,40 60,56 26,40' fill='#FDE68A' stroke='#B45309' stroke-width='2.5'/><polygon points='26,40 60,56 60,94 26,78' fill='#F59E0B' stroke='#B45309' stroke-width='2.5'/><polygon points='94,40 60,56 60,94 94,78' fill='#D97706' stroke='#B45309' stroke-width='2.5'/></svg>`
    }
  ],

  civicRanks: [
    { level: 1, min: 0, icon: "🌱", nameEn: "Swachh Rookie", nameHi: "स्वच्छ शुरुआत", shortEn: "L1 Rookie", shortHi: "L1 शुरुआत" },
    { level: 2, min: 150, icon: "🛡️", nameEn: "Ward Guardian", nameHi: "वार्ड प्रहरी", shortEn: "L2 Guardian", shortHi: "L2 प्रहरी" },
    { level: 3, min: 300, icon: "🌊", nameEn: "Narmada Eco-Warrior", nameHi: "नर्मदा पर्यावरण योद्धा", shortEn: "L3 Warrior", shortHi: "L3 योद्धा" },
    { level: 4, min: 500, icon: "🏆", nameEn: "Jabalpur Cleanliness Champion", nameHi: "जबलपुर स्वच्छता चैंपियन", shortEn: "L4 Champion", shortHi: "L4 चैंपियन" }
  ],

  wardLeaderboardBaseline: [
    { locality: "Vijay Nagar", baseScore: 1540 },
    { locality: "Sadar Bazar", baseScore: 1480 },
    { locality: "Shakti Nagar", baseScore: 1420 },
    { locality: "Wright Town", baseScore: 1310 },
    { locality: "Adhartal", baseScore: 1190 }
  ],

  rewardBadges: [
    {
      id: "reward-compost",
      icon: "🌱",
      cost: 100,
      nameEn: "Free Compost Bag from Jabalpur Nursery",
      nameHi: "जबलपुर नर्सरी से मुफ़्त कम्पोस्ट बैग",
      descEn: "Simulated local nursery pickup voucher",
      descHi: "सिम्युलेटेड स्थानीय नर्सरी वाउचर"
    },
    {
      id: "reward-ecocafe",
      icon: "☕",
      cost: 200,
      nameEn: "20% Discount Voucher at Local Eco-Cafes",
      nameHi: "स्थानीय इको-कैफे में 20% छूट वाउचर",
      descEn: "Simulated green partner café perk",
      descHi: "सिम्युलेटेड ग्रीन पार्टनर कैफे लाभ"
    },
    {
      id: "reward-cert",
      icon: "📜",
      cost: 350,
      isCertificate: true,
      nameEn: "Digital \"Swachh Jabalpur\" Volunteer Certificate",
      nameHi: "डिजिटल \"स्वच्छ जबलपुर\" स्वयंसेवक प्रमाणपत्र",
      descEn: "Downloadable/printable simulated civic badge & ID",
      descHi: "डाउनलोड/प्रिंट योग्य सिम्युलेटेड नागरिक प्रमाणपत्र"
    }
  ],

  sampleComplaintPhotoSvg: "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
      <rect width="320" height="200" fill="#ecfdf5"/>
      <rect x="0" y="145" width="320" height="55" fill="#cbd5e1"/>
      <rect x="115" y="75" width="90" height="82" rx="8" fill="#15803d"/>
      <rect x="108" y="65" width="104" height="14" rx="5" fill="#14532d"/>
      <circle cx="140" cy="60" r="14" fill="#94a3b8"/>
      <circle cx="165" cy="55" r="16" fill="#64748b"/>
      <circle cx="188" cy="62" r="12" fill="#f59e0b"/>
      <text x="160" y="180" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle" fill="#334155">Simulated Civic Snapshot • Jabalpur</text>
    </svg>`
  )
};
