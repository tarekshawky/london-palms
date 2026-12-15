import type { BlockType, ErrorCode, Lang, Perm, Role } from "@/lib/types";

export const errors: Record<Lang, Record<ErrorCode, string>> = {
  en: {
    auth: "Your session has ended. Please sign in again.",
    perm: "Your account does not have permission to do this.",
    invalid: "Some fields are not valid. Please check them and try again.",
    exists: "This already exists. Please choose a different value.",
    inUse: "This image is used on the website. Replace it there first.",
    file: "Please choose a JPG, PNG, WebP or ICO image up to 5 MB.",
    rate: "Too many attempts. Please wait 15 minutes and try again.",
    credentials: "The email or password is not correct.",
    self: "You cannot do this to your own account.",
    pdf: "Your texts are saved, but the PDF could not be made. Wait a minute and press Save & Update PDF again.",
  },
  ar: {
    auth: "انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.",
    perm: "حسابك لا يملك صلاحية لهذا الإجراء.",
    invalid: "بعض الحقول غير صحيحة. يرجى مراجعتها والمحاولة مرة أخرى.",
    exists: "هذه القيمة مستخدمة بالفعل. اختر قيمة أخرى.",
    inUse: "هذه الصورة مستخدمة في الموقع. استبدلها هناك أولاً.",
    file: "اختر صورة JPG أو PNG أو WebP أو ICO بحجم لا يتجاوز 5 ميجابايت.",
    rate: "محاولات كثيرة. انتظر 15 دقيقة ثم حاول مرة أخرى.",
    credentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    self: "لا يمكنك تنفيذ هذا الإجراء على حسابك.",
    pdf: "تم حفظ النصوص، لكن تعذّر إنشاء ملف PDF. انتظر دقيقة ثم اضغط «حفظ وتحديث PDF» مرة أخرى.",
  },
};

export const blockNames: Record<Lang, Record<BlockType, string>> = {
  en: { hero: "Hero Banner", gallery: "Photo Row", portfolio: "Property Portfolio", portfolioTeaser: "Portfolio Preview (first 3 homes)", cards: "Icon Cards", imageText: "Image & Text (light)", textImage: "Text & Image (dark)", services: "Services Grid", steps: "Steps", features: "Features Grid", testimonials: "Client Testimonials", faq: "FAQ Accordion", cta: "Call-to-Action Banner", contact: "Contact & Form" },
  ar: { hero: "البانر الرئيسي", gallery: "صف صور", portfolio: "معرض العقارات", portfolioTeaser: "مختارات من العقارات (أول 3)", cards: "كروت بأيقونات", imageText: "صورة ونص (فاتح)", textImage: "نص وصورة (داكن)", services: "شبكة الخدمات", steps: "خطوات", features: "شبكة المزايا", testimonials: "آراء العملاء", faq: "أسئلة شائعة", cta: "شريط دعوة للتواصل", contact: "التواصل والنموذج" },
};

export const permNames: Record<Lang, Record<Perm, string>> = {
  en: { edit: "Edit Pages (EN/AR)", create: "Add Pages & Blocks", delete: "Delete Pages & Blocks", media: "Manage Media", inquiries: "Client Inquiries", publish: "Publish & Settings", admins: "Manage Admins" },
  ar: { edit: "تعديل الصفحات", create: "إضافة صفحات وبلوكات", delete: "حذف صفحات وبلوكات", media: "إدارة الصور", inquiries: "طلبات العملاء", publish: "النشر والإعدادات", admins: "إدارة المشرفين" },
};

export const roleNames: Record<Lang, Record<Role, string>> = {
  en: { "Super Admin": "Super Admin (Full Access)", "Content Editor": "Content Editor (EN / AR)", "Media Manager": "Media & Gallery Manager" },
  ar: { "Super Admin": "مشرف عام (كل الصلاحيات)", "Content Editor": "محرر محتوى (عربي / إنجليزي)", "Media Manager": "مسؤول الصور والوسائط" },
};

const en = {
  brand: "London Palms CMS", sub: "Site & Team Control", content: "Website Content", admins: "Admins & Roles", media: "Media & Images",
  inquiries: "Client Inquiries", settings: "Contact & Site", pages: "Website Pages", add: "Add", viewSite: "View Live Website", signOut: "Sign Out",
  headContent: "Website Content Editor", headSub: "Edit English & Arabic pages, media assets, and team permissions", publish: "Publish Changes", published: "All changes are now live on the website.",
  kPages: "Published Pages", kPagesSub: "each in English & Arabic", kAdmins: "Active Admins", kAdminsSub: "Role-based permissions", kMedia: "Media Assets", kMediaSub: "Crest & London photography", kInq: "Open Inquiries", kInqSub: "awaiting reply",
  selectPage: "Select Page to Edit", selectPageSub: "Choose any page to update its English and Arabic copy.", live: "Live", draft: "Draft",
  newPage: "Create New Website Page (EN & AR)", titleEn: "Page Title (English)", titleAr: "Page Title (Arabic)", slug: "URL Slug", createPage: "Create & Edit Page", pageCreated: "Page created as a draft.",
  editing: "Editing Page", preview: "Preview Page", badge: "Eyebrow / Badge Text", headline: "Main Headline", body: "Section Description", cta1: "Primary Button Label", cta2: "Secondary Button Label",
  seo: "SEO & Search Engine Settings", seoTitle: "Meta Title (SEO)", seoDesc: "Meta Description (SEO)", showOnSite: "Show this page on the website at the next publish", deletePage: "Delete Page", confirmDelete: "Delete this permanently?",
  savePage: "Save Page Content", saved: "Saved. Press Publish Changes to make it live.", unsaved: "Unsaved changes",
  blocks: "Page Blocks & Layout Order", blocksSub: "Click any block to edit its text and image, or reorder sections using the arrows or drag handle.", addBlock: "Add Block", insertBlock: "Insert Block", blockType: "Block Type", position: "Insert Position", top: "Top of Page", bottom: "Bottom of Page",
  blockTitleEn: "Block Title (English)", blockTitleAr: "Block Title (Arabic)", editBlock: "Edit Block Content & Image", area: "Area", teaserHint: "Shows the first three homes from your Property Portfolio page automatically. Edit the homes there. The button links to that page.", heroHint: "The hero text comes from the page fields above. Here you choose its image and the small line under the buttons.",
  eyebrow: "Eyebrow", title: "Title", copy: "Copy", button: "Button Label", items: "Items", image: "Block Image", noImage: "No image", upload: "Upload", cancel: "Cancel", saveBlock: "Save Block Changes",
  up: "Move up", down: "Move down", toggle: "Show or hide", remove: "Remove", edit: "Edit", close: "Close",
  adminsTitle: "Team & Role Permissions", adminsSub: "Add admins and assign granular permissions for editing content, media, and user roles.", addAdmin: "Add New Admin", name: "Full Name", email: "Email Address", role: "Role Preset", perms: "Permissions", status: "Status", active: "Active", suspended: "Suspended", suspend: "Suspend", activate: "Activate", resetPw: "Reset password", createAdmin: "Create Admin Account", admin: "Admin", you: "you", actions: "Actions",
  pwOnce: "Copy this sign-in password now and pass it on privately. It will not be shown again.", myPw: "Change My Password", currentPw: "Current password", newPw: "New password (10+ characters)", pwSaved: "Your password has been changed.",
  mediaTitle: "Website Media Library", mediaSub: "Manage the brand crest and property photography used across English and Arabic pages.", uploadImg: "Upload Image", uploaded: "Image uploaded.",
  inqTitle: "Client Consultation Inquiries", inqSub: "Review incoming consultation requests and reply directly via WhatsApp or Email.", all: "All", pending: "Awaiting Reply", replied: "Replied", markReplied: "Mark Replied", markPending: "Mark Awaiting Reply", noInq: "No inquiries here yet. Requests sent from the website form will appear in this list.",
  brochure: "Brochure", brSub: "Edit the PDF brochure that visitors download, in English and Arabic.", brGetEn: "Current PDF (English)", brGetAr: "Current PDF (Arabic)",
  brCover: "Cover", brAbout: "About & Why Us", brUses: "Home Uses & Key Holding", brServices: "Services", brInspections: "Property Inspections", brChecks: "What Inspections Include", brHomes: "Portfolio", brContact: "Oversight, Steps & Contact",
  brShow: "Show", brLong: "Too long", brTooLong: "The text does not fit. Shorten it or remove an item on:", brBottomLine: "Bottom line", brContactHint: "The phone, WhatsApp, email, address and company number come from Contact & Site. After changing them there, press Save & Update PDF here.",
  brSave: "Save & Update PDF", brSaveOnly: "Save Only", brSaved: "Saved. Visitors still get the old PDF until you press Save & Update PDF.", brHint: "Save & Update PDF replaces the file visitors download. It takes about half a minute.",
  brMakingEn: "Making the English PDF (1 of 2). Keep this page open.", brMakingAr: "Making the Arabic PDF (2 of 2). Keep this page open.", brDone: "Both PDFs are updated and live.",
  headings: "Heading Size & Color", headingsTitle: "Heading Size & Color", headingsSub: "Set the size of the headings on each screen, and their color. Applies to every page in English and Arabic, as soon as you save.",
  phoneScreen: "Phone", tabletScreen: "Tablet", desktopScreen: "Computer", mainHeading: "Main page heading", sectionHeading: "Section headings", colorOnLight: "Color on light backgrounds", colorOnDark: "Color on navy backgrounds", otherColor: "Other color",
  lowContrast: "This color is hard to read on this background. Choose a stronger one.", resetHeadings: "Back to Original", saveHeadings: "Save Headings", headingsSaved: "Headings saved and live.", livePreview: "Preview", livePreviewSub: "Your home page with these changes. Visitors see them only after you save.",
  setTitle: "Brand Identity & Contact Settings", setSub: "Update the logo, favicon, phone, WhatsApp, email, and office address. These go live as soon as you save.", logo: "Website Logo", logoSub: "Displayed in the header on both EN and AR pages.", favicon: "Browser Favicon", faviconSub: "Small icon shown in browser tabs.", change: "Change", phone: "Phone Number", whatsapp: "WhatsApp Number", contactEmail: "Contact Email", address: "Registered London Address", companyNo: "Company Number", social: "Social Media (leave empty to hide)", saveSettings: "Save Brand & Contact Settings", settingsSaved: "Settings saved and live.",
  inMenu: "Show this page in the website navbar", menuName: "Page name (also shown in the navbar)", addItem: "Add Item", item: "Item", icon: "Icon", noIcon: "No icon", itemTitle: "Title", itemText: "Text", points: "Bullet points (one per line)", photo: "Photo",
  inFooter: "Show this page in the website footer", linksTitle: "Navbar & Footer Links", linksSub: "Tick where each page's link appears, then press Publish Changes.", page: "Page", navbar: "Navbar", footer: "Footer",
  seoHead: "SEO & Google", seoHeadSub: "Control how each page appears on Google and when shared. Page changes go live when you press Publish Changes.", saveSeo: "Save Page SEO", chars: "characters", best: "best", googlePreview: "Google preview",
  shareImage: "Sharing image", shareImageSub: "Shown when this page is shared on WhatsApp, Facebook, LinkedIn or X.", shareAuto: "Chosen automatically for now", allowGoogle: "Show this page in Google search results", seoScore: "SEO score", ok: "Done", needsFix: "Needs fixing",
  chkTitle: "Title is 30–60 characters", chkUnique: "Title is different from every other page", chkDesc: "Description is 70–160 characters", chkHeading: "Page has a main heading", chkIndex: "Page is visible to Google",
  siteSeo: "Whole-Website SEO", siteSeoSub: "These apply to every page and go live as soon as you save.", siteUrl: "Website address", siteUrlHint: "Your real domain, once the site is online. Google uses it for every page link.", googleVer: "Google Search Console code", bingVer: "Bing Webmaster code", verHint: "Paste the code or the whole meta tag.", defaultShare: "Default sharing image", saveSiteSeo: "Save Website SEO",
  account: "My Account",
  saveAdmin: "Save Permissions", adminSaved: "Permissions saved. They apply straight away.",
  noPerm: "Your account does not have permission for this section.", failed: "Something went wrong. Please try again.", done: "Done.",
};

const ar: typeof en = {
  brand: "لوحة تحكم لندن بالمز", sub: "إدارة الموقع والفريق", content: "محتوى الموقع", admins: "المشرفون والصلاحيات", media: "الصور والوسائط",
  inquiries: "طلبات الاستشارة", settings: "إعدادات الهوية والتواصل", pages: "صفحات الموقع", add: "إضافة", viewSite: "زيارة الموقع", signOut: "تسجيل الخروج",
  headContent: "محرر محتوى الموقع", headSub: "تعديل الصفحات العربية والإنجليزية والوسائط وصلاحيات المشرفين", publish: "نشر التعديلات", published: "تم نشر كافة التعديلات على الموقع.",
  kPages: "الصفحات المنشورة", kPagesSub: "كل صفحة بالعربية والإنجليزية", kAdmins: "المشرفون النشطون", kAdminsSub: "صلاحيات مخصصة حسب الدور", kMedia: "ملفات الوسائط", kMediaSub: "الشعار وصور العقارات", kInq: "طلبات الاستشارة", kInqSub: "بانتظار الرد",
  selectPage: "اختر الصفحة للتعديل", selectPageSub: "اختر أي صفحة لتحديث محتواها بالعربية والإنجليزية.", live: "منشورة", draft: "مسودة",
  newPage: "إنشاء صفحة جديدة بالموقع (عربي وإنجليزي)", titleEn: "اسم الصفحة (إنجليزي)", titleAr: "اسم الصفحة (عربي)", slug: "رابط الصفحة", createPage: "إنشاء وتعديل الصفحة", pageCreated: "تم إنشاء الصفحة كمسودة.",
  editing: "تعديل الصفحة", preview: "معاينة الصفحة", badge: "العنوان الفرعي / الشارة", headline: "العنوان الرئيسي", body: "وصف القسم", cta1: "نص الزر الأساسي", cta2: "نص الزر الثانوي",
  seo: "إعدادات تحسين محركات البحث (SEO)", seoTitle: "عنوان الصفحة (Meta Title)", seoDesc: "الوصف التعريفي (Meta Description)", showOnSite: "إظهار هذه الصفحة في الموقع عند النشر القادم", deletePage: "حذف الصفحة", confirmDelete: "هل تريد الحذف نهائياً؟",
  savePage: "حفظ تعديلات الصفحة", saved: "تم الحفظ. اضغط «نشر التعديلات» لتظهر للزوار.", unsaved: "تعديلات غير محفوظة",
  blocks: "ترتيب وإضافة بلوكات الصفحة", blocksSub: "انقر على أي بلوك لتعديل نصوصه وصورته، أو غيّر مكانه بالأسهم أو السحب.", addBlock: "إضافة بلوك", insertBlock: "إدراج البلوك", blockType: "نوع البلوك", position: "مكان الإدراج", top: "أعلى الصفحة", bottom: "نهاية الصفحة",
  blockTitleEn: "عنوان البلوك (إنجليزي)", blockTitleAr: "عنوان البلوك (عربي)", editBlock: "تعديل نصوص وصورة البلوك", area: "المنطقة", teaserHint: "يعرض أول ثلاثة عقارات من صفحة معرض العقارات تلقائياً. عدّل العقارات من هناك، والزر يفتح تلك الصفحة.", heroHint: "نصوص البانر الرئيسي تأتي من حقول الصفحة بالأعلى. هنا تختار صورته والسطر الصغير تحت الأزرار.",
  eyebrow: "العنوان الفرعي", title: "العنوان", copy: "النص", button: "نص الزر", items: "العناصر", image: "صورة البلوك", noImage: "بدون صورة", upload: "رفع صورة", cancel: "إلغاء", saveBlock: "حفظ تعديلات البلوك",
  up: "تحريك لأعلى", down: "تحريك لأسفل", toggle: "إظهار أو إخفاء", remove: "حذف", edit: "تعديل", close: "إغلاق",
  adminsTitle: "المشرفون والصلاحيات", adminsSub: "أضف مشرفين جدد وحدد صلاحيات التعديل والوسائط وإدارة الفريق.", addAdmin: "إضافة مشرف جديد", name: "الاسم الكامل", email: "البريد الإلكتروني", role: "الدور الوظيفي", perms: "الصلاحيات", status: "الحالة", active: "نشط", suspended: "موقوف", suspend: "إيقاف", activate: "تفعيل", resetPw: "إعادة تعيين كلمة المرور", createAdmin: "إنشاء حساب المشرف", admin: "المشرف", you: "أنت", actions: "إجراءات",
  pwOnce: "انسخ كلمة المرور الآن وأرسلها للمشرف بشكل خاص. لن تظهر مرة أخرى.", myPw: "تغيير كلمة المرور الخاصة بي", currentPw: "كلمة المرور الحالية", newPw: "كلمة المرور الجديدة (10 أحرف على الأقل)", pwSaved: "تم تغيير كلمة المرور.",
  mediaTitle: "مكتبة الصور والوسائط", mediaSub: "إدارة الشعار وصور العقارات المستخدمة في النسختين العربية والإنجليزية.", uploadImg: "رفع صورة", uploaded: "تم رفع الصورة.",
  inqTitle: "طلبات الاستشارة الواردة", inqSub: "استعرض طلبات العملاء وتواصل معهم مباشرة عبر الواتساب أو البريد الإلكتروني.", all: "الكل", pending: "بانتظار الرد", replied: "تم الرد", markReplied: "تحديد كمُجاب", markPending: "إرجاع لبانتظار الرد", noInq: "لا توجد طلبات هنا بعد. ستظهر الطلبات المرسلة من نموذج الموقع في هذه القائمة.",
  brochure: "الكتيّب (PDF)", brSub: "عدّل كتيّب PDF الذي يحمّله الزوار، بالعربية والإنجليزية.", brGetEn: "الملف الحالي (إنجليزي)", brGetAr: "الملف الحالي (عربي)",
  brCover: "الغلاف", brAbout: "من نحن ولماذا نحن", brUses: "استخدامات العقار وحفظ المفاتيح", brServices: "الخدمات", brInspections: "معاينة العقارات", brChecks: "ما تشمله المعاينات", brHomes: "محفظة العقارات", brContact: "الإشراف والخطوات والتواصل",
  brShow: "إظهار", brLong: "النص طويل", brTooLong: "النص أطول من الصفحة. اختصره أو احذف عنصراً في:", brBottomLine: "السطر السفلي", brContactHint: "الهاتف والواتساب والبريد والعنوان ورقم الشركة تأتي من «إعدادات الهوية والتواصل». بعد تغييرها هناك، اضغط «حفظ وتحديث PDF» هنا.",
  brSave: "حفظ وتحديث PDF", brSaveOnly: "حفظ فقط", brSaved: "تم الحفظ. سيظل الزوار يحمّلون الملف القديم حتى تضغط «حفظ وتحديث PDF».", brHint: "زر «حفظ وتحديث PDF» يستبدل الملف الذي يحمّله الزوار، ويستغرق نحو نصف دقيقة.",
  brMakingEn: "جارٍ إنشاء الملف الإنجليزي (1 من 2). أبقِ الصفحة مفتوحة.", brMakingAr: "جارٍ إنشاء الملف العربي (2 من 2). أبقِ الصفحة مفتوحة.", brDone: "تم تحديث الملفين وهما الآن على الموقع.",
  headings: "حجم ولون العناوين", headingsTitle: "حجم ولون العناوين", headingsSub: "اختر حجم العناوين على كل شاشة ولونها. تُطبَّق على كل الصفحات بالعربية والإنجليزية فور الحفظ.",
  phoneScreen: "الجوال", tabletScreen: "التابلت", desktopScreen: "الكمبيوتر", mainHeading: "عنوان الصفحة الرئيسي", sectionHeading: "عناوين الأقسام", colorOnLight: "اللون على الخلفيات الفاتحة", colorOnDark: "اللون على الخلفيات الكحلية", otherColor: "لون آخر",
  lowContrast: "هذا اللون صعب القراءة على هذه الخلفية. اختر لوناً أوضح.", resetHeadings: "استعادة الأصل", saveHeadings: "حفظ العناوين", headingsSaved: "تم حفظ العناوين وظهورها في الموقع.", livePreview: "معاينة", livePreviewSub: "صفحتك الرئيسية بهذه التغييرات. لا يراها الزوار إلا بعد الحفظ.",
  setTitle: "إعدادات الهوية والتواصل", setSub: "تغيير الشعار والأيقونة والهاتف والواتساب والبريد والعنوان. تظهر في الموقع فور الحفظ.", logo: "شعار الموقع", logoSub: "يظهر في أعلى الموقع في النسختين العربية والإنجليزية.", favicon: "أيقونة المتصفح (Favicon)", faviconSub: "الأيقونة الصغيرة التي تظهر في تبويب المتصفح.", change: "تغيير", phone: "رقم الهاتف", whatsapp: "رقم الواتساب", contactEmail: "البريد الإلكتروني", address: "العنوان المسجل في لندن", companyNo: "رقم الشركة", social: "منصات التواصل (اتركها فارغة لإخفائها)", saveSettings: "حفظ إعدادات الهوية والتواصل", settingsSaved: "تم حفظ الإعدادات وظهورها في الموقع.",
  inMenu: "إظهار هذه الصفحة في القائمة العلوية للموقع", menuName: "اسم الصفحة (يظهر أيضاً في القائمة)", addItem: "إضافة عنصر", item: "عنصر", icon: "الأيقونة", noIcon: "بدون أيقونة", itemTitle: "العنوان", itemText: "النص", points: "نقاط (نقطة في كل سطر)", photo: "الصورة",
  inFooter: "إظهار هذه الصفحة في أسفل الموقع (الفوتر)", linksTitle: "روابط القائمة والفوتر", linksSub: "حدد مكان ظهور رابط كل صفحة ثم اضغط «نشر التعديلات».", page: "الصفحة", navbar: "القائمة", footer: "الفوتر",
  seoHead: "تحسين محركات البحث (SEO)", seoHeadSub: "تحكم في ظهور كل صفحة في جوجل وعند المشاركة. تظهر تعديلات الصفحات بعد الضغط على «نشر التعديلات».", saveSeo: "حفظ إعدادات الصفحة", chars: "حرفاً", best: "الأفضل", googlePreview: "معاينة الظهور في جوجل",
  shareImage: "صورة المشاركة", shareImageSub: "تظهر عند مشاركة الصفحة على واتساب أو فيسبوك أو لينكدإن أو X.", shareAuto: "مختارة تلقائياً حالياً", allowGoogle: "إظهار هذه الصفحة في نتائج بحث جوجل", seoScore: "تقييم SEO", ok: "تم", needsFix: "يحتاج إلى تعديل",
  chkTitle: "العنوان بين 30 و60 حرفاً", chkUnique: "العنوان مختلف عن باقي الصفحات", chkDesc: "الوصف بين 70 و160 حرفاً", chkHeading: "الصفحة بها عنوان رئيسي", chkIndex: "الصفحة ظاهرة لجوجل",
  siteSeo: "إعدادات SEO للموقع بالكامل", siteSeoSub: "تنطبق على كل الصفحات وتظهر فور الحفظ.", siteUrl: "رابط الموقع", siteUrlHint: "نطاقكم الفعلي بعد نشر الموقع. يستخدمه جوجل في روابط كل الصفحات.", googleVer: "كود Google Search Console", bingVer: "كود Bing Webmaster", verHint: "الصق الكود أو وسم meta كاملاً.", defaultShare: "صورة المشاركة الافتراضية", saveSiteSeo: "حفظ إعدادات SEO",
  account: "حسابي",
  saveAdmin: "حفظ الصلاحيات", adminSaved: "تم حفظ الصلاحيات وتطبيقها فوراً.",
  noPerm: "حسابك لا يملك صلاحية لهذا القسم.", failed: "حدث خطأ ما. يرجى المحاولة مرة أخرى.", done: "تم.",
};

export const ui = { en, ar };
export type Strings = typeof en;
