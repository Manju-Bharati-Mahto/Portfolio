export type Topic = {
  id: string;
  name: string;
  heads: string[];
  modifiers: string[];
  leaders: string[];
  stems: string[];
  cpc: number;
  season: number[];
  popularity: number;
  signals: string[];
};


export const TOPICS: Topic[] = [
  {
    id: "education",
    name: "Education",
    heads: ["online courses", "mba", "engineering colleges", "university admission", "scholarships", "b tech", "data science course", "mba colleges", "nursing course", "law school", "medical college", "distance learning", "study abroad", "entrance exam", "phd programs", "certificate courses", "mbbs", "college rankings", "computer science degree", "business school", "online degree", "diploma courses", "pharmacy college", "hotel management course", "fashion design course", "ielts coaching", "gre preparation", "bba", "bca", "cyber security course"],
    modifiers: ["admission", "fees", "eligibility", "syllabus", "placements", "ranking", "cut off", "scholarship", "hostel", "courses", "application form", "last date", "entrance exam", "duration", "salary after", "scope", "colleges in india", "online", "near me", "for international students"],
    leaders: ["coursenest.example", "learnwell.example", "openlecture.example", "brightlessons.example", "campuscompass.example@IN", "collegefinder.example@IN", "degreeguide.example@IN", "unirankings.example", "lakeside-university.demo@IN", "hillview-university.demo@IN", "northgate-college.demo@IN", "skilltrack.example@IN", "certifynow.example", "admissionsdesk.example@IN", "classnotes.example", "examready.example@IN"],
    stems: ["study", "edu", "learn", "campus", "course", "class", "tutor", "college", "scholar", "exam", "degree", "academy"],
    cpc: 3.2,
    season: [0.95, 0.9, 0.95, 1.0, 1.15, 1.3, 1.25, 1.1, 0.95, 0.85, 0.8, 0.8],
    popularity: 1,
    signals: ["university", "college", "school", "edu", "academy", "institute", "learn", "course", "study", "campus", "tutor", "exam", "ac", "btech", "mtech"],
  },
  {
    id: "fashion",
    name: "Fashion & Apparel",
    heads: ["running shoes", "sneakers", "dresses", "jeans", "t shirts", "handbags", "watches", "sunglasses", "jackets", "boots", "kurta", "saree", "hoodies", "sandals", "wallets", "backpacks", "jewelry", "leggings", "formal shoes", "sports bra", "swimsuits", "winter coats", "linen shirts", "wedding dresses"],
    modifiers: ["for women", "for men", "for kids", "sale", "online", "brands", "size chart", "under 50", "black", "white", "leather", "cotton", "near me", "discount code", "outfit ideas", "wide fit", "waterproof", "casual", "designer", "plus size"],
    leaders: ["boxmart.example", "stridewear.example", "threestripe-shop.example", "threadhouse.example", "wardrobely.example", "stylecart.example@IN", "trendrack.example@GB", "northstreet.example", "shoebarn.example", "looklane.example@IN", "basicsco.example"],
    stems: ["style", "wear", "closet", "fashion", "thread", "stitch", "vogue", "outfit", "trend", "chic", "attire", "boutique"],
    cpc: 1.4,
    season: [0.9, 0.85, 0.95, 1.0, 1.0, 0.95, 0.95, 1.0, 1.0, 1.05, 1.35, 1.4],
    popularity: 1.3,
    signals: ["shoe", "shoes", "fashion", "wear", "cloth", "apparel", "style", "boutique", "dress", "jeans", "shop", "store", "outfit"],
  },
  {
    id: "software",
    name: "Software & SaaS",
    heads: ["crm software", "project management tool", "email marketing software", "vpn", "antivirus", "web hosting", "website builder", "password manager", "cloud storage", "accounting software", "video editing software", "note taking app", "hr software", "help desk software", "ai writing tool", "chatbot", "invoice software", "payroll software", "time tracking app", "erp software", "screen recorder", "pdf editor"],
    modifiers: ["for small business", "free", "pricing", "reviews", "alternatives", "open source", "for mac", "for windows", "comparison", "features", "trial", "enterprise", "api", "integrations", "for startups", "download", "login", "tutorial", "vs", "best"],
    leaders: ["leadpilot.example", "salesgrid.example", "taskboard.example", "planwise.example", "softreviews.example", "appmatch.example", "flowlink.example", "teamdocs.example", "notekeep.example", "mailbird-pro.example", "hostfast.example", "sitekit.example", "pagebuilder.example", "techbench.example", "gadgetpost.example", "suitecloud.example@IN"],
    stems: ["soft", "app", "cloud", "stack", "flow", "desk", "base", "sync", "logic", "byte", "dev", "code"],
    cpc: 8.5,
    season: [1.05, 1.05, 1.05, 1.0, 1.0, 0.95, 0.9, 0.95, 1.0, 1.05, 1.0, 0.9],
    popularity: 0.9,
    signals: ["app", "soft", "software", "cloud", "tech", "saas", "hq", "dev", "code", "io", "ai", "data", "labs", "stack"],
  },
  {
    id: "marketing",
    name: "Digital Marketing",
    heads: ["seo", "keyword research", "backlinks", "digital marketing", "content marketing", "social media marketing", "google ads", "link building", "local seo", "technical seo", "seo audit", "ppc", "marketing automation", "conversion rate optimization", "google analytics", "on page seo", "affiliate marketing", "influencer marketing", "landing page", "email marketing"],
    modifiers: ["tools", "course", "agency", "services", "strategy", "checklist", "tips", "for beginners", "certification", "examples", "salary", "jobs", "pricing", "near me", "free", "template", "report", "software", "company", "tutorial"],
    leaders: ["rankscope.example", "linkmetrics.example", "searchwise.example", "serpjournal.example", "backlinkclass.example", "growthnotes.example", "inboundlab.example", "searchdaily.example", "adwordsmith.example", "pluginseo.example", "sitewatch.example", "socialdeck.example", "postplan.example"],
    stems: ["rank", "seo", "growth", "market", "lead", "funnel", "click", "serp", "brand", "promo", "digital", "traffic"],
    cpc: 7.2,
    season: [1.05, 1.05, 1.05, 1.0, 1.0, 0.95, 0.9, 0.95, 1.0, 1.05, 1.0, 0.9],
    popularity: 0.7,
    signals: ["seo", "marketing", "agency", "digital", "media", "rank", "growth", "ads", "brand", "social"],
  },
  {
    id: "travel",
    name: "Travel",
    heads: ["cheap flights", "hotels", "vacation packages", "travel insurance", "car rental", "things to do", "beach resorts", "honeymoon destinations", "visa", "cruise", "hostels", "tour packages", "road trip", "travel deals", "best time to visit", "itinerary", "train tickets", "holiday homes", "all inclusive resorts", "weekend getaways"],
    modifiers: ["in goa", "in paris", "in bali", "in dubai", "in london", "in new york", "near me", "for couples", "for families", "cheap", "luxury", "last minute", "deals", "booking", "reviews", "2026", "from delhi", "from london", "packages", "with pool"],
    leaders: ["staybook.example", "tripfinder.example", "traveltalk.example", "homestays.example", "farewatch.example", "flightscan.example@GB", "lonelyroads.example", "yatranow.example@IN", "roomdeals.example", "restly.example", "getawaymag.example", "cityguides.example"],
    stems: ["trip", "travel", "tour", "wander", "journey", "voyage", "roam", "getaway", "holiday", "nomad", "jet", "passport"],
    cpc: 1.9,
    season: [0.85, 0.85, 1.0, 1.05, 1.15, 1.3, 1.35, 1.2, 0.95, 0.85, 0.8, 0.95],
    popularity: 1.2,
    signals: ["travel", "trip", "tour", "hotel", "holiday", "vacation", "flight", "resort", "journey", "voyage", "stay"],
  },
  {
    id: "finance",
    name: "Finance",
    heads: ["credit card", "personal loan", "mortgage rates", "home loan", "savings account", "stock market", "mutual funds", "life insurance", "car insurance", "bitcoin price", "tax calculator", "retirement planning", "budgeting", "credit score", "investing", "fixed deposit", "gold price", "health insurance", "trading app", "business loan", "student loan"],
    modifiers: ["interest rates", "calculator", "for bad credit", "online", "apply", "eligibility", "today", "comparison", "best", "for beginners", "rewards", "no annual fee", "emi", "benefits", "for students", "tax benefits", "documents required", "rates", "near me", "app"],
    leaders: ["moneywise.example", "ratecheck.example", "investbasics.example", "ledgerpost.example", "stockcircle.example", "paisapoint.example@IN", "marketwatcher.example", "fundline.example", "coverfinder.example@IN", "scorekeeper.example", "tradecorner.example@IN", "bankbranch.example"],
    stems: ["money", "cash", "fin", "wealth", "invest", "credit", "loan", "fund", "capital", "coin", "budget", "bank"],
    cpc: 14,
    season: [1.15, 1.1, 1.05, 1.0, 0.95, 0.95, 0.95, 0.95, 1.0, 1.0, 0.95, 0.95],
    popularity: 1.1,
    signals: ["bank", "finance", "money", "loan", "credit", "invest", "capital", "fund", "wealth", "pay", "insurance", "coin", "tax"],
  },
  {
    id: "health",
    name: "Health & Wellness",
    heads: ["weight loss", "diabetes", "high blood pressure", "back pain", "anxiety", "keto diet", "vitamin d", "headache", "pregnancy", "sleep", "hair loss", "yoga", "meditation", "protein", "cholesterol", "thyroid", "migraine", "therapy", "intermittent fasting", "gut health"],
    modifiers: ["symptoms", "treatment", "causes", "diet", "exercises", "home remedies", "medicine", "test", "in women", "in men", "foods", "tips", "chart", "levels", "doctor near me", "supplements", "natural", "for beginners", "side effects", "how to"],
    leaders: ["healthnotes.example", "askclinic.example", "carefacts.example", "medtopics.example", "wellpath.example", "bodybasics.example", "everydaycare.example", "mindmatters.example", "docfinder.example@IN", "pharmadoor.example@IN", "nursehelp.example@GB"],
    stems: ["health", "care", "well", "vital", "cure", "med", "body", "life", "fit", "clinic", "heal", "pulse"],
    cpc: 3.8,
    season: [1.3, 1.15, 1.05, 1.0, 1.0, 0.95, 0.9, 0.9, 0.95, 0.95, 0.9, 0.85],
    popularity: 1.3,
    signals: ["health", "care", "clinic", "hospital", "med", "doctor", "pharma", "wellness", "cure", "dental", "therapy", "fit"],
  },
  {
    id: "food",
    name: "Food & Recipes",
    heads: ["recipes", "chicken recipes", "pasta", "pizza", "cake recipe", "vegan recipes", "air fryer recipes", "biryani", "soup", "salad", "breakfast ideas", "smoothie", "cookies", "bread", "curry", "dinner ideas", "meal prep", "food delivery", "coffee", "restaurants"],
    modifiers: ["recipe", "easy", "healthy", "near me", "without oven", "for kids", "indian style", "quick", "vegetarian", "calories", "ingredients", "at home", "step by step", "with chicken", "for weight loss", "keto", "gluten free", "best", "open now", "delivery"],
    leaders: ["recipebox.example", "tableside.example", "goodplate.example", "foodlab.example", "quickbites.example", "simplykitchen.example", "homecook.example@GB", "spicetrail.example@IN", "menumap.example@IN", "dinnerdash.example", "baketime.example"],
    stems: ["cook", "kitchen", "chef", "recipe", "taste", "spice", "bake", "feast", "bite", "flavor", "dish", "yum"],
    cpc: 0.9,
    season: [1.0, 0.95, 0.95, 0.95, 0.95, 0.9, 0.9, 0.9, 0.95, 1.05, 1.25, 1.3],
    popularity: 1.4,
    signals: ["food", "recipe", "kitchen", "cook", "chef", "bake", "restaurant", "cafe", "eat", "taste", "pizza", "coffee"],
  },
  {
    id: "home",
    name: "Home & Garden",
    heads: ["kitchen remodel", "bathroom ideas", "paint colors", "flooring", "roofing", "plumber", "electrician", "furniture", "sofa", "mattress", "curtains", "lighting", "garden", "landscaping", "home decor", "wallpaper", "tiles", "air conditioner", "water heater", "solar panels"],
    modifiers: ["ideas", "near me", "cost", "for small spaces", "modern", "diy", "cheap", "installation", "reviews", "best", "for living room", "for bedroom", "online", "sale", "designs", "contractors", "2026 trends", "brands", "repair", "price"],
    leaders: ["buildmart.example", "homefix.example", "houseideas.example", "flatpack.example", "gardenpost.example", "decorbook.example", "handyhub.example", "roomcraft.example@IN", "paintshelf.example"],
    stems: ["home", "decor", "nest", "cozy", "casa", "habitat", "interior", "craft", "build", "fix", "garden", "room"],
    cpc: 3.1,
    season: [0.85, 0.9, 1.05, 1.15, 1.2, 1.15, 1.05, 1.0, 0.95, 0.95, 0.9, 0.85],
    popularity: 1,
    signals: ["home", "decor", "interior", "furniture", "garden", "build", "roof", "paint", "plumb", "design", "living", "casa"],
  },
  {
    id: "careers",
    name: "Jobs & Careers",
    heads: ["jobs", "remote jobs", "resume", "cover letter", "interview questions", "salary", "internship", "work from home jobs", "part time jobs", "government jobs", "freelance", "career change", "job search", "resume template", "software engineer jobs", "data analyst jobs", "nursing jobs", "teacher jobs"],
    modifiers: ["near me", "for freshers", "for students", "in bangalore", "in london", "in new york", "remote", "entry level", "sample", "examples", "format", "tips", "2026", "hiring", "online", "no experience", "apply", "salary", "questions and answers", "for experienced"],
    leaders: ["jobpond.example", "careerlink.example", "salaryscope.example", "rozgaar.example@IN", "hireboard.example", "resumeshelf.example", "gigmarket.example", "talentport.example", "interviewprep.example@IN", "officejobs.example"],
    stems: ["job", "career", "hire", "work", "talent", "resume", "staff", "recruit", "gig", "skill", "role", "path"],
    cpc: 2.2,
    season: [1.2, 1.1, 1.05, 1.0, 1.0, 0.95, 0.95, 0.95, 1.0, 1.0, 0.9, 0.85],
    popularity: 1.1,
    signals: ["job", "jobs", "career", "careers", "hire", "hiring", "recruit", "talent", "work", "staffing"],
  },
];

export const GIANTS: { domain: string; strength: number; intents: string[] }[] = [
  { domain: "openpedia.example", strength: 0.99, intents: ["informational", "navigational"] },
  { domain: "clipstream.example", strength: 0.99, intents: ["informational", "commercial"] },
  { domain: "forumly.example", strength: 0.97, intents: ["commercial", "informational"] },
  { domain: "askwell.example", strength: 0.9, intents: ["informational"] },
  { domain: "boxmart.example", strength: 0.98, intents: ["transactional", "commercial"] },
  { domain: "pinwall.example", strength: 0.9, intents: ["informational", "commercial"] },
  { domain: "careerlink.example", strength: 0.95, intents: ["informational", "navigational"] },
  { domain: "longread.example", strength: 0.9, intents: ["informational"] },
  { domain: "friendspace.example", strength: 0.97, intents: ["navigational"] },
  { domain: "dailyledger.example", strength: 0.93, intents: ["informational"] },
];

export const LINK_PLATFORMS = ["longread.example", "forumly.example", "careerlink.example", "codeshelf.example", "freeblogs.example", "askwell.example", "pinwall.example", "shortpost.example", "friendspace.example", "openpedia.example", "clipstream.example", "newsletterly.example", "launchlist.example", "trustscore.example", "localfinds.example", "companybase.example", "slidebox.example", "docbin.example", "designfolio.example"];

export const SPAM_STEMS = ["seo-links", "free-backlinks", "casino-bonus", "cheap-pills", "link-directory", "article-spinner", "web-dir", "bulk-links", "top-rank", "crypto-profit", "loan-fast", "replica-watch", "rank-booster", "pr-network"];
export const SPAM_TLDS = [".xyz.example", ".top.example", ".info.example", ".click.example", ".icu.example"];

export const NICHE_SUFFIXES = ["hub", "pro", "guide", "zone", "world", "daily", "insider", "planet", "base", "nation", "pedia", "wise", "central", "point", "corner", "lab", "now", "spot", "mag", "life", "list", "geek", "boss", "direct"];
export const NICHE_PREFIXES = ["the", "my", "go", "get", "true", "smart", "simply", "all", "best", "top", "real", "just", "prime", "urban", "happy", "bright"];
export const NICHE_TLDS = [".example", ".example", ".example", ".demo"];

export const SUFFIX_MODIFIERS = [
  "near me", "online", "for beginners", "for kids", "for women", "for men", "2026", "reviews", "price", "cost", "free", "ideas",
  "tips", "guide", "course", "app", "software", "list", "types", "benefits", "vs", "alternatives", "examples", "meaning",
  "definition", "template", "jobs", "salary", "in india", "uk", "usa", "at home", "for sale", "deals", "coupon", "comparison",
  "pros and cons", "requirements", "tutorial", "pdf", "images", "logo", "open now", "delivery", "rental", "services", "company",
  "brands", "under 100", "for small business", "for students", "checklist", "calculator", "chart", "history", "facts",
  "statistics", "trends", "quotes", "book", "forum", "video", "wholesale", "subscription", "kit", "set", "diy", "near by", "for seniors", "australia", "canada", "dubai", "london", "bangalore", "mumbai", "new york",
];
export const PREFIX_MODIFIERS = [
  "best", "top", "cheap", "affordable", "buy", "types of", "free", "online", "local", "professional", "luxury", "used", "new",
  "custom", "portable", "organic", "natural", "small", "easy", "simple", "premium", "top rated", "how to choose",
];
export const QUESTION_TEMPLATES = [
  "what is {k}", "what is the best {k}", "how much does {k} cost", "is {k} worth it", "how to choose {k}", "where to buy {k}",
  "how does {k} work", "which {k} is best", "why is {k} important", "how to find {k}", "how to get {k}",
  "what are the benefits of {k}", "how long does {k} take", "can you get {k} online", "who offers the best {k}", "are {k} good",
  "how to use {k}", "what to look for in {k}", "when to buy {k}", "is {k} safe", "how to start {k}", "what is {k} used for",
];

export const BRAND_MODIFIERS = [
  "", "login", "reviews", "contact number", "customer care", "near me", "app", "careers", "jobs", "address", "website",
  "official website", "hours", "coupon code", "price", "vs", "complaints", "email", "location", "portal",
];
export const TOPIC_BRAND_MODIFIERS: Record<string, string[]> = {
  education: ["admission", "admission 2026", "fees", "fees structure", "courses", "placement", "ranking", "hostel", "result", "scholarship", "cut off", "campus", "student portal", "erp login", "exam date", "notice", "recruitment", "national ranking", "reviews", "distance education"],
  fashion: ["sale", "store near me", "shoes", "online shopping", "size guide", "return policy", "gift card", "outlet", "new arrivals", "discount code"],
  software: ["pricing", "login", "download", "api", "free trial", "support", "integrations", "alternatives", "documentation", "status"],
  finance: ["login", "customer care number", "credit card", "net banking", "interest rates", "share price", "app download", "branch near me", "ifsc code", "loan"],
  travel: ["booking", "customer care", "flight status", "check in", "refund", "offers", "coupon code", "cancellation", "app", "rewards"],
  health: ["appointment", "doctors", "near me", "contact number", "reviews", "lab test", "pharmacy", "insurance", "careers", "locations"],
  food: ["menu", "near me", "delivery", "order online", "coupon", "franchise", "hours", "prices", "reservations", "offers"],
};

export const SEGMENT_WORDS = [
  "university", "college", "school", "academy", "institute", "global", "online", "digital", "media", "news", "times", "daily",
  "shop", "store", "market", "tech", "soft", "software", "cloud", "labs", "health", "care", "clinic", "travel", "tours",
  "trip", "home", "homes", "realty", "estate", "auto", "cars", "motors", "food", "kitchen", "cafe", "fashion", "style",
  "beauty", "fitness", "sports", "games", "gaming", "finance", "bank", "capital", "money", "legal", "law", "pets", "jobs",
  "career", "careers", "world", "group", "india", "hub", "pro", "zone", "point", "central", "solutions", "services",
  "systems", "network", "design", "studio", "agency", "marketing", "seo", "consulting", "learning", "education", "edu",
  "the", "my", "best", "top", "smart", "green", "blue", "red", "star", "sun", "city", "land", "life", "live", "info",
];

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
