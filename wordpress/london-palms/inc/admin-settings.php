<?php
// "London Palms" in the dashboard: contact details, pictures, headings, brochure. Also the list of inquiries.
defined('ABSPATH') || exit;

add_action('admin_menu', function () {
    add_menu_page('London Palms', 'London Palms', 'edit_others_pages', 'london-palms', 'lp_settings_screen', 'dashicons-admin-home', 2);
    // Parts of WordPress this website does not use.
    remove_menu_page('edit.php');
    remove_menu_page('edit-comments.php');
});
add_action('admin_bar_menu', function ($bar) {
    foreach (['comments', 'new-post', 'customize'] as $id) $bar->remove_node($id);
}, 999);

add_action('admin_post_lp_settings', function () {
    if (!current_user_can('edit_others_pages')) wp_die(esc_html(lp_t('You cannot change these settings.', 'لا يمكنك تغيير هذه الإعدادات.')), 403);
    check_admin_referer('lp_settings');
    $in = wp_unslash($_POST);
    $s = [];
    $bad = false;
    foreach (LP_SETTINGS as $k => $default) {
        $v = $in['s'][$k] ?? $default;
        if (is_int($default)) $s[$k] = absint($v);
        elseif (in_array($k, ['instagram', 'linkedin', 'x', 'youtube'], true)) $s[$k] = esc_url_raw(lp_text($v, 300), ['https', 'http']);
        // People paste the whole tag: keep just the code.
        elseif (str_ends_with($k, 'Verification')) $s[$k] = preg_replace('/[^\w.=-]/', '', preg_match('/content=["\']([^"\']+)/', lp_text($v, 500), $m) ? $m[1] : lp_text($v, 200));
        else $s[$k] = lp_text($v, 300);
    }
    if (!is_email($s['email'])) {
        $bad = true; // messages from the website go here
        $s['email'] = lp_settings()['email'];
    }
    update_option('lp_settings', $s);
    update_option('lp_headings', lp_clean_headings($in['h'] ?? []));
    wp_safe_redirect(admin_url('admin.php?page=london-palms&saved=' . ($bad ? 'email' : '1')));
    exit;
});

function lp_settings_screen(): void
{
    $s = lp_settings();
    $h = lp_clean_headings(get_option('lp_headings'));
    $text = fn(string $k, string $label, string $type = 'text', string $hint = '') => printf(
        '<label class="lp-field"><span>%s</span><input type="%s" name="s[%s]" value="%s" dir="ltr">%s</label>', esc_html($label), $type, $k, esc_attr($s[$k]), $hint ? '<small>' . esc_html($hint) . '</small>' : '');
    $pick = function (string $k, string $label, string $kind = 'image') use ($s) {
        $url = $kind === 'image' ? wp_get_attachment_image_url($s[$k], 'thumbnail') : '';
        printf('<div class="lp-field" data-pick="%s" data-url="%s" data-name="%s"><span>%s</span><input type="hidden" name="s[%s]" value="%d"></div>', $kind, esc_url((string) $url), esc_attr($s[$k] ? get_the_title($s[$k]) : ''), esc_html($label), $k, $s[$k]);
    };
    $saved = sanitize_key($_GET['saved'] ?? '');
    echo '<div class="wrap lp-settings"><h1>' . esc_html(lp_t('London Palms settings', 'إعدادات لندن بالمز')) . '</h1>';
    if ($saved === '1') echo '<div class="notice notice-success is-dismissible"><p>' . esc_html(lp_t('Saved. The website is updated.', 'تم الحفظ وتحديث الموقع.')) . '</p></div>';
    if ($saved === 'email') echo '<div class="notice notice-error"><p>' . esc_html(lp_t('Saved, except the email address, which is not valid. The earlier one was kept.', 'تم الحفظ ما عدا البريد الإلكتروني لأنه غير صحيح، وبقي البريد السابق.')) . '</p></div>';
    echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '"><input type="hidden" name="action" value="lp_settings">';
    wp_nonce_field('lp_settings');

    echo '<section><h2>' . esc_html(lp_t('Contact details', 'بيانات التواصل')) . '</h2><div class="lp-grid">';
    $text('phone', lp_t('Phone', 'الهاتف'), 'tel');
    $text('whatsapp', lp_t('WhatsApp', 'واتساب'), 'tel');
    $text('email', lp_t('Email', 'البريد الإلكتروني'), 'email', lp_t('Messages from the website are sent here.', 'رسائل الموقع تصل إلى هذا البريد.'));
    $text('address', lp_t('Address', 'العنوان'));
    $text('companyNo', lp_t('Company number', 'رقم الشركة'));
    foreach (['instagram' => 'Instagram', 'linkedin' => 'LinkedIn', 'x' => 'X (Twitter)', 'youtube' => 'YouTube'] as $k => $label) $text($k, $label, 'url');
    echo '</div></section>';

    echo '<section><h2>' . esc_html(lp_t('Pictures', 'الصور')) . '</h2><div class="lp-grid">';
    $pick('logo', lp_t('Logo', 'الشعار'));
    $pick('favicon', lp_t('Browser tab icon', 'أيقونة المتصفح'));
    $pick('ogImage', lp_t('Picture shown when the website is shared', 'الصورة عند مشاركة الموقع'));
    echo '</div></section>';

    echo '<section><h2>' . esc_html(lp_t('Heading size and colour', 'حجم ولون العناوين')) . '</h2><p>' . esc_html(lp_t('100% is the design\'s own size.', '100% هو حجم التصميم الأصلي.')) . '</p><table class="lp-sizes"><tr><td></td>';
    $screens = ['phone' => lp_t('Phone', 'الموبايل'), 'tablet' => lp_t('Tablet', 'التابلت'), 'desktop' => lp_t('Computer', 'الكمبيوتر')];
    foreach ($screens as $label) echo '<th>' . esc_html($label) . '</th>';
    echo '</tr>';
    foreach (['main' => lp_t('Main headings', 'العناوين الرئيسية'), 'section' => lp_t('Section headings', 'عناوين الأقسام')] as $level => $label) {
        echo '<tr><th>' . esc_html($label) . '</th>';
        foreach ($screens as $screen => $name) printf('<td><input type="number" min="70" max="130" step="5" name="h[%1$s]" value="%2$d" aria-label="%3$s"> %%</td>', "{$level}_$screen", $h["{$level}_$screen"], esc_attr("$label, $name"));
        echo '</tr>';
    }
    echo '</table><div class="lp-grid">';
    foreach (['onLight' => [lp_t('Colour on light backgrounds', 'اللون على الخلفيات الفاتحة'), '#f7f9fd'], 'onDark' => [lp_t('Colour on navy backgrounds', 'اللون على الخلفيات الكحلية'), '#0a1e42']] as $k => [$label, $ground])
        printf('<label class="lp-field"><span>%s</span><input type="color" name="h[%s]" value="%s" data-ground="%s"></label>', esc_html($label), $k, esc_attr($h[$k]), $ground);
    echo '</div></section>';

    echo '<section><h2>' . esc_html(lp_t('Brochure', 'الكتيّب')) . '</h2><p>' . esc_html(lp_t('The PDF visitors download. With none chosen, the one that came with the website is used.', 'ملف PDF الذي يحمّله الزوار. عند عدم الاختيار يُستخدم الملف المرفق مع الموقع.')) . '</p><div class="lp-grid">';
    $pick('brochure_en', lp_t('English PDF', 'الملف الإنجليزي'), 'pdf');
    $pick('brochure_ar', lp_t('Arabic PDF', 'الملف العربي'), 'pdf');
    echo '</div></section>';

    echo '<section><h2>' . esc_html(lp_t('Search engines', 'محركات البحث')) . '</h2><div class="lp-grid">';
    $text('googleVerification', lp_t('Google Search Console code', 'كود Google Search Console'));
    $text('bingVerification', lp_t('Bing Webmaster code', 'كود Bing Webmaster'));
    echo '</div></section>';
    submit_button(lp_t('Save settings', 'حفظ الإعدادات'));
    echo '</form></div>';
}

/* ---------- inquiries ---------- */

add_filter('manage_' . LP_INQUIRY . '_posts_columns', fn($cols) => ['cb' => $cols['cb'] ?? '', 'title' => lp_t('Name', 'الاسم'), 'lp_contact' => lp_t('Contact', 'التواصل'), 'lp_service' => lp_t('Service', 'الخدمة'), 'lp_status' => lp_t('Status', 'الحالة'), 'date' => lp_t('Date', 'التاريخ')]);
add_action('manage_' . LP_INQUIRY . '_posts_custom_column', function ($col, $id) {
    $v = get_post_meta($id, '_lp_inquiry', true);
    if (!is_array($v)) return;
    if ($col === 'lp_contact') echo '<bdi dir="ltr"><a href="mailto:' . esc_attr($v['email']) . '">' . esc_html($v['email']) . '</a></bdi><br><bdi dir="ltr">' . esc_html($v['phone']) . '</bdi>';
    if ($col === 'lp_service') echo esc_html(LP_SERVICES[$v['service']][lp_admin_ar() ? 'ar' : 'en'] ?? '');
    if ($col === 'lp_status') {
        echo get_post_meta($id, '_lp_replied', true) === '1' ? esc_html(lp_t('Replied', 'تم الرد')) : '<strong>' . esc_html(lp_t('Waiting for a reply', 'بانتظار الرد')) . '</strong>';
        if (get_post_meta($id, '_lp_emailed', true) === '0') echo '<br><small>' . esc_html(lp_t('The email about this message was not sent.', 'لم يُرسل إيميل بهذه الرسالة.')) . '</small>';
    }
}, 10, 2);
add_action('add_meta_boxes_' . LP_INQUIRY, function () {
    remove_meta_box('slugdiv', LP_INQUIRY, 'normal');
    remove_meta_box('submitdiv', LP_INQUIRY, 'side');
    add_meta_box('lp-inquiry', lp_t('Message', 'الرسالة'), function ($post) {
        $v = get_post_meta($post->ID, '_lp_inquiry', true);
        if (!is_array($v)) return;
        $done = get_post_meta($post->ID, '_lp_replied', true) === '1';
        $row = fn(string $label, string $html) => print('<tr><th scope="row">' . esc_html($label) . "</th><td>$html</td></tr>");
        echo '<table class="form-table">';
        $row(lp_t('Name', 'الاسم'), '<bdi>' . esc_html($v['name']) . '</bdi>');
        $row(lp_t('Email', 'البريد الإلكتروني'), '<a dir="ltr" href="mailto:' . esc_attr($v['email']) . '">' . esc_html($v['email']) . '</a>');
        $row(lp_t('Phone', 'الهاتف'), $v['phone'] ? '<a dir="ltr" href="' . esc_attr(lp_tel($v['phone'])) . '">' . esc_html($v['phone']) . '</a>' : '—');
        $row(lp_t('Service', 'الخدمة'), esc_html(LP_SERVICES[$v['service']][lp_admin_ar() ? 'ar' : 'en'] ?? ''));
        $row(lp_t('Website language', 'لغة الموقع'), $v['lang'] === 'ar' ? 'العربية' : 'English');
        $row(lp_t('Sent', 'أُرسلت'), esc_html(get_the_date('', $post) . ' ' . get_the_time('', $post)));
        $row(lp_t('Message', 'الرسالة'), '<div dir="auto">' . nl2br(esc_html($v['message'] ?: '—')) . '</div>');
        echo '</table>';
        wp_nonce_field('lp_inquiry', 'lp_inquiry_nonce');
        echo '<p><label><input type="checkbox" name="lp_replied" value="1"' . checked($done, true, false) . '> ' . esc_html(lp_t('I have replied to this client', 'تم الرد على هذا العميل')) . '</label></p>';
        submit_button(lp_t('Save', 'حفظ'), 'primary', 'save', false);
    }, LP_INQUIRY, 'normal', 'high');
});
add_action('save_post_' . LP_INQUIRY, function ($id) {
    if (!isset($_POST['lp_inquiry_nonce']) || !wp_verify_nonce(sanitize_key($_POST['lp_inquiry_nonce']), 'lp_inquiry') || !current_user_can('edit_post', $id)) return;
    update_post_meta($id, '_lp_replied', empty($_POST['lp_replied']) ? '0' : '1');
});
add_filter('post_row_actions', function ($actions, $post) {
    if ($post->post_type === LP_INQUIRY) unset($actions['inline hide-if-no-js'], $actions['view']);
    return $actions;
}, 10, 2);
