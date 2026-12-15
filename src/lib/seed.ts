import type { Block, BlockText, BlockType, Page, PageText, Settings } from "./types";

export const defaultSettings: Settings = {
  logo: "/images/emblem-gold.png",
  favicon: "/images/favicon.png",
  phone: "+44 7877 317994",
  whatsapp: "+44 7877 317994",
  email: "info@londonpalms.co.uk",
  address: "167-169 Great Portland Street, 5th Floor, London W1W 5PF",
  companyNo: "16653015",
  instagram: "",
  linkedin: "",
  x: "",
  youtube: "",
  siteUrl: "",
  googleVerification: "",
  bingVerification: "",
  ogImage: "",
};

export const seedMedia = [
  ["/images/emblem-gold.png", "Brand emblem (gold)"],
  ["/images/emblem.png", "Brand emblem"],
  ["/images/brand-crest.jpg", "Brand crest (full)"],
  ["/images/london-thames.jpg", "London & the Thames"],
  ["/images/residence-sunlit.jpg", "Sunlit living room"],
  ["/images/residence-bedroom.jpg", "City bedroom"],
  ["/images/residence-parquet.jpg", "Parquet apartment"],
  ["/images/residence-sitting.jpg", "Sitting room"],
  ["/images/residence-lounge.jpg", "Residence lounge"],
  ["/images/residence-living.jpg", "Open-plan living room"],
  ["/images/home-dining.jpg", "Dining and living room"],
  ["/images/home-views.jpg", "Living room with views"],
  ["/images/home-kitchen.jpg", "Modern kitchen"],
  ["/images/home-study.jpg", "Living room with study"],
  ["/images/home-west-london-house.jpg", "Modern house, West London"],
  ["/images/home-west-london-apartments.jpg", "Modern apartments, West London"],
  ["/images/westminster-sunset.jpg", "Westminster at sunset"],
  ["/images/westminster-day.jpg", "Westminster by day"],
] as const;

export const emptyBlockText = (title = ""): BlockText => ({ eyebrow: "", title, body: "", cta: "", items: "" });

function block(id: string, type: BlockType, en: Partial<BlockText>, ar: Partial<BlockText>, image = ""): Block {
  return { id, type, visible: true, image, en: { ...emptyBlockText(), ...en }, ar: { ...emptyBlockText(), ...ar } };
}

type Copy = [badge: string, headline: string, body: string, cta1: string, cta2: string];
const text = ([badge, headline, body, cta1, cta2]: Copy, brand: string): PageText => ({
  badge, headline, body, cta1, cta2, seoTitle: `${headline} — ${brand}`, seoDesc: body,
});

function page(slug: string, titleEn: string, titleAr: string, en: Copy, ar: Copy, blocks: Block[], published = false, nav = false): Page {
  return { slug, titleEn, titleAr, published, ...(nav && { nav }), en: text(en, "London Palms"), ar: text(ar, "لندن بالمز"), blocks };
}

const hero = (image: string) => block("hero", "hero",
  { title: "Hero", body: "Arabic & English support · Vetted London contractors · Regular photo reports" },
  { title: "القسم الرئيسي", body: "دعم بالعربية والإنجليزية · مقاولون معتمدون في لندن · تقارير مصورة دورية" }, image);
const homes = (): Block => ({
  ...block("homes", "gallery",
    { title: "However you use your London home", items: "A residence you visit part of the year\nA long-term investment\nA property that is currently vacant" },
    { title: "كيفما كان استخدامكم لعقاركم في لندن", items: "مسكن تزورونه جزءاً من العام\nاستثمار طويل الأجل\nعقار شاغر حالياً" }),
  images: ["/images/residence-bedroom.jpg", "/images/residence-parquet.jpg", "/images/residence-sitting.jpg"],
});
const cta = (id: string, en: string, ar: string) =>
  block(id, "cta",
    { title: en, body: "Speak with our bilingual team in English or Arabic, with no obligation.", cta: "Request Consultation" },
    { title: ar, body: "تحدث مع فريقنا بالعربية أو الإنجليزية دون أي التزام.", cta: "اطلب استشارة" });
const pillarsEn = [
  "Property Care & Asset Protection | Structured protection for vacant or occupied residences, ensuring minor issues are resolved before they become costly repairs. | Scheduled inspections & regular visits; Asset protection & periodic photo reports",
  "Maintenance Coordination | Proactive management of your property's upkeep, with qualified local contractors for every specialist trade. | Vetted contractor coordination; Electrical, plumbing, heating & finishes",
  "Refurbishment & Project Management | End-to-end oversight of rehabilitation and renovation works across London. | Refurbishment oversight; Quality control at every stage",
  "Cleaning Services | Regular and one-off cleaning to keep your home ready for you, your guests or new tenants. | Routine & deep cleaning; Pre-arrival & end-of-tenancy cleans",
  "Security Arrangements | Practical measures to keep your property safe and secure while you are away. | Locks, alarms & CCTV arranged with trusted specialists; Security checks during scheduled visits",
  "Gardening & Outdoor Care | Upkeep of gardens, patios and outdoor spaces so your property looks cared for all year round. | Lawn, hedge & planting care; Seasonal tidy-ups & leaf clearance",
].join("\n");
const pillarsAr = [
  "رعاية العقار وحماية الأصول | حماية منظمة للعقارات الشاغرة أو المأهولة، تضمن معالجة المشكلات البسيطة قبل أن تتحول إلى إصلاحات مكلفة. | زيارات تفقدية مجدولة ومنتظمة; حماية الأصول وتقارير مصورة دورية",
  "تنسيق أعمال الصيانة | إدارة استباقية لصيانة عقاركم مع مقاولين محليين مؤهلين في جميع التخصصات. | تنسيق المقاولين المعتمدين; الكهرباء والسباكة والتدفئة والتشطيبات",
  "التجديد وإدارة المشاريع | إشراف متكامل على أعمال التأهيل والتجديد في لندن من البداية حتى التسليم. | الإشراف على التجديد; ضبط الجودة في كل مرحلة",
  "خدمات التنظيف | تنظيف دوري أو لمرة واحدة ليبقى عقاركم جاهزاً لكم أو لضيوفكم أو للمستأجرين الجدد. | تنظيف دوري وتنظيف عميق; تنظيف قبل الوصول وعند انتهاء الإيجار",
  "الترتيبات الأمنية | إجراءات عملية تحافظ على أمان عقاركم وسلامته أثناء غيابكم. | ترتيب الأقفال وأنظمة الإنذار والمراقبة عبر مختصين موثوقين; فحوصات أمنية خلال الزيارات المجدولة",
  "العناية بالحدائق والمساحات الخارجية | صيانة الحدائق والأفنية والمساحات الخارجية ليبدو عقاركم بحالة ممتازة طوال العام. | قص العشب والسياج والعناية بالنباتات; تنظيف موسمي وإزالة أوراق الشجر",
].join("\n");
const stepsEn = [
  "Schedule a Consultation | Speak with our bilingual team in English or Arabic with no commitments or obligations.",
  "Tailored Care Plan | We assess your London residence and set up a custom inspection, maintenance, or refurbishment schedule.",
  "Transparent Reporting | Receive regular field photo reports and single-point oversight while we safeguard your asset.",
].join("\n");
const stepsAr = [
  "احجز استشارة | تحدث مع فريقنا بالعربية أو الإنجليزية دون أي التزامات.",
  "خطة رعاية مخصصة | نقيّم عقاركم في لندن ونضع جدولاً مخصصاً للزيارات التفقدية أو الصيانة أو التجديد.",
  "تقارير شفافة | تصلكم تقارير ميدانية مصورة بانتظام مع جهة إشراف واحدة بينما نحافظ على أصولكم.",
].join("\n");
const whyEn = "Trusted London Presence\nTransparent Reporting\nHigh-Value Property Care\nOverseas Owner Support\nArabic & English Support\nVetted Local Contractors";
const whyAr = "حضور موثوق في لندن\nتقارير شفافة\nرعاية العقارات عالية القيمة\nدعم الملاك في الخارج\nدعم بالعربية والإنجليزية\nمقاولون محليون معتمدون";

const about = () => block("about", "textImage",
  {
    eyebrow: "Welcome to London Palms", title: "Your Local Representative in London", cta: "Book a Consultation",
    body: "We provide peace of mind for overseas property owners and investors through specialised monitoring, management, and asset protection services in London.\n\nWhether your property is for personal use, a long-term investment, or currently vacant, our team acts on your behalf to preserve its condition and enhance its investment value—relieving you of the burden of managing London assets from abroad.",
  },
  {
    eyebrow: "مرحباً بكم في لندن بالمز", title: "ممثلكم المحلي الموثوق في لندن", cta: "احجز استشارة",
    body: "نوفر راحة البال لأصحاب العقارات والمستثمرين في الخارج من خلال خدمات متخصصة لمتابعة وإدارة وحماية الأصول العقارية في لندن.\n\nسواء كان عقاركم للاستخدام الشخصي أو استثماراً طويل الأجل أو شاغراً حالياً، يعمل فريقنا نيابةً عنكم للحفاظ على حالته وتعزيز قيمته الاستثمارية، ويرفع عنكم عبء إدارة عقاراتكم في لندن من الخارج.",
  }, "/images/london-thames.jpg");
const offer = () => block("offer", "services",
  { eyebrow: "What We Offer", title: "Property Care, Maintenance & Project Management", cta: "Request Consultation", items: pillarsEn },
  { eyebrow: "خدماتنا", title: "رعاية العقارات والصيانة وإدارة المشاريع", cta: "اطلب استشارة", items: pillarsAr });
const how = () => block("how", "steps",
  { eyebrow: "Simple Process", title: "Protect Your Investment in 3 Simple Steps", items: stepsEn },
  { eyebrow: "خطوات بسيطة", title: "احمِ استثمارك في 3 خطوات بسيطة", items: stepsAr });
const why = () => block("why", "features",
  { eyebrow: "Why Choose London Palms?", title: "London Expertise, Bilingual Support", body: "Your investment deserves professional representation—one dedicated local contact for every technical and operational need.", items: whyEn },
  { eyebrow: "لماذا لندن بالمز؟", title: "خبرة في لندن وتواصل بلغتكم", body: "استثماركم يستحق تمثيلاً مهنياً: جهة اتصال محلية واحدة لكل احتياجاتكم الفنية والتشغيلية.", items: whyAr },
  "/images/westminster-sunset.jpg");
const contact = () => block("contact", "contact",
  { eyebrow: "Contact Us", title: "Our London Office", body: "We look forward to discussing your London property and protecting your investment.", cta: "Send Consultation Request" },
  { eyebrow: "تواصل معنا", title: "مكتبنا في لندن", body: "يسعدنا الحديث معكم عن عقاركم في لندن وحماية استثماركم.", cta: "إرسال طلب الاستشارة" });

/** Sample homes: stock photos and captions, to be replaced in the dashboard. */
const portfolio = (): Block => ({
  ...block("portfolio", "portfolio",
    {
      eyebrow: "Our Properties", title: "Our property portfolio",
      body: "The kind of London homes we care for, from Mayfair and Westminster to the river. Exact addresses are never published.",
      items: "Modern family house | West London\nModern apartments | West London\nThree-bedroom apartment | Chelsea\nOne-bedroom apartment | Mayfair\nThree-bedroom apartment | Riverside Fulham\nTwo-bedroom apartment | Kensington\nApartment | Westminster\nOne-bedroom apartment | Marylebone",
    },
    {
      eyebrow: "عقاراتنا", title: "محفظة عقاراتنا",
      body: "نماذج من المنازل التي نعتني بها في لندن، من مايفير ووستمنستر إلى ضفاف النهر. لا ننشر العناوين الدقيقة أبداً.",
      items: "منزل عائلي حديث | غرب لندن\nشقق حديثة | غرب لندن\nشقة بثلاث غرف نوم | تشيلسي\nشقة بغرفة نوم واحدة | مايفير\nشقة بثلاث غرف نوم | فولهام على النهر\nشقة بغرفتي نوم | كنسينغتون\nشقة | وستمنستر\nشقة بغرفة نوم واحدة | مارليبون",
    }),
  images: ["west-london-house", "west-london-apartments", "living", "dining", "views", "lounge", "kitchen", "study"].map((n) => `/images/${["living", "lounge"].includes(n) ? "residence" : "home"}-${n}.jpg`),
});
const portfolioTeaser = () => block("from-portfolio", "portfolioTeaser",
  { title: "From our portfolio", cta: "View our property portfolio" },
  { title: "من محفظة عقاراتنا", cta: "تصفّح جميع العقارات" });

/** Text-only hero, as on the inner page designs. */
const banner = () => block("hero", "hero", { title: "Hero" }, { title: "القسم الرئيسي" });
const cards = (en: string[], ar: string[], icons: string[]) => {
  const lines = (l: string[]) => l.map((s, i) => `${s} |  | ${icons[i]}`).join("\n");
  return block("cards", "cards", { items: lines(en) }, { items: lines(ar) });
};

export const seedPages: Page[] = [
  page("home", "Home Landing Page", "الصفحة الرئيسية",
    ["London Palms Services Ltd", "Protecting Your London Investment", "Trusted representation for overseas property owners. Dedicated property care, maintenance, refurbishment oversight, and project management across London.", "What We Offer", "Get a Consultation"],
    ["لندن بالمز للخدمات", "شريككم الموثوق لإدارة وحماية العقارات في لندن", "تمثيل محلي موثوق لأصحاب العقارات والمستثمرين الدوليين. نتابع عقاركم في لندن بالزيارات التفقدية وإدارة الصيانة والإشراف على التجديد.", "استكشف خدماتنا", "اطلب استشارة"],
    [hero("/images/residence-sunlit.jpg"), portfolioTeaser(), offer(), about(), homes(), how(), why(), contact()], true),
  page("about", "About", "من نحن",
    ["About London Palms", "Your Local Representative in London", "We provide peace of mind for overseas property owners and investors through specialised monitoring, management, and asset protection services across London.", "", ""],
    ["من نحن", "ممثلكم المحلي الموثوق في لندن", "نحن نوفر راحة البال لأصحاب العقارات والمستثمرين من خلال خدمات متخصصة لمتابعة وإدارة وحماية الأصول العقارية في لندن.", "", ""],
    [
      banner(),
      block("mandate", "imageText",
        {
          eyebrow: "Our Mandate", title: "Preserving Value From Abroad",
          body: "Whether your property is for personal use, a long-term investment, or currently vacant, our team acts on your behalf to preserve its physical condition and strengthen its long-term value.\n\nWith bilingual English and Arabic reporting from our Great Portland Street office, you maintain complete visibility over every inspection, repair, and contractor visit.",
        },
        {
          eyebrow: "مهمتنا", title: "نحافظ على قيمة عقاركم وأنتم في الخارج",
          body: "سواء كان عقاركم للاستخدام الشخصي أو استثماراً طويل الأجل أو شاغراً حالياً، يعمل فريقنا نيابةً عنكم للحفاظ على حالته وتعزيز قيمته على المدى الطويل.\n\nومع تقارير بالعربية والإنجليزية من مكتبنا في شارع غريت بورتلاند، تبقون على اطلاع كامل على كل زيارة تفقدية وكل إصلاح وكل زيارة مقاول.",
        }, "/images/westminster-day.jpg"),
      cards(
        ["Property Care | Regular physical inspections, security checks, and proactive maintenance for occupied or vacant residences.", "Asset Protection | Independent representation acting strictly in the owner's interest with transparent photo documentation.", "Project Management | Coordinating vetted London contractors and supervising refurbishment works from start to handover."],
        ["رعاية العقار | زيارات تفقدية منتظمة وفحوصات أمنية وصيانة استباقية للعقارات المأهولة أو الشاغرة.", "حماية الأصول | تمثيل مستقل يعمل لمصلحة المالك وحده، مع توثيق مصور وشفاف.", "إدارة المشاريع | تنسيق المقاولين المعتمدين في لندن والإشراف على أعمال التجديد من البداية حتى التسليم."],
        ["home_work", "verified_user", "architecture"]),
    ], true, true),
  page("offer", "What We Offer", "خدماتنا",
    ["Our Services", "What We Offer", "Property Care, Maintenance, Refurbishment, and Project Management tailored for overseas owners in London.", "", ""],
    ["خدماتنا", "ما نقدمه لعقاركم في لندن", "رعاية العقار، إدارة الصيانة، التأهيل والتجديد، وإدارة المشاريع بالكامل لأصحاب العقارات الدوليين.", "", ""],
    [banner(), cards(
      ["Scheduled Inspections | Regular walkthroughs of your London residence with timestamped photographic reports.", "Asset Protection | Security checks, meter readings, damp monitoring, and key custody for vacant or seasonal homes.", "Property Maintenance | Preventive servicing and rapid repairs covering plumbing, heating, electrical, and appliances.", "Contractor Coordination | Sourcing, briefing, and escorting qualified local London trades matched to your project.", "Refurbishment Oversight | Supervising interior finishes, timelines, and quality standards throughout renovation works.", "Project Management | Single-point coordination from initial scope and budgeting through final snagging and handover."],
      ["زيارات تفقدية مجدولة | جولات منتظمة في عقاركم بلندن مع تقارير مصورة موثقة بالتاريخ والوقت.", "حماية الأصول | فحوصات أمنية وقراءة العدادات ومراقبة الرطوبة وحفظ المفاتيح للعقارات الشاغرة أو الموسمية.", "صيانة العقار | صيانة وقائية وإصلاحات سريعة تشمل السباكة والتدفئة والكهرباء والأجهزة.", "تنسيق المقاولين | اختيار الحرفيين المؤهلين في لندن وتوجيههم ومرافقتهم بما يناسب مشروعكم.", "الإشراف على التجديد | متابعة التشطيبات الداخلية والجداول الزمنية ومعايير الجودة طوال أعمال التجديد.", "إدارة المشاريع | جهة تنسيق واحدة من تحديد النطاق والميزانية حتى الملاحظات النهائية والتسليم."],
      ["event_repeat", "shield", "build", "handshake", "fact_check", "architecture"])], true, true),
  page("how", "How It Works", "آلية العمل",
    ["Simple 3-Step Process", "How It Works", "Protect your London investment in three clear steps—with bilingual support from day one.", "", ""],
    ["3 خطوات بسيطة", "كيف نعمل لحماية استثماركم", "آلية واضحة ومباشرة لحماية عقاركم في لندن مع تواصل مستمر بالعربية والإنجليزية.", "", ""],
    [banner(), cards(
      ["Schedule a Consultation | Speak with our London team in English or Arabic to discuss your property location, occupancy status, and priorities.", "Tailored Care Plan | We conduct an initial property audit, establish key custody, and set a clear schedule for inspections or refurbishment.", "Transparent Reporting | Receive periodic field photo reports and direct contractor supervision through one trusted point of contact."],
      ["احجز استشارة | تحدث مع فريقنا في لندن بالعربية أو الإنجليزية عن موقع عقاركم وحالة إشغاله وأولوياتكم.", "خطة رعاية مخصصة | نجري فحصاً أولياً للعقار ونرتب حفظ المفاتيح ونضع جدولاً واضحاً للزيارات التفقدية أو التجديد.", "تقارير شفافة | تصلكم تقارير ميدانية مصورة دورية مع إشراف مباشر على المقاولين عبر جهة اتصال واحدة موثوقة."],
      ["call", "assignment_turned_in", "photo_library"])], true, true),
  page("why", "Why Us", "لماذا نحن",
    ["Why Choose London Palms?", "London Expertise, Bilingual Support", "Dedicated London representation with clear Arabic and English reporting for overseas property owners.", "", ""],
    ["لماذا لندن بالمز؟", "خبرة في لندن وتواصل بلغتكم", "تمثيل محلي موثوق في لندن مع تقارير شفافة ودعم كامل باللغتين العربية والإنجليزية.", "", ""],
    [banner(), cards(
      ["Trusted London Presence | On-the-ground representation in central London acting strictly on the owner's behalf.", "Transparent Reporting | Periodic field photo reports and clear status updates after every scheduled visit.", "High-Value Property Care | Experience safeguarding prime residential apartments, townhouses, and investment portfolios.", "Overseas Owner Support | Built for international owners who need reliable local oversight without travel.", "Arabic & English Support | Clear bilingual communication tailored to owners and family offices.", "Single Point of Contact | One dedicated team coordinating electrical, plumbing, heating, and renovation trades."],
      ["حضور موثوق في لندن | تمثيل ميداني في وسط لندن يعمل نيابةً عن المالك وحده.", "تقارير شفافة | تقارير ميدانية مصورة دورية وتحديثات واضحة بعد كل زيارة مجدولة.", "رعاية العقارات عالية القيمة | خبرة في الحفاظ على الشقق السكنية الفاخرة والمنازل والمحافظ الاستثمارية.", "دعم الملاك في الخارج | خدمة مصممة للملاك الدوليين الذين يحتاجون إشرافاً محلياً موثوقاً دون سفر.", "دعم بالعربية والإنجليزية | تواصل واضح باللغتين يناسب الملاك والمكاتب العائلية.", "جهة اتصال واحدة | فريق واحد ينسق أعمال الكهرباء والسباكة والتدفئة والتجديد."],
      ["verified", "photo_camera", "apartment", "public", "translate", "engineering"])], true, true),
  page("our-properties", "Our Properties", "عقاراتنا",
    ["Our Properties", "Our property portfolio", "The kind of London homes London Palms cares for, from Mayfair and Westminster to the river.", "", ""],
    ["عقاراتنا", "محفظة عقاراتنا", "نماذج من المنازل التي تعتني بها لندن بالمز، من مايفير ووستمنستر إلى ضفاف النهر.", "", ""],
    [portfolio(), block("next", "cta", { title: "Could we look after your home?", cta: "Request Consultation" }, { title: "هل نعتني بعقاركم أيضاً؟", cta: "اطلب استشارة" })], true, true),
  page("contact", "Contact", "تواصل معنا",
    ["Contact Us", "Our London Office", "Your trusted local representative in London. Speak with us in English or Arabic.", "", ""],
    ["معلومات التواصل", "تواصل مع مكتبنا في لندن", "ممثلكم المحلي الموثوق في لندن. يسعدنا التواصل معكم باللغة العربية أو الإنجليزية.", "", ""],
    [banner(), block("contact", "contact", { cta: "Send Consultation Request" }, { cta: "إرسال طلب الاستشارة" })], true, true),
  page("services", "Services & Reports", "الخدمات والتقارير",
    ["Services & Reporting", "Comprehensive Care & Photo Reports", "Scheduled property inspections, timestamped photographic reports, and full contractor coordination.", "Book Inspection", "Our Services"],
    ["الخدمات والتقارير", "رعاية شاملة وتقارير مصورة", "زيارات تفقدية مجدولة وتقارير مصورة موثقة وتنسيق كامل مع المقاولين المعتمدين.", "احجز زيارة", "خدماتنا"],
    [hero("/images/residence-living.jpg"), offer()]),
  page("gallery", "Testimonials & Gallery", "آراء العملاء والمعرض",
    ["Client Stories & Portfolio", "Proven Craft Across Prime London", "Owner testimonials and completed refurbishment showcases across Mayfair, Chelsea, and Marylebone.", "Contact Us", "Our Services"],
    ["تجارب العملاء والمعرض", "أعمالنا في أرقى أحياء لندن", "شهادات ملاك العقارات ومعرض صور لمشاريع التجديد في مايفير وتشيلسي ومارليبون.", "تواصل معنا", "خدماتنا"],
    [hero("/images/residence-lounge.jpg"), block("stories", "testimonials", { title: "Owner Testimonials" }, { title: "آراء ملاك العقارات" })]),
  page("contractors", "Contractor Network", "شبكة المقاولين",
    ["Vetted Specialists", "Trusted London Trades & Engineers", "Gas Safe engineers, NICEIC electricians, and heritage joinery specialists vetted for prime residential care.", "Request Trade Quote", "Our Services"],
    ["مقاولون معتمدون", "نخبة الحرفيين والمهندسين في لندن", "مهندسون معتمدون وفنيو صيانة وحرفيو ديكور مختارون بعناية لخدمة العقارات الفاخرة.", "اطلب تسعيرة", "خدماتنا"],
    [hero("/images/westminster-sunset.jpg"), cta("quality", "Speak to us about your works", "تحدث معنا عن أعمال عقارك")]),
];

/** Search titles and descriptions: [title, description]. */
const seoCopy: Record<string, Record<"en" | "ar", [string, string]>> = {
  "home": {
    en: ["London Property Care for Overseas Owners | London Palms", "Bilingual property care, maintenance and refurbishment oversight in London for overseas owners, with regular photo reports in English and Arabic."],
    ar: ["إدارة ورعاية العقارات في لندن للملاك | لندن بالمز", "رعاية العقارات والصيانة والإشراف على التجديد في لندن لأصحاب العقارات في الخارج، مع تقارير مصورة دورية ودعم بالعربية والإنجليزية."],
  },
  "about": {
    en: ["About Us: Your Local Representative | London Palms", "London Palms Services represents overseas property owners in London, with specialised monitoring, management and asset protection."],
    ar: ["من نحن: ممثلكم المحلي في لندن | لندن بالمز", "تمثل لندن بالمز ملاك العقارات المقيمين في الخارج، وتقدم خدمات متخصصة لمتابعة عقاراتهم في لندن وإدارتها وحماية قيمتها."],
  },
  "offer": {
    en: ["Property Maintenance & Refurbishment | London Palms", "Scheduled inspections, maintenance, refurbishment and project management for London homes owned from abroad. One team, one point of contact."],
    ar: ["خدمات صيانة وتجديد العقارات في لندن | لندن بالمز", "زيارات تفقدية مجدولة وصيانة وتجديد وإدارة مشاريع لعقاراتكم في لندن، مع فريق واحد وجهة اتصال واحدة طوال العام."],
  },
  "how": {
    en: ["How Our London Property Care Works | London Palms", "Three clear steps: a consultation, a tailored care plan and transparent photo reports, with support in English and Arabic from day one."],
    ar: ["كيف نعتني بعقاركم في لندن: 3 خطوات | لندن بالمز", "ثلاث خطوات واضحة: استشارة أولية، ثم خطة رعاية مخصصة لعقاركم، ثم تقارير مصورة منتظمة بالعربية والإنجليزية."],
  },
  "why": {
    en: ["Why Choose London Palms | Bilingual Property Care", "On-the-ground London representation, transparent reporting and clear communication in English and Arabic for overseas property owners."],
    ar: ["لماذا لندن بالمز؟ رعاية عقارات بالعربية في لندن", "تمثيل ميداني في لندن وتقارير شفافة وتواصل واضح بالعربية والإنجليزية لملاك العقارات المقيمين خارج المملكة المتحدة."],
  },
  "our-properties": {
    en: ["Our London Property Portfolio | London Palms", "See the kind of London homes London Palms cares for, from Mayfair and Westminster to riverside Fulham, on behalf of overseas owners."],
    ar: ["محفظة عقاراتنا في لندن | لندن بالمز", "تعرفوا على نماذج المنازل التي تعتني بها لندن بالمز في أحياء لندن، من مايفير ووستمنستر إلى فولهام على ضفاف النهر."],
  },
  "contact": {
    en: ["Contact Our London Property Team | London Palms", "Speak with London Palms in English or Arabic about your London property. Call, message us on WhatsApp or request a free consultation."],
    ar: ["تواصلوا مع فريقنا في لندن | لندن بالمز", "تحدثوا مع فريق لندن بالمز بالعربية أو الإنجليزية عن عقاركم في لندن. اتصلوا بنا أو راسلونا عبر واتساب أو اطلبوا استشارة."],
  },
};
for (const p of seedPages) {
  for (const lang of ["en", "ar"] as const) {
    const copy = seoCopy[p.slug]?.[lang];
    if (copy) [p[lang].seoTitle, p[lang].seoDesc] = copy;
  }
}
