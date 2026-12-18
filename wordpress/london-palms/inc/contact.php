<?php
// The contact form. Each message is saved in the dashboard under "Client Inquiries", then emailed.
defined('ABSPATH') || exit;

const LP_INQUIRY = 'lp_inquiry';

add_action('init', function () {
    $ar = lp_admin_ar();
    register_post_type(LP_INQUIRY, [
        'labels' => [
            'name' => $ar ? 'رسائل العملاء' : 'Client Inquiries', 'singular_name' => $ar ? 'رسالة' : 'Inquiry', 'edit_item' => $ar ? 'رسالة عميل' : 'Client inquiry',
            'search_items' => $ar ? 'بحث في الرسائل' : 'Search inquiries', 'not_found' => $ar ? 'لا توجد رسائل بعد.' : 'No inquiries yet.', 'not_found_in_trash' => $ar ? 'لا توجد رسائل محذوفة.' : 'No deleted inquiries.',
        ],
        'public' => false, 'show_ui' => true, 'show_in_rest' => false, 'menu_icon' => 'dashicons-email-alt', 'menu_position' => 3, 'supports' => [''],
        'capability_type' => 'page', 'map_meta_cap' => true, 'capabilities' => ['create_posts' => 'do_not_allow'],
    ]);
});

const LP_FORM = [
    'en' => [
        'name' => 'Full Name', 'email' => 'Email Address', 'phone' => 'Phone / WhatsApp', 'service' => 'Service', 'notes' => 'Property Details',
        'hint' => 'e.g., W1K apartment, monthly inspection & maintenance oversight', 'send' => 'Send Consultation Request',
        'done' => 'Thank you. Our London team will reply shortly.', 'invalid' => 'Please check your name and email address, then send again.',
        'rate' => 'You have sent several requests. Please call us, or try again in a few minutes.', 'failed' => 'Your message could not be sent. Please call or email us instead.',
    ],
    'ar' => [
        'name' => 'الاسم الكامل', 'email' => 'البريد الإلكتروني', 'phone' => 'الهاتف / واتساب', 'service' => 'الخدمة', 'notes' => 'تفاصيل العقار',
        'hint' => 'مثال: شقة في W1K، زيارات تفقدية شهرية ومتابعة الصيانة', 'send' => 'إرسال طلب الاستشارة',
        'done' => 'شكراً لكم. سيرد عليكم فريقنا في لندن قريباً.', 'invalid' => 'يرجى التأكد من الاسم والبريد الإلكتروني ثم إعادة الإرسال.',
        'rate' => 'لقد أرسلتم عدة طلبات. يرجى الاتصال بنا أو المحاولة بعد بضع دقائق.', 'failed' => 'تعذّر إرسال الرسالة. يرجى الاتصال بنا أو مراسلتنا بالبريد الإلكتروني.',
    ],
];

/** What the form was sent with, when it came back with a problem. */
$GLOBALS['lp_form'] = ['error' => '', 'values' => []];

// The fields are named lp_…: WordPress keeps plain names such as "name" for its own use.
add_action('template_redirect', function () {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !isset($_POST['lp_contact']) || !lp_current()) return;
    $post = wp_unslash($_POST);
    $v = [];
    foreach (['name' => 120, 'email' => 200, 'phone' => 40, 'service' => 40, 'message' => 3000] as $k => $max) $v[$k] = lp_text($post["lp_$k"] ?? '', $max, $k === 'message');
    $error = lp_text($post['lp_website'] ?? '') !== '' ? '' : lp_take_inquiry($v, lp_lang()); // a filled-in hidden field is a robot: let it think it worked

    nocache_headers();
    if (str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')) wp_send_json($error ? ['ok' => false, 'error' => $error] : ['ok' => true]);
    if (!$error) {
        wp_safe_redirect(add_query_arg('sent', '1', lp_url(lp_lang(), lp_current()['slug'])) . '#' . sanitize_title(lp_text($post['lp_contact'])));
        exit;
    }
    $GLOBALS['lp_form'] = ['error' => $error, 'values' => $v];
}, 20);

function lp_take_inquiry(array $v, string $lang): string
{
    if ($v['name'] === '' || !is_email($v['email']) || !isset(LP_SERVICES[$v['service']])) return 'invalid';
    foreach ([['lp_inq_' . md5(wp_salt() . ($_SERVER['REMOTE_ADDR'] ?? '')), 5, 600], ['lp_inq_all', 200, 3600]] as [$key, $max, $seconds]) {
        $recent = array_filter((array) get_transient($key), fn($t) => $t > time() - $seconds);
        if (count($recent) >= $max) return 'rate';
        $recent[] = time();
        set_transient($key, $recent, $seconds);
    }
    $id = wp_insert_post(wp_slash(['post_type' => LP_INQUIRY, 'post_status' => 'publish', 'post_title' => $v['name'], 'meta_input' => ['_lp_inquiry' => $v + ['lang' => $lang], '_lp_replied' => '0']]));
    $sent = lp_mail_inquiry($v, $lang);
    if ($id && !is_wp_error($id)) {
        update_post_meta($id, '_lp_emailed', $sent ? '1' : '0');
        return '';
    }
    return $sent ? '' : 'failed';
}

function lp_mail_inquiry(array $v, string $lang): bool
{
    $to = lp_settings()['email'];
    if (!is_email($to)) return false;
    $name = str_replace(['"', '<', '>', ',', ';'], ' ', $v['name']);
    return lp_mail($to, "New website inquiry: {$v['name']}", implode("\n", [
        "Name: {$v['name']}", "Email: {$v['email']}", 'Phone: ' . ($v['phone'] ?: '-'), 'Service: ' . LP_SERVICES[$v['service']]['en'],
        'Website language: ' . ($lang === 'ar' ? 'Arabic' : 'English'), '', $v['message'] ?: '(no message)', '', '--', 'Reply to this email to answer the client directly.',
    ]), ["From: London Palms Website <$to>", "Reply-To: $name <{$v['email']}>"]);
}

function lp_contact_form(string $lang, string $label, string $id): void
{
    $t = LP_FORM[$lang];
    ['error' => $error, 'values' => $v] = $GLOBALS['lp_form'];
    if (isset($_GET['sent']) && !$error) {
        echo '<p role="status" class="rise rounded-base bg-gold-soft p-4 text-title-md text-on-gold-soft">' . $t['done'] . '</p>';
        return;
    }
    $val = fn(string $k) => esc_attr($v[$k] ?? '');
    ?>
<form class="grid gap-4 sm:grid-cols-2" method="post" action="#<?= esc_attr($id) ?>" data-contact data-done="<?= esc_attr($t['done']) ?>" data-invalid="<?= esc_attr($t['invalid']) ?>" data-rate="<?= esc_attr($t['rate']) ?>" data-failed="<?= esc_attr($t['failed']) ?>" data-sending="<?= $lang === 'ar' ? 'جارٍ الإرسال…' : 'Sending…' ?>">
  <input type="hidden" name="lp_contact" value="<?= esc_attr($id) ?>">
  <div class="hidden" aria-hidden="true"><label>Website <input name="lp_website" tabindex="-1" autocomplete="off"></label></div>
  <label class="flex flex-col gap-1"><span class="label"><?= $t['name'] ?></span><input name="lp_name" required maxlength="120" autocomplete="name" value="<?= $val('name') ?>" class="field"></label>
  <label class="flex flex-col gap-1"><span class="label"><?= $t['email'] ?></span><input name="lp_email" type="email" required maxlength="200" autocomplete="email" dir="ltr" value="<?= $val('email') ?>" placeholder="name@domain.com" class="field rtl:text-end"></label>
  <label class="flex flex-col gap-1"><span class="label"><?= $t['phone'] ?></span><input name="lp_phone" type="tel" maxlength="40" autocomplete="tel" dir="ltr" value="<?= $val('phone') ?>" placeholder="+44 7700 900077" class="field rtl:text-end"></label>
  <label class="flex flex-col gap-1"><span class="label"><?= $t['service'] ?></span><select name="lp_service" class="field"><?php foreach (LP_SERVICES as $key => $name): ?><option value="<?= $key ?>"<?= selected($v['service'] ?? '', $key, false) ?>><?= esc_html($name[$lang]) ?></option><?php endforeach ?></select></label>
  <label class="flex flex-col gap-1 sm:col-span-2"><span class="label"><?= $t['notes'] ?></span><textarea name="lp_message" rows="4" maxlength="3000" placeholder="<?= esc_attr($t['hint']) ?>" class="field"><?= esc_textarea($v['message'] ?? '') ?></textarea></label>
  <div class="flex flex-wrap items-center gap-4 pt-2 sm:col-span-2"><button class="btn btn-dark"><?= esc_html($label ?: $t['send']) ?></button><?= $error ? '<p role="alert" class="text-body-sm text-error">' . $t[$error] . '</p>' : '' ?></div>
</form>
<?php
}
