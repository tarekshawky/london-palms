<?php
// London Palms > Email, and London Palms > SEO.
defined('ABSPATH') || exit;

add_action('admin_menu', function () {
    add_submenu_page('london-palms', 'London Palms', lp_t('Settings', 'الإعدادات'), 'edit_others_pages', 'london-palms', 'lp_settings_screen');
    add_submenu_page('london-palms', 'SEO', 'SEO', 'edit_others_pages', 'lp-seo', 'lp_seo_screen');
    add_submenu_page('london-palms', lp_t('Email', 'الإيميل'), lp_t('Email', 'الإيميل'), 'manage_options', 'lp-mail', 'lp_mail_screen');
});

add_action('admin_enqueue_scripts', function () {
    if (in_array($_GET['page'] ?? '', ['lp-seo', 'lp-mail'], true)) wp_enqueue_style('lp-admin', get_template_directory_uri() . '/assets/admin.css', [], (string) filemtime(get_template_directory() . '/assets/admin.css'));
});

/* ---------- email ---------- */

add_action('admin_post_lp_mail', function () {
    if (!current_user_can('manage_options')) wp_die('', 403);
    check_admin_referer('lp_mail');
    $new = (string) wp_unslash($_POST['password'] ?? '');
    $error = $new !== '' ? lp_mail_try($new) : lp_mail_test();
    set_transient('lp_mail_result_' . get_current_user_id(), $error === '' ? 'ok' : $error, 60);
    wp_safe_redirect(admin_url('admin.php?page=lp-mail'));
    exit;
});

function lp_mail_screen(): void
{
    $email = lp_settings()['email'];
    $set = lp_mail_password() !== '';
    $spf = lp_mail_spf(true);
    $key = 'lp_mail_result_' . get_current_user_id();
    $result = get_transient($key);
    delete_transient($key);
    echo '<div class="wrap lp-settings"><h1>' . esc_html(lp_t('Email', 'الإيميل')) . '</h1>';
    if ($result === 'ok') echo '<div class="notice notice-success"><p>' . esc_html(sprintf(lp_t('A test message was sent to %s. Check that it is in the inbox.', 'تم إرسال رسالة تجربة إلى %s. تأكد من وصولها إلى صندوق الوارد.'), $email)) . '</p></div>';
    elseif ($result) echo '<div class="notice notice-error"><p>' . esc_html(lp_t('The mailbox did not accept this password, so it was not saved. Check that it opens the mailbox in webmail, and that "Auth SMTP" is active for the domain in your names.co.uk control panel: it can have a password of its own.', 'لم يقبل صندوق البريد كلمة المرور هذه، لذلك لم تُحفظ. تأكد أنها تفتح البريد في Webmail، وأن خدمة «Auth SMTP» مفعّلة للدومين في لوحة names.co.uk، فقد تكون لها كلمة مرور خاصة بها.')) . '</p><p dir="ltr"><code>' . esc_html($result) . '</code></p></div>';
    echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '"><input type="hidden" name="action" value="lp_mail">';
    wp_nonce_field('lp_mail');
    echo '<section><h2>' . esc_html(lp_t('Now', 'الوضع الآن')) . '</h2><p><span class="dashicons ' . ($set || $spf ? 'dashicons-yes-alt" style="color:#00803c' : 'dashicons-warning" style="color:#996800') . '"></span> '
        . esc_html($set ? lp_t('Messages are sent through your mailbox.', 'تُرسل الرسائل من خلال صندوق بريدك.') : ($spf ? lp_t('Messages are sent by the web server, and your domain allows it. No password is needed.', 'تُرسل الرسائل من سيرفر الموقع ودومينك يسمح بذلك. لا حاجة إلى كلمة مرور.')
            : lp_t('Messages are sent by the web server, but your domain does not allow it yet, so they may land in the spam folder. Change the SPF record (TXT) of the domain to:', 'تُرسل الرسائل من سيرفر الموقع، لكن دومينك لا يسمح بذلك بعد، فقد تصل إلى البريد غير المرغوب. غيّر سجل SPF ‏(TXT) للدومين إلى:'))) . '</p>'
        . ($set || $spf ? '' : '<p dir="ltr"><code>v=spf1 include:spf.hosts.co.uk ' . LP_MAIL_SPF . ' ~all</code></p>') . '</section>';
    echo '<section><h2>' . esc_html(lp_t('Send through your own mailbox (optional)', 'الإرسال من خلال صندوق بريدك (اختياري)')) . '</h2><p>'
        . esc_html(lp_t('Messages from the contact form are then sent by your email provider, so they reach the inbox rather than the spam folder.', 'تُرسل رسائل نموذج التواصل من مزوّد بريدك نفسه، فتصل إلى صندوق الوارد بدلاً من البريد غير المرغوب.')) . '</p><div class="lp-grid">'
        . '<div class="lp-field"><span>' . esc_html(lp_t('Mailbox', 'صندوق البريد')) . '</span><bdi dir="ltr">' . esc_html($email) . '</bdi></div>'
        . '<label class="lp-field"><span>' . esc_html(lp_t('Password of this mailbox', 'كلمة مرور هذا الصندوق')) . '</span><input type="password" name="password" dir="ltr" autocomplete="new-password"><small>'
        . esc_html($set ? lp_t('A password is saved. Leave this empty to keep it.', 'توجد كلمة مرور محفوظة. اترك الخانة فارغة للإبقاء عليها.') : lp_t('The Auth SMTP password if there is one, otherwise the one used to read this email. Not the dashboard password.', 'كلمة مرور Auth SMTP إن وُجدت، وإلا فكلمة المرور التي تفتح بها هذا البريد. ليست كلمة مرور لوحة التحكم.')) . '</small></label></div>';
    submit_button($set ? lp_t('Save and send a test message', 'حفظ وإرسال رسالة تجربة') : lp_t('Send a test message', 'إرسال رسالة تجربة'));
    echo '</section></form></div>';
}

/* ---------- SEO ---------- */

function lp_seo_screen(): void
{
    $s = lp_settings();
    $mark = fn(bool $ok, string $text) => '<li>' . ($ok ? '<span class="dashicons dashicons-yes-alt" style="color:#00803c"></span> ' : '<span class="dashicons dashicons-warning" style="color:#996800"></span> ') . $text . '</li>';
    $photos = get_posts(['post_type' => 'attachment', 'post_mime_type' => 'image', 'post_status' => 'inherit', 'numberposts' => -1, 'fields' => 'ids']);
    $bare = count(array_filter($photos, fn($id) => lp_alt($id, 'en') === '' || lp_alt($id, 'ar') === ''));
    echo '<div class="wrap lp-settings"><h1>SEO</h1><section><h2>' . esc_html(lp_t('Website', 'الموقع')) . '</h2><ul>'
        . $mark((bool) get_option('blog_public'), esc_html(get_option('blog_public') ? lp_t('Search engines may show the website.', 'محركات البحث مسموح لها بعرض الموقع.') : lp_t('Search engines are asked to stay away: change this under Settings > Reading.', 'محركات البحث ممنوعة من الموقع: غيّر ذلك من الإعدادات ← القراءة.')))
        . $mark(true, esc_html(lp_t('Sitemap for Google:', 'خريطة الموقع لجوجل:')) . ' <a dir="ltr" href="' . esc_url(home_url('/sitemap.xml')) . '" target="_blank">' . esc_html(home_url('/sitemap.xml')) . '</a>')
        . $mark($s['googleVerification'] !== '', $s['googleVerification'] !== '' ? esc_html(lp_t('A Google Search Console code is set.', 'كود Google Search Console مضاف.')) : esc_html(lp_t('No Google Search Console code yet.', 'لم يُضف كود Google Search Console بعد.')) . ' <a href="' . esc_url(admin_url('admin.php?page=london-palms')) . '">' . esc_html(lp_t('Add it in the settings', 'أضفه من الإعدادات')) . '</a>')
        . $mark($bare === 0, esc_html($bare === 0 ? lp_t('Every photo has a description in both languages.', 'كل الصور لها وصف باللغتين.') : sprintf(lp_t('%d photos have no description in one of the languages.', 'صور بلا وصف في إحدى اللغتين: %d.'), $bare)) . ' <a href="' . esc_url(admin_url('upload.php?mode=list')) . '">' . esc_html(lp_t('Photos', 'الصور')) . '</a>')
        . '</ul></section><section><h2>' . esc_html(lp_t('How each page appears in Google', 'كيف تظهر كل صفحة في جوجل')) . '</h2><p>' . esc_html(lp_t('Change the text in the page itself, under "Google and sharing". Google may still choose its own wording.', 'غيّر النص من داخل الصفحة نفسها في قسم «جوجل والمشاركة». وقد يختار جوجل صياغته الخاصة أحياناً.')) . '</p>'
        . '<table class="widefat striped"><thead><tr><th>' . esc_html(lp_t('Page', 'الصفحة')) . '</th><th>' . esc_html(lp_t('Title and description', 'العنوان والوصف')) . '</th><th>' . esc_html(lp_t('Check', 'المراجعة')) . '</th></tr></thead><tbody>';
    foreach (lp_pages() as $p) foreach (LP_LANGS as $l) {
        $title = $p[$l]['seoTitle'] ?: $p[$l]['headline'];
        $desc = $p[$l]['seoDesc'];
        $tips = [];
        if ($p['noindex']) $tips[] = lp_t('Hidden from search engines', 'مخفية عن محركات البحث');
        if (mb_strlen($title) > 62) $tips[] = lp_t('Title may be cut off', 'العنوان قد يظهر مقطوعاً');
        if (mb_strlen($title) < 25) $tips[] = lp_t('Title is short', 'العنوان قصير');
        if ($desc === '') $tips[] = lp_t('No description', 'بلا وصف');
        elseif (mb_strlen($desc) > 165) $tips[] = lp_t('Description may be cut off', 'الوصف قد يظهر مقطوعاً');
        elseif (mb_strlen($desc) < 70) $tips[] = lp_t('Description is short', 'الوصف قصير');
        echo '<tr><td><a href="' . esc_url(get_edit_post_link($p['id'])) . '"><strong>' . esc_html(lp_title($p, lp_admin_ar() ? 'ar' : 'en')) . '</strong></a><br>' . ($l === 'ar' ? 'العربية' : 'English') . '</td><td dir="' . ($l === 'ar' ? 'rtl' : 'ltr') . '"><strong>' . esc_html($title) . '</strong> <small>(' . mb_strlen($title) . ')</small><br>' . esc_html($desc) . ' <small>(' . mb_strlen($desc) . ')</small></td><td>'
            . ($tips ? '<span style="color:#996800">' . esc_html(implode(' · ', $tips)) . '</span>' : '<span style="color:#00803c">' . esc_html(lp_t('Good', 'جيد')) . '</span>') . '</td></tr>';
    }
    echo '</tbody></table></section></div>';
}

// The description of a photo in Arabic, beside WordPress's own "Alternative Text", which is used for English.
add_filter('attachment_fields_to_edit', function ($fields, $post) {
    if (wp_attachment_is_image($post->ID)) $fields['lp_alt_ar'] = ['label' => lp_t('Description (Arabic)', 'الوصف بالعربية'), 'value' => get_post_meta($post->ID, '_lp_alt_ar', true), 'helps' => lp_t('For Google and screen readers, on the Arabic pages.', 'لجوجل وقارئات الشاشة في الصفحات العربية. أما «النص البديل» فللصفحات الإنجليزية.')];
    return $fields;
}, 10, 2);
add_filter('attachment_fields_to_save', function ($post, $in) {
    if (isset($in['lp_alt_ar'])) update_post_meta($post['ID'], '_lp_alt_ar', lp_text($in['lp_alt_ar'], 200));
    return $post;
}, 10, 2);
