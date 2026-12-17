<?php
// The editor on each page: its texts in both languages and its sections. assets/admin.js draws it from the data printed here.
defined('ABSPATH') || exit;

add_filter('use_block_editor_for_post_type', fn($use, $type) => $type === 'page' ? false : $use, 10, 2);
add_filter('enter_title_here', fn($text, $post) => $post->post_type === 'page' ? lp_t('Page name in English (shown in the menu)', 'اسم الصفحة بالإنجليزية (يظهر في القائمة)') : $text, 10, 2);

add_action('add_meta_boxes_page', function () {
    add_meta_box('lp-page', lp_t('Page content', 'محتوى الصفحة'), 'lp_page_box', 'page', 'normal', 'high');
    remove_meta_box('slugdiv', 'page', 'normal');
});

/** A small preview and the name of each photo used, for the editor. */
function lp_photo_info(array $ids): object
{
    $out = [];
    foreach (array_unique(array_filter($ids)) as $id) if ($url = wp_get_attachment_image_url($id, 'thumbnail')) $out[$id] = ['url' => $url, 'name' => get_the_title($id)];
    return (object) $out;
}

function lp_page_box(WP_Post $post): void
{
    $page = lp_clean_page(get_post_meta($post->ID, LP_PAGE, true) ?: ['blocks' => [['type' => 'hero', 'id' => 'hero', 'visible' => true]]]);
    $ids = [$page['ogImage']];
    foreach ($page['blocks'] as $b) $ids = [...$ids, $b['image'], ...array_column($b['items'], 'image')];
    wp_nonce_field('lp_page', 'lp_page_nonce');
    echo '<div id="lp-editor"><p>' . esc_html(lp_t('Loading…', 'جارٍ التحميل…')) . '</p></div>';
    echo '<p><label>' . esc_html(lp_t('Position in the menu (smallest first)', 'الترتيب في القائمة (الأصغر أولاً)')) . ' <input type="number" name="menu_order" min="0" value="' . (int) $post->menu_order . '" class="small-text"></label></p>';
    // Sent back by the form; only the editor changes it, so without JavaScript nothing is lost.
    echo '<textarea name="lp_page" id="lp-page-data" hidden>' . esc_textarea(wp_json_encode($page)) . '</textarea>';
    echo '<script type="application/json" id="lp-page-photos">' . wp_json_encode(lp_photo_info($ids), JSON_HEX_TAG) . '</script>';
}

add_action('save_post_page', function ($id) {
    if (!isset($_POST['lp_page'], $_POST['lp_page_nonce']) || !wp_verify_nonce(sanitize_key($_POST['lp_page_nonce']), 'lp_page')) return;
    if ((defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) || wp_is_post_revision($id) || !current_user_can('edit_post', $id)) return;
    $in = json_decode(wp_unslash($_POST['lp_page']), true);
    if (is_array($in)) update_post_meta($id, LP_PAGE, wp_slash(lp_clean_page($in)));
});

// The home page is the one page that must stay.
add_filter('map_meta_cap', function ($caps, $cap, $user, $args) {
    if ($cap === 'delete_post' && !empty($args[0]) && ($post = get_post($args[0])) && $post->post_type === 'page' && $post->post_name === 'home' && is_array(get_post_meta($post->ID, LP_PAGE, true))) return ['do_not_allow'];
    return $caps;
}, 10, 4);

add_action('admin_enqueue_scripts', function () {
    $screen = get_current_screen();
    $settings = $screen->id === 'toplevel_page_london-palms';
    if (!$settings && !($screen->base === 'post' && $screen->post_type === 'page')) return;
    $dir = get_template_directory();
    $url = get_template_directory_uri();
    wp_enqueue_media();
    wp_enqueue_style('lp-admin', "$url/assets/admin.css", [], (string) filemtime("$dir/assets/admin.css"));
    wp_enqueue_script('lp-admin', "$url/assets/admin.js", ['media-editor'], (string) filemtime("$dir/assets/admin.js"), true);
    $ar = lp_admin_ar();
    $blocks = array_map(fn($b) => ['name' => $b[$ar ? 'ar' : 'en'], 'fields' => $b['fields'], 'items' => $b['items'] ?? null], LP_BLOCKS);
    wp_add_inline_script('lp-admin', 'window.LP = ' . wp_json_encode(['blocks' => $blocks, 'icons' => LP_ICONS, 't' => lp_editor_texts()], JSON_HEX_TAG) . ';', 'before');
});

function lp_editor_texts(): array
{
    return [
        'texts' => lp_t('Main texts', 'النصوص الرئيسية'), 'seo' => lp_t('Google and sharing', 'جوجل والمشاركة'), 'where' => lp_t('Menu and footer', 'القائمة وأسفل الموقع'), 'sections' => lp_t('Page sections', 'أقسام الصفحة'),
        'badge' => lp_t('Small line above the headline', 'السطر الصغير فوق العنوان'), 'headline' => lp_t('Headline', 'العنوان الرئيسي'), 'pageBody' => lp_t('Introduction', 'المقدمة'), 'cta1' => lp_t('First button', 'الزر الأول'), 'cta2' => lp_t('Second button', 'الزر الثاني'),
        'textsHint' => lp_t('Shown in the page\'s main banner.', 'تظهر في القسم الرئيسي للصفحة.'),
        'seoTitle' => lp_t('Title in Google (30–60 letters)', 'العنوان في جوجل (30–60 حرفاً)'), 'seoDesc' => lp_t('Description in Google (70–160 letters)', 'الوصف في جوجل (70–160 حرفاً)'), 'noindex' => lp_t('Hide this page from Google', 'إخفاء هذه الصفحة من جوجل'), 'ogImage' => lp_t('Picture shown when the page is shared', 'الصورة عند مشاركة الصفحة'),
        'titleAr' => lp_t('Page name in Arabic', 'اسم الصفحة بالعربية'), 'nav' => lp_t('Show in the top menu', 'إظهار في القائمة العلوية'), 'footer' => lp_t('Show at the bottom of the website', 'إظهار أسفل الموقع'),
        'eyebrow' => lp_t('Small line above the title', 'السطر الصغير فوق العنوان'), 'title' => lp_t('Title', 'العنوان'), 'body' => lp_t('Text', 'النص'), 'cta' => lp_t('Button', 'الزر'), 'image' => lp_t('Photo', 'الصورة'), 'icon' => lp_t('Icon', 'الأيقونة'),
        'text' => lp_t('Text', 'النص'), 'area' => lp_t('Area', 'المنطقة'), 'points' => lp_t('Points, one per line', 'النقاط، كل نقطة في سطر'), 'item' => lp_t('Item', 'عنصر'), 'addItem' => lp_t('Add item', 'إضافة عنصر'), 'none' => lp_t('None', 'بدون'),
        'choose' => lp_t('Choose photo', 'اختيار صورة'), 'change' => lp_t('Change', 'تغيير'), 'remove' => lp_t('Remove', 'إزالة'), 'use' => lp_t('Use this', 'استخدام'), 'chooseFile' => lp_t('Choose PDF', 'اختيار ملف PDF'),
        'up' => lp_t('Move up', 'تحريك لأعلى'), 'down' => lp_t('Move down', 'تحريك لأسفل'), 'hide' => lp_t('Hide', 'إخفاء'), 'show' => lp_t('Show', 'إظهار'), 'delete' => lp_t('Delete', 'حذف'), 'hidden' => lp_t('Hidden', 'مخفي'),
        'confirm' => lp_t('Delete this section?', 'حذف هذا القسم؟'), 'add' => lp_t('Add section', 'إضافة قسم'), 'letters' => lp_t('letters', 'حرف'),
        'heroHint' => lp_t('This banner shows the main texts above. The text here is the small line under the buttons.', 'يعرض هذا القسم النصوص الرئيسية أعلاه. النص هنا هو السطر الصغير تحت الأزرار.'),
        'teaserHint' => lp_t('Shows the first three homes from the portfolio page.', 'يعرض أول ثلاثة عقارات من صفحة المحفظة.'),
        'contrast' => lp_t('This colour is hard to read on its background.', 'هذا اللون صعب القراءة على خلفيته.'),
    ];
}

/* ---------- the list of pages ---------- */

add_filter('manage_page_posts_columns', fn($cols) => ['cb' => $cols['cb'] ?? '', 'title' => $cols['title'], 'lp_ar' => lp_t('Arabic name', 'الاسم بالعربية'), 'lp_where' => lp_t('Shown in', 'يظهر في'), 'lp_view' => lp_t('View', 'عرض')]);
add_action('manage_page_posts_custom_column', function ($col, $id) {
    if (!$page = lp_page(get_post($id))) return;
    if ($col === 'lp_ar') echo '<bdi>' . esc_html($page['titleAr']) . '</bdi>';
    if ($col === 'lp_where') echo esc_html(implode(lp_t(', ', '، '), array_filter([$page['nav'] ? lp_t('Menu', 'القائمة') : '', $page['footer'] ? lp_t('Footer', 'أسفل الموقع') : ''])) ?: '—');
    if ($col === 'lp_view' && $page['slug'] !== '') echo '<a href="' . esc_url(lp_url('en', $page['slug'])) . '" target="_blank">English</a> · <a href="' . esc_url(lp_url('ar', $page['slug'])) . '" target="_blank">العربية</a>';
}, 10, 2);
add_action('pre_get_posts', function ($q) {
    if ($q->is_main_query() && $q->get('post_type') === 'page' && !$q->get('orderby')) {
        $q->set('orderby', ['menu_order' => 'ASC', 'ID' => 'ASC']);
    }
});
