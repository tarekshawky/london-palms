<?php
// The website's content: what a page holds, and the settings. Photos are stored as media library IDs.
defined('ABSPATH') || exit;

const LP_LANGS = ['en', 'ar'];
const LP_PAGE = '_lp_page';

/** Every kind of section, with the fields it shows on the website and what each of its items holds. */
const LP_BLOCKS = [
    'hero' => ['en' => 'Main banner', 'ar' => 'القسم الرئيسي', 'fields' => ['body', 'image']],
    'gallery' => ['en' => 'Photo gallery', 'ar' => 'معرض الصور', 'fields' => ['eyebrow', 'title'], 'items' => ['image']],
    'portfolio' => ['en' => 'Property portfolio', 'ar' => 'محفظة العقارات', 'fields' => ['eyebrow', 'title', 'body'], 'items' => ['text', 'image']],
    'portfolioTeaser' => ['en' => 'Portfolio preview', 'ar' => 'لمحة من المحفظة', 'fields' => ['eyebrow', 'title', 'cta']],
    'cards' => ['en' => 'Cards', 'ar' => 'بطاقات', 'fields' => ['eyebrow', 'title', 'body'], 'items' => ['icon', 'text']],
    'imageText' => ['en' => 'Photo and text', 'ar' => 'صورة ونص', 'fields' => ['eyebrow', 'title', 'body', 'cta', 'image']],
    'textImage' => ['en' => 'Text and photo (dark)', 'ar' => 'نص وصورة (داكن)', 'fields' => ['eyebrow', 'title', 'body', 'cta', 'image']],
    'services' => ['en' => 'Services', 'ar' => 'الخدمات', 'fields' => ['eyebrow', 'title', 'body', 'cta'], 'items' => ['icon', 'text', 'points']],
    'steps' => ['en' => 'Steps', 'ar' => 'خطوات العمل', 'fields' => ['eyebrow', 'title'], 'items' => ['text']],
    'features' => ['en' => 'Features', 'ar' => 'المزايا', 'fields' => ['eyebrow', 'title', 'body', 'image'], 'items' => []],
    'testimonials' => ['en' => 'Testimonials', 'ar' => 'آراء العملاء', 'fields' => ['eyebrow', 'title'], 'items' => ['text']],
    'faq' => ['en' => 'Questions and answers', 'ar' => 'الأسئلة الشائعة', 'fields' => ['eyebrow', 'title'], 'items' => ['text']],
    'cta' => ['en' => 'Call to action', 'ar' => 'دعوة للتواصل', 'fields' => ['eyebrow', 'title', 'body', 'cta']],
    'contact' => ['en' => 'Contact form', 'ar' => 'نموذج التواصل', 'fields' => ['eyebrow', 'title', 'body', 'cta']],
];
const LP_PAGE_TEXT = ['badge', 'headline', 'body', 'cta1', 'cta2', 'seoTitle', 'seoDesc'];
const LP_ICONS = [
    'home_work', 'verified_user', 'architecture', 'event_repeat', 'shield', 'build', 'handshake', 'fact_check', 'call', 'assignment_turned_in',
    'photo_library', 'verified', 'photo_camera', 'apartment', 'public', 'translate', 'engineering', 'key', 'star', 'payments', 'support_agent',
    'description', 'schedule', 'home', 'cleaning_services', 'plumbing', 'mail', 'location_on', 'yard',
];
const LP_SERVICES = [
    'inspections' => ['en' => 'Scheduled Inspections & Asset Protection', 'ar' => 'الزيارات التفقدية وحماية الأصول'],
    'maintenance' => ['en' => 'Property Maintenance & Contractors', 'ar' => 'صيانة العقار وتنسيق المقاولين'],
    'refurbishment' => ['en' => 'Refurbishment & Project Management', 'ar' => 'التجديد وإدارة المشاريع'],
    'cleaning' => ['en' => 'Cleaning Services', 'ar' => 'خدمات التنظيف'],
    'security' => ['en' => 'Security Arrangements', 'ar' => 'الترتيبات الأمنية'],
    'gardening' => ['en' => 'Gardening & Outdoor Care', 'ar' => 'العناية بالحدائق والمساحات الخارجية'],
];
const LP_SETTINGS = [
    'logo' => 0, 'favicon' => 0, 'ogImage' => 0, 'phone' => '', 'whatsapp' => '', 'email' => '', 'address' => '', 'companyNo' => '',
    'instagram' => '', 'linkedin' => '', 'x' => '', 'youtube' => '', 'googleVerification' => '', 'bingVerification' => '', 'brochure_en' => 0, 'brochure_ar' => 0,
];
const LP_HEADINGS = [
    'main_phone' => 100, 'main_tablet' => 100, 'main_desktop' => 100, 'section_phone' => 100, 'section_tablet' => 100, 'section_desktop' => 100,
    'onLight' => '#00061a', 'onDark' => '#ffffff',
];

/* ---------- cleaning what comes in ---------- */

/** Plain text. It is escaped wherever it is shown, so characters such as < are kept. */
function lp_text(mixed $v, int $max = 5000, bool $lines = false): string
{
    if (!is_scalar($v)) return '';
    $v = str_replace(["\r\n", "\r"], "\n", wp_check_invalid_utf8((string) $v));
    $v = preg_replace($lines ? '/[\x00-\x09\x0B-\x1F\x7F]+/u' : '/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';
    return trim(mb_substr($v, 0, $max));
}

function lp_clean_page(mixed $in): array
{
    $in = is_array($in) ? $in : [];
    $page = [
        'titleAr' => lp_text($in['titleAr'] ?? '', 100),
        'nav' => !empty($in['nav']),
        'footer' => !isset($in['footer']) || (bool) $in['footer'],
        'noindex' => !empty($in['noindex']),
        'ogImage' => absint($in['ogImage'] ?? 0),
        'blocks' => [],
    ];
    foreach (LP_LANGS as $l) foreach (LP_PAGE_TEXT as $k) $page[$l][$k] = lp_text($in[$l][$k] ?? '', 2000, $k === 'body');
    $ids = [];
    foreach (is_array($in['blocks'] ?? null) ? $in['blocks'] : [] as $b) {
        if (!is_array($b) || !isset(LP_BLOCKS[$b['type'] ?? ''])) continue;
        $id = sanitize_title((string) ($b['id'] ?? ''));
        if ($id === '' || isset($ids[$id])) $id = 'b-' . strtolower(wp_generate_password(8, false));
        $ids[$id] = true;
        $block = ['id' => $id, 'type' => $b['type'], 'visible' => !empty($b['visible']), 'image' => absint($b['image'] ?? 0), 'items' => []];
        foreach (LP_LANGS as $l) foreach (['eyebrow', 'title', 'body', 'cta'] as $k) $block[$l][$k] = lp_text($b[$l][$k] ?? '', 5000, $k === 'body');
        foreach (is_array($b['items'] ?? null) ? $b['items'] : [] as $it) {
            if (!is_array($it)) continue;
            $item = ['icon' => in_array($it['icon'] ?? '', LP_ICONS, true) ? $it['icon'] : '', 'image' => absint($it['image'] ?? 0)];
            foreach (LP_LANGS as $l) foreach (['title', 'text', 'points'] as $k) $item[$l][$k] = lp_text($it[$l][$k] ?? '', 3000, $k !== 'title');
            $block['items'][] = $item;
        }
        $page['blocks'][] = $block;
    }
    return $page;
}

function lp_clean_headings(mixed $in): array
{
    $in = is_array($in) ? $in : [];
    $out = [];
    foreach (LP_HEADINGS as $k => $default) {
        $v = $in[$k] ?? $default;
        $out[$k] = is_int($default) ? min(130, max(70, (int) $v)) : (sanitize_hex_color((string) $v) ?: $default);
    }
    return $out;
}

/* ---------- reading ---------- */

function lp_settings(): array
{
    $saved = get_option('lp_settings');
    return array_merge(LP_SETTINGS, is_array($saved) ? $saved : []);
}

/** A page's content with its slug and titles, or null for pages this theme did not make. */
function lp_page(WP_Post $post): ?array
{
    $data = get_post_meta($post->ID, LP_PAGE, true);
    if (!is_array($data)) return null;
    return ['id' => $post->ID, 'slug' => $post->post_name, 'titleEn' => $post->post_title] + $data;
}

/** Every published page, in menu order. */
function lp_pages(): array
{
    static $pages;
    return $pages ??= array_values(array_filter(array_map('lp_page', get_posts([
        'post_type' => 'page', 'post_status' => 'publish', 'numberposts' => -1, 'orderby' => ['menu_order' => 'ASC', 'ID' => 'ASC'],
    ]))));
}

function lp_url(string $lang, string $slug = 'home'): string
{
    return home_url("/$lang" . ($slug === 'home' ? '' : "/$slug"));
}
function lp_title(array $page, string $lang): string
{
    return $lang === 'ar' && $page['titleAr'] !== '' ? $page['titleAr'] : $page['titleEn'];
}
/** The page when it is published, otherwise the home page section of the same name. */
function lp_link(string $lang, string $slug): string
{
    return in_array($slug, array_column(lp_pages(), 'slug'), true) ? lp_url($lang, $slug) : lp_url($lang) . "#$slug";
}
/** The first visible portfolio section on the website, for the preview of it on other pages. */
function lp_portfolio(string $lang): ?array
{
    foreach (lp_pages() as $p) foreach ($p['blocks'] as $b) {
        if ($b['type'] === 'portfolio' && $b['visible']) return ['block' => $b, 'href' => $p['slug'] === 'home' ? lp_url($lang) . '#' . $b['id'] : lp_url($lang, $p['slug'])];
    }
    return null;
}
function lp_brochure(string $lang): string
{
    return wp_get_attachment_url(lp_settings()["brochure_$lang"]) ?: get_template_directory_uri() . "/brochure/london-palms-brochure-$lang.pdf";
}
function lp_tel(string $phone): string
{
    return 'tel:' . preg_replace('/[^\d+]/', '', $phone);
}
function lp_whatsapp(string $phone): string
{
    return 'https://wa.me/' . preg_replace('/\D/', '', $phone);
}

/** Whether the person signed in uses WordPress in Arabic: the dashboard's own texts follow. */
function lp_admin_ar(): bool
{
    return str_starts_with(get_user_locale(), 'ar');
}
function lp_t(string $en, string $ar): string
{
    return lp_admin_ar() ? $ar : $en;
}

// Earlier versions of a page keep their content too, so "Revisions" in the page editor can bring one back.
add_action('init', fn() => register_post_meta('page', LP_PAGE, ['type' => 'object', 'single' => true, 'revisions_enabled' => true, 'show_in_rest' => false, 'auth_callback' => fn() => current_user_can('edit_pages')]));
add_filter('wp_revisions_to_keep', fn($keep, $post) => $post->post_type === 'page' ? 20 : $keep, 10, 2);
