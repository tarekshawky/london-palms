<?php
// Titles, descriptions, language versions, sharing pictures and structured data.
defined('ABSPATH') || exit;

add_action('after_setup_theme', fn() => add_theme_support('title-tag'));
remove_action('wp_head', 'rel_canonical');
remove_action('wp_head', 'wp_shortlink_wp_head', 10);

function lp_site_name(string $lang): string
{
    return $lang === 'ar' ? 'لندن بالمز للخدمات' : 'London Palms Services Ltd';
}
add_filter('pre_get_document_title', function ($title) {
    if (is_404()) return (lp_lang() === 'ar' ? 'الصفحة غير موجودة' : 'Page not found') . ' | ' . lp_site_name(lp_lang());
    $t = lp_current()[lp_lang()] ?? null;
    return $t ? esc_html($t['seoTitle'] ?: $t['headline']) : $title;
});
add_filter('wp_robots', fn($robots) => !empty(lp_current()['noindex']) ? ['noindex' => true] + $robots : $robots);

/** The page's own choice, then its main photo, then the website's. */
function lp_share_image(array $page): string
{
    $hero = current(array_filter($page['blocks'], fn($b) => $b['visible'] && $b['type'] === 'hero' && $b['image']));
    foreach ([$page['ogImage'], $hero['image'] ?? 0, lp_settings()['ogImage']] as $id) if ($id && ($url = wp_get_attachment_url($id))) return $url;
    return get_template_directory_uri() . '/images/brand-crest.jpg';
}

add_action('wp_head', function () {
    $s = lp_settings();
    if ($icon = wp_get_attachment_url($s['favicon'])) echo '<link rel="icon" href="' . esc_url($icon) . '"/><link rel="apple-touch-icon" href="' . esc_url($icon) . '"/>' . "\n";
    if ($s['googleVerification']) echo '<meta name="google-site-verification" content="' . esc_attr($s['googleVerification']) . '"/>' . "\n";
    if ($s['bingVerification']) echo '<meta name="msvalidate.01" content="' . esc_attr($s['bingVerification']) . '"/>' . "\n";
    if (!$page = lp_current()) return;
    $lang = lp_lang();
    $url = lp_url($lang, $page['slug']);
    $title = $page[$lang]['seoTitle'] ?: $page[$lang]['headline'];
    $image = lp_share_image($page);
    echo '<link rel="canonical" href="' . esc_url($url) . '"/>' . "\n";
    foreach (['en' => 'en', 'ar' => 'ar', 'x-default' => 'en'] as $code => $l) echo '<link rel="alternate" hreflang="' . $code . '" href="' . esc_url(lp_url($l, $page['slug'])) . '"/>' . "\n";
    $meta = [
        ['name', 'description', $page[$lang]['seoDesc']], ['property', 'og:title', $title], ['property', 'og:description', $page[$lang]['seoDesc']],
        ['property', 'og:url', $url], ['property', 'og:site_name', lp_site_name($lang)], ['property', 'og:locale', $lang === 'ar' ? 'ar' : 'en_GB'],
        ['property', 'og:image', $image], ['property', 'og:image:alt', $title], ['property', 'og:type', 'website'],
        ['name', 'twitter:card', 'summary_large_image'], ['name', 'twitter:title', $title], ['name', 'twitter:description', $page[$lang]['seoDesc']], ['name', 'twitter:image', $image],
    ];
    foreach ($meta as [$kind, $name, $value]) if ($value !== '') echo "<meta $kind=\"$name\" content=\"" . esc_attr($value) . "\"/>\n";

    $id = home_url('/#business');
    $name = lp_site_name($lang);
    $business = [
        '@type' => 'ProfessionalService', '@id' => $id, 'name' => $name, 'url' => lp_url($lang),
        'logo' => wp_get_attachment_url($s['logo']) ?: null, 'image' => wp_get_attachment_url($s['ogImage']) ?: get_template_directory_uri() . '/images/brand-crest.jpg',
        'telephone' => $s['phone'], 'email' => $s['email'],
        'address' => $s['address'] ? ['@type' => 'PostalAddress', 'streetAddress' => $s['address'], 'addressLocality' => 'London', 'addressCountry' => 'GB'] : null,
        'identifier' => $s['companyNo'] ? ['@type' => 'PropertyValue', 'name' => 'Company number', 'value' => $s['companyNo']] : null,
        'sameAs' => array_values(array_filter([$s['instagram'], $s['linkedin'], $s['x'], $s['youtube']])),
        'areaServed' => ['@type' => 'City', 'name' => 'London'], 'knowsLanguage' => ['en', 'ar'],
    ];
    $graph = [array_filter($business), ['@type' => 'WebSite', '@id' => home_url('/#website'), 'url' => home_url(), 'name' => $name, 'inLanguage' => ['en', 'ar'], 'publisher' => ['@id' => $id]]];
    if ($page['slug'] !== 'home') $graph[] = ['@type' => 'BreadcrumbList', 'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => $lang === 'ar' ? 'الرئيسية' : 'Home', 'item' => lp_url($lang)],
        ['@type' => 'ListItem', 'position' => 2, 'name' => lp_title($page, $lang), 'item' => $url],
    ]];
    foreach ($page['blocks'] as $b) {
        if (!$b['visible']) continue;
        if ($b['type'] === 'services') foreach (lp_items($b, $lang) as $it) $graph[] = ['@type' => 'Service', 'name' => $it['title'], 'description' => $it['text'], 'provider' => ['@id' => $id], 'areaServed' => ['@type' => 'City', 'name' => 'London']];
        if ($b['type'] === 'faq' && ($faq = lp_items($b, $lang))) $graph[] = ['@type' => 'FAQPage', 'mainEntity' => array_map(fn($it) => ['@type' => 'Question', 'name' => $it['title'], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $it['text']]], $faq)];
    }
    echo '<script type="application/ld+json">' . wp_json_encode(['@context' => 'https://schema.org', '@graph' => $graph], JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "</script>\n";
}, 5);
