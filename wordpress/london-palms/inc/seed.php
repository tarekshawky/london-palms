<?php
// Puts the website's pages, photos and settings into WordPress the first time the theme is switched on.
defined('ABSPATH') || exit;

add_action('after_switch_theme', function () {
    if (!get_option('lp_seeded')) lp_seed();
    flush_rewrite_rules();
});

/** Runs once. If it is cut off, running it again carries on: pages and photos already there are kept as they are. */
function lp_seed(): void
{
    require_once ABSPATH . 'wp-admin/includes/image.php';
    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/media.php';
    if (function_exists('set_time_limit')) @set_time_limit(300);
    $dir = get_template_directory();
    $content = json_decode((string) file_get_contents("$dir/content.json"), true);

    // The addresses /en/about need WordPress's "pretty" links.
    if (!get_option('permalink_structure')) {
        global $wp_rewrite;
        $wp_rewrite->set_permalink_structure('/%postname%/');
    }

    $ids = [];
    foreach ($content['media'] as [$file, $name]) $ids["/images/$file"] = lp_seed_photo("$dir/images/$file", $file, $name);
    lp_seed_alts($content['alts'] ?? []);
    $photo = fn($path) => $ids[$path] ?? 0;

    foreach ($content['pages'] as $i => $p) {
        $found = get_posts(['post_type' => 'page', 'name' => $p['slug'], 'post_status' => 'any', 'numberposts' => 1]);
        if ($found && is_array(get_post_meta($found[0]->ID, LP_PAGE, true))) continue;
        $p['ogImage'] = $photo($p['ogImage'] ?? '');
        foreach ($p['blocks'] as &$b) {
            $b['image'] = $photo($b['image']);
            foreach ($b['items'] as &$it) $it['image'] = $photo($it['image']);
            unset($it);
        }
        unset($b);
        wp_insert_post(wp_slash([
            'ID' => $found[0]->ID ?? 0, 'post_type' => 'page', 'post_name' => $p['slug'], 'post_title' => $p['titleEn'], 'post_status' => $p['published'] ? 'publish' : 'draft', 'menu_order' => $i,
            'meta_input' => [LP_PAGE => lp_clean_page($p)],
        ]));
    }
    if (!get_option('lp_settings')) {
        $s = $content['settings'];
        foreach (['logo', 'favicon', 'ogImage'] as $k) $s[$k] = $photo($s[$k]);
        update_option('lp_settings', array_merge(LP_SETTINGS, array_intersect_key($s, LP_SETTINGS)));
    }
    if (!get_option('lp_headings')) update_option('lp_headings', lp_clean_headings($content['headings'] ?? []));
    update_option('lp_seeded', 1);
}

/** Describes the photos that came with the website, unless someone already has. */
function lp_seed_alts(array $alts): int
{
    $n = 0;
    foreach ($alts as $file => $text) {
        $found = get_posts(['post_type' => 'attachment', 'post_status' => 'any', 'numberposts' => 1, 'fields' => 'ids', 'meta_key' => '_lp_source', 'meta_value' => $file]);
        foreach ($found as $id) foreach (['_wp_attachment_image_alt' => $text['en'], '_lp_alt_ar' => $text['ar']] as $key => $value) if (get_post_meta($id, $key, true) === '') $n += (bool) update_post_meta($id, $key, $value);
    }
    return $n;
}

function lp_seed_photo(string $path, string $file, string $name): int
{
    $found = get_posts(['post_type' => 'attachment', 'post_status' => 'any', 'numberposts' => 1, 'fields' => 'ids', 'meta_key' => '_lp_source', 'meta_value' => $file]);
    if ($found) return $found[0];
    $copy = wp_tempnam($file);
    if (!$copy || !copy($path, $copy)) return 0;
    $id = media_handle_sideload(['name' => $file, 'tmp_name' => $copy], 0, $name);
    if (is_wp_error($id)) {
        @unlink($copy);
        error_log("London Palms: $file was not added: " . $id->get_error_message());
        return 0;
    }
    update_post_meta($id, '_lp_source', $file);
    return $id;
}
