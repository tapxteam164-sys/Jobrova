// Places the parser can recognise when a post has no "Location:" line.
// Add more cities here any time.
export const PLACES = [
  "Abuja", "FCT", "Lagos", "Ikeja", "Lekki", "Victoria Island", "Yaba", "Surulere",
  "Ikoyi", "Ajah", "Ogun", "Abeokuta", "Oyo", "Ibadan", "Osun", "Osogbo", "Ondo",
  "Akure", "Ekiti", "Edo", "Benin City", "Delta", "Warri", "Asaba", "Port Harcourt",
  "Rivers", "Bayelsa", "Yenagoa", "Akwa Ibom", "Uyo", "Cross River", "Calabar",
  "Enugu", "Anambra", "Awka", "Onitsha", "Nnewi", "Imo", "Owerri", "Abia", "Aba",
  "Umuahia", "Ebonyi", "Abakaliki", "Kano", "Kaduna", "Katsina", "Kwara", "Ilorin",
  "Kogi", "Lokoja", "Niger", "Minna", "Benue", "Makurdi", "Plateau", "Jos",
  "Nasarawa", "Lafia", "Taraba", "Jalingo", "Adamawa", "Yola", "Bauchi", "Gombe",
  "Borno", "Maiduguri", "Yobe", "Damaturu", "Jigawa", "Dutse", "Sokoto", "Kebbi",
  "Zamfara", "Gusau",
];

// Job categories. The FIRST category whose pattern matches the job title wins,
// so put more specific categories above general ones.
export const CATEGORIES = [
  ["Graduate & Internship", /trainee|\bintern(ship)?s?\b|\bnysc\b|apprentice|entry[- ]level/i],
  ["IT & Software", /software|developer|programmer|front[- ]?end|back[- ]?end|full[- ]?stack|devops|web (developer|designer)|ui\/ux|\bit (support|officer|manager)|network (engineer|admin)|cyber|data (analyst|scientist|engineer|entry)|machine learning|\bict\b|system admin|\bqa\b|tester/i],
  ["Marketing & Media", /marketing|social media|content|brand|copywrit|creative|graphic|video|editor|\bseo\b|\bpr\b|public relations|communications?|photograph|designer/i],
  ["Sales", /\bsales\b|business development|account (executive|manager)|relationship manager|merchandiser/i],
  ["Customer Service", /customer (service|care|support|experience)|call cent|help ?desk|front desk|receptionist/i],
  ["Finance & Accounting", /account(ant|ing|s)\b|finance|financial|audit|bookkeep|\btax\b|treasury|payroll|cashier|bank(ing|er)?\b|credit|loan officer/i],
  ["Engineering", /engineer|technician|electrician|mechanic|artisan|welder|plumber|surveyor|architect|draughts|fitter|\bhse\b|foreman/i],
  ["Healthcare", /nurse|nursing|doctor|physician|pharmac|medical|health|clinical|laborator|dentist|midwife|therapist|caregiver|radiograph/i],
  ["Admin & HR", /\bhr\b|human resource|admin|secretary|office (assistant|manager)|personal assistant|executive assistant|recruit|operations (manager|officer)/i],
  ["Logistics & Transport", /driver|logistic|dispatch|rider|warehouse|supply chain|store ?keeper|procurement|courier|fleet/i],
  ["Education", /teacher|lecturer|tutor|instructor|school|educator|facilitator/i],
  ["Hospitality", /chef|\bcook\b|waiter|waitress|hotel|restaurant|barista|bartender|kitchen|housekeep|hospitality/i],
  ["Security", /security|\bguard\b/i],
  ["Legal", /lawyer|legal|solicitor|counsel|paralegal|barrister/i],
  ["Construction & Property", /construction|site (manager|supervisor)|quantity surveyor|real estate|property|civil/i],
  ["Management", /manager|director|head of|supervisor|\bgm\b|\bceo\b|\bcoo\b|chief/i],
];

// Words that stay UPPERCASE when we fix an ALL-CAPS title
export const ACRONYMS = new Set([
  "HR", "IT", "QA", "ICT", "CEO", "CFO", "COO", "CTO", "SEO", "UI", "UX", "HSE",
  "QHSE", "NYSC", "ICAN", "SAP", "PR", "CRM", "ERP", "BD", "FMCG", "NGO", "HND", "BSC",
]);
