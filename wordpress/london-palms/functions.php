<?php
defined('ABSPATH') || exit;

foreach (['data', 'routes', 'seo', 'render', 'mail', 'contact', 'seed'] as $file) require __DIR__ . "/inc/$file.php";
if (is_admin()) foreach (['admin-page', 'admin-settings', 'admin-seo'] as $file) require __DIR__ . "/inc/$file.php";

add_action('after_setup_theme', function () {
    add_theme_support('post-thumbnails');
    // Pages are edited with this theme's own sections editor, so they need only a title.
    remove_post_type_support('page', 'editor');
    remove_post_type_support('page', 'comments');
    remove_post_type_support('page', 'thumbnail');
    remove_post_type_support('page', 'page-attributes');
    remove_post_type_support('page', 'custom-fields');
    remove_post_type_support('page', 'author');
}, 20);
add_action('init', function () {
    foreach (['editor', 'comments', 'thumbnail', 'page-attributes', 'custom-fields', 'author'] as $s) remove_post_type_support('page', $s);
}, 20);

// Uploaded photos are resized as WebP, which is much smaller than JPEG.
add_filter('image_editor_output_format', fn($formats) => $formats + ['image/jpeg' => 'image/webp', 'image/png' => 'image/webp']);

// Lighter files, and more sizes for the browser to choose from, so that a phone never loads a large photo.
add_filter('wp_editor_set_quality', fn($quality, $type) => $type === 'image/webp' ? 75 : $quality, 10, 2);
add_action('after_setup_theme', function () {
    foreach ([240, 480, 640, 1280] as $width) add_image_size("lp-$width", $width, 9999);
});

add_action('wp_enqueue_scripts', function () {
    $dir = get_template_directory();
    $url = get_template_directory_uri();
    wp_enqueue_style('london-palms', "$url/assets/site.css", [], (string) filemtime("$dir/assets/site.css"));
    wp_enqueue_script('london-palms', "$url/assets/site.js", [], (string) filemtime("$dir/assets/site.js"), ['strategy' => 'defer']);
    // Styles for the WordPress block editor, which this website does not use.
    foreach (['wp-block-library', 'global-styles', 'classic-theme-styles'] as $style) wp_dequeue_style($style);
}, 20);
remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles');
remove_action('wp_footer', 'wp_enqueue_global_styles', 1);
remove_action('wp_head', 'print_emoji_detection_script', 7);
remove_action('wp_print_styles', 'print_emoji_styles');
remove_action('wp_enqueue_scripts', 'wp_enqueue_emoji_styles');
remove_action('wp_head', 'wp_generator');
add_filter('wp_img_tag_add_auto_sizes', '__return_false');
add_filter('xmlrpc_enabled', '__return_false');
// assets/site.js fetches the next page itself.
add_filter('wp_speculation_rules_configuration', '__return_null');
// Addresses meant for other programs, such as /?p=12: search engines should find only /en/… and /ar/….
remove_action('wp_head', 'wp_oembed_add_discovery_links');
remove_action('wp_head', 'rest_output_link_wp_head', 10);
remove_action('wp_head', 'rsd_link');
remove_action('template_redirect', 'rest_output_link_header', 11);
remove_action('template_redirect', 'wp_shortlink_header', 11);
