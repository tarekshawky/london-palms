<?php
// Addresses: /en and /ar for the home page, /en/about and /ar/about for the others.
defined('ABSPATH') || exit;

const LP_ROUTES = '1';

add_action('init', function () {
    add_rewrite_tag('%lp_lang%', '(en|ar)');
    add_rewrite_rule('^(en|ar)/?$', 'index.php?lp_lang=$matches[1]&pagename=home', 'top');
    add_rewrite_rule('^(en|ar)/([^/]+)/?$', 'index.php?lp_lang=$matches[1]&pagename=$matches[2]', 'top');
    add_rewrite_rule('^sitemap\.xml$', 'index.php?lp_sitemap=1', 'top');
    if (get_option('lp_routes') !== LP_ROUTES) {
        flush_rewrite_rules();
        update_option('lp_routes', LP_ROUTES);
    }
});
add_filter('query_vars', fn($vars) => [...$vars, 'lp_sitemap']);
add_filter('wp_sitemaps_enabled', '__return_false');

/** The language of the page being shown. */
function lp_lang(): string
{
    return get_query_var('lp_lang') === 'ar' ? 'ar' : 'en';
}
/** The page being shown, or null. */
function lp_current(): ?array
{
    $post = get_queried_object();
    return is_page() && $post instanceof WP_Post ? lp_page($post) : null;
}

// WordPress would otherwise send /ar/about to the page's one "official" address.
add_filter('redirect_canonical', fn($to) => get_query_var('lp_lang') || get_query_var('lp_sitemap') ? false : $to);

// Links to a page, from anywhere in WordPress, go to its English version.
add_filter('page_link', function ($link, $id, $sample) {
    $post = get_post($id);
    if (!$post || !is_array(get_post_meta($id, LP_PAGE, true))) return $link;
    if ($sample) return home_url('/en/%pagename%');
    return $post->post_name === '' ? $link : lp_url('en', $post->post_name);
}, 10, 3);
add_filter('preview_post_link', fn($link, $post) => $post->post_type === 'page' && $post->post_name !== '' ? lp_url('en', $post->post_name) : $link, 10, 2);

add_action('template_redirect', function () {
    if (get_query_var('lp_sitemap')) lp_sitemap();
    $lang = get_query_var('lp_lang');
    $path = (string) wp_parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    if ($lang) {
        // One address per page: no slash at the end, and the home page is just /en.
        $page = lp_current();
        if ($page && in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
            $want = lp_url($lang, $page['slug']);
            if ($path !== wp_parse_url($want, PHP_URL_PATH)) {
                $query = (string) ($_SERVER['QUERY_STRING'] ?? '');
                wp_safe_redirect($want . ($query === '' ? '' : "?$query"), 301);
                exit;
            }
        }
        return;
    }
    if (is_feed() || is_robots() || is_favicon()) return;
    if (untrailingslashit($path) === untrailingslashit((string) wp_parse_url(home_url('/'), PHP_URL_PATH)) && !is_page()) {
        $ar = strtolower(substr((string) ($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? ''), 0, 2)) === 'ar';
        header('Vary: Accept-Language');
        nocache_headers();
        wp_safe_redirect(lp_url($ar ? 'ar' : 'en'), 302);
        exit;
    }
    if ($page = lp_current()) {
        if ($page['slug'] === '' || get_post_status($page['id']) !== 'publish') return;
        wp_safe_redirect(lp_url('en', $page['slug']), 301);
        exit;
    }
});

function lp_sitemap(): never
{
    status_header(200);
    header('Content-Type: application/xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
    echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
    foreach (lp_pages() as $p) {
        if ($p['noindex']) continue;
        $alt = '';
        foreach (['en' => 'en', 'ar' => 'ar', 'x-default' => 'en'] as $code => $l) {
            $alt .= '<xhtml:link rel="alternate" hreflang="' . $code . '" href="' . esc_url(lp_url($l, $p['slug'])) . '"/>';
        }
        $photos = [];
        foreach ($p['blocks'] as $b) if ($b['visible']) foreach ([$b['image'], ...array_column($b['items'], 'image')] as $id) if ($id && ($src = wp_get_attachment_url($id))) $photos[$id] = '<image:image><image:loc>' . esc_url($src) . '</image:loc></image:image>';
        $more = '<lastmod>' . get_post_modified_time('c', true, $p['id']) . '</lastmod>' . $alt . implode('', $photos);
        foreach (LP_LANGS as $l) echo '<url><loc>' . esc_url(lp_url($l, $p['slug'])) . "</loc>$more</url>\n";
    }
    echo '</urlset>';
    exit;
}
add_filter('robots_txt', fn($txt, $public) => $public ? trim($txt) . "\n\nSitemap: " . home_url('/sitemap.xml') . "\n" : $txt, 10, 2);
