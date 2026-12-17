<?php
// Every page of the website, in both languages, and the "page not found" page.
defined('ABSPATH') || exit;

// In a function of its own: WordPress has global variables with names such as $page.
(function () {
    $lang = lp_lang();
    $page = lp_current();
    if (!$page) {
        status_header(404);
        nocache_headers();
    }
    lp_header($lang, $page);
    if (!$page) {
        lp_not_found($lang);
    } else {
        if (get_post_status($page['id']) !== 'publish') echo '<p class="bg-gold-soft px-4 py-2 text-center text-label-lg text-on-gold-soft" role="status">' . ($lang === 'ar' ? 'معاينة المسودة: هذه الصفحة غير منشورة للزوار.' : 'Draft preview: visitors cannot see this page yet.') . '</p>';
        foreach ($page['blocks'] as $block) if ($block['visible']) lp_block($block, $page, $lang);
    }
    lp_footer($lang);
})();
