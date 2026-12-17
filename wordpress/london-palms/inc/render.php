<?php
// What visitors see: the header, the footer and one function per kind of section.
defined('ABSPATH') || exit;

const LP_GRID = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw';
const LP_TEXT_LINK = 'text-title-md underline decoration-gold decoration-1 underline-offset-8 hover:text-gold-text';

function lp_icon(string $name, string $class = ''): string
{
    return '<span class="icon ' . esc_attr($class) . '" aria-hidden="true">' . esc_html($name) . '</span>';
}

/** What a photo shows, in words. */
function lp_alt(int $id, string $lang): string
{
    return trim((string) get_post_meta($id, $lang === 'ar' ? '_lp_alt_ar' : '_wp_attachment_image_alt', true));
}

/** A photo filling a box of the given shape. */
function lp_photo(int $id, string $class = '', string $alt = '', string $sizes = '(min-width: 1024px) 640px, 100vw', bool $first = false): string
{
    $img = $id ? wp_get_attachment_image($id, 'large', false, [
        'class' => 'absolute inset-0 size-full object-cover', 'alt' => $alt !== '' ? $alt : lp_alt($id, lp_lang()), 'sizes' => $sizes,
        'loading' => $first ? 'eager' : 'lazy', 'fetchpriority' => $first ? 'high' : 'auto', 'decoding' => 'async',
    ]) : '';
    return $img ? '<div class="relative overflow-hidden ' . esc_attr($class) . "\">$img</div>" : '';
}
function lp_has_photo(array $block): bool
{
    return $block['image'] && wp_attachment_is_image($block['image']);
}
/** Whether this section holds the page's first photo, high enough up to load straight away. */
function lp_leads(array $block, array $page): bool
{
    $shown = array_slice(array_values(array_filter($page['blocks'], fn($b) => $b['visible'])), 0, 2);
    foreach ($shown as $b) if ($b['image']) return $b['id'] === $block['id'];
    return false;
}
function lp_eyebrow(string $text, bool $dark = false): string
{
    return $text === '' ? '' : '<p class="text-[12px] leading-5 uppercase tracking-[0.22em] rtl:text-label-lg ' . ($dark ? 'text-gold' : 'text-gold-text') . '">' . esc_html($text) . '</p>';
}
function lp_heading(array $t, bool $dark = false): string
{
    if ($t['title'] === '' && $t['eyebrow'] === '') return '';
    return '<div class="flex max-w-3xl flex-col gap-3">' . lp_eyebrow($t['eyebrow'], $dark)
        . ($t['title'] === '' ? '' : '<h2 class="title title-section ' . ($dark ? 'title-on-dark' : '') . '">' . esc_html($t['title']) . '</h2>') . '</div>';
}
function lp_paragraphs(string $text, string $class): string
{
    $parts = array_filter(preg_split('/\n\s*\n/', $text), fn($p) => trim($p) !== '');
    return implode('', array_map(fn($p) => '<p class="text-body-md text-pretty ' . esc_attr($class) . '">' . esc_html($p) . '</p>', $parts));
}
function lp_button(string $href, string $label, string $class): string
{
    return $label === '' ? '' : '<a href="' . esc_url($href) . '" class="' . esc_attr($class) . '">' . esc_html($label) . '</a>';
}
function lp_new_tab(string $href): string
{
    return str_starts_with($href, 'https') ? ' target="_blank" rel="noopener noreferrer"' : '';
}

/* ---------- header and footer ---------- */

function lp_header(string $lang, ?array $page): void
{
    $ar = $lang === 'ar';
    $other = $ar ? 'en' : 'ar';
    $slug = $page['slug'] ?? 'home';
    $h = lp_clean_headings(get_option('lp_headings'));
    $vars = '';
    foreach (['main', 'section'] as $level) foreach (['phone', 'tablet', 'desktop'] as $screen) $vars .= "--$level-$screen:" . $h["{$level}_$screen"] / 100 . ';';
    $vars .= "--title-on-light:{$h['onLight']};--title-on-dark:{$h['onDark']}";
    $book = $ar ? 'احجز مكالمة مجانية' : 'Book a Free Call';
    $links = fn(string $extra) => implode('', array_map(function ($p) use ($lang, $slug, $extra) {
        $on = $p['slug'] === $slug;
        return '<a href="' . esc_url(lp_url($lang, $p['slug'])) . '"' . ($on ? ' aria-current="page"' : '') . ' class="' . $extra . 'text-body-md underline-offset-8 transition-colors hover:text-white hover:underline hover:decoration-gold '
            . ($on ? 'text-gold underline decoration-gold' : 'text-mist') . '">' . esc_html(lp_title($p, $lang)) . '</a>';
    }, array_filter(lp_pages(), fn($p) => $p['nav'] && $p['slug'] !== 'home')));
    ?>
<!doctype html>
<html lang="<?= $lang ?>" dir="<?= $ar ? 'rtl' : 'ltr' ?>" style="<?= esc_attr($vars) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class('site flex min-h-dvh flex-col'); ?>>
<?php wp_body_open(); ?>
<header class="lp-header sticky top-0 z-30 bg-navy">
  <div class="shell flex items-center justify-between gap-2 py-3 sm:gap-4 md:py-4">
    <a href="<?= esc_url(lp_url($lang)) ?>" class="flex min-w-0 items-center gap-2 sm:gap-3">
      <?= wp_get_attachment_image(lp_settings()['logo'], 'medium', false, ['alt' => '', 'loading' => 'eager', 'sizes' => '112px', 'class' => 'h-8 w-auto max-[359px]:h-6 max-w-28 object-contain sm:h-12']) ?>
      <span class="flex flex-col">
        <span class="font-display text-[19px] leading-6 font-semibold max-[359px]:text-[17px] whitespace-nowrap text-white sm:text-[24px] sm:leading-7"><?= $ar ? 'لندن بالمز' : 'London Palms' ?></span>
        <span class="text-[10px] leading-4 font-bold uppercase tracking-widest text-gold sm:text-label-sm"><?= $ar ? 'للخدمات' : 'Services Ltd' ?></span>
      </span>
    </a>
    <nav class="hidden items-center gap-7 xl:flex" aria-label="<?= $ar ? 'القائمة الرئيسية' : 'Primary navigation' ?>"><?= $links('') ?></nav>
    <div class="flex shrink-0 items-center gap-1 sm:gap-4">
      <a href="<?= esc_url(lp_url($other, $slug)) ?>" hreflang="<?= $other ?>" lang="<?= $other ?>" class="btn min-h-11 min-w-11 border-gold px-3 py-2 text-white hover:bg-ink sm:px-4" aria-label="<?= $ar ? 'Switch to English' : 'التبديل إلى العربية' ?>"><?= $ar ? 'English' : 'العربية' ?></a>
      <?= lp_button(lp_link($lang, 'contact'), $book, 'btn btn-gold max-md:hidden') ?>
      <button type="button" class="flex size-11 items-center justify-center text-[24px] text-white xl:hidden" aria-expanded="false" aria-controls="mobile-nav" aria-label="<?= $ar ? 'القائمة' : 'Menu' ?>"><?= lp_icon('menu') ?></button>
    </div>
  </div>
  <nav id="mobile-nav" hidden class="rise max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-white/10 xl:hidden" aria-label="<?= $ar ? 'قائمة الجوال' : 'Mobile navigation' ?>">
    <div class="shell flex flex-col py-3"><?= $links('py-3 ') . lp_button(lp_link($lang, 'contact'), $book, 'btn btn-gold my-3 md:hidden') ?></div>
  </nav>
</header>
<main id="top" class="flex-1 outline-none">
<?php
}

function lp_footer(string $lang): void
{
    $ar = $lang === 'ar';
    $s = lp_settings();
    $link = 'inline-block py-1.5 text-body-md text-mist transition-colors hover:text-gold';
    $listed = array_filter(lp_pages(), fn($p) => $p['footer'] && $p['slug'] !== 'home');
    $items = fn(bool $nav) => implode('', array_map(fn($p) => '<li>' . lp_button(lp_url($lang, $p['slug']), lp_title($p, $lang), $link) . '</li>', array_filter($listed, fn($p) => $p['nav'] === $nav)));
    $title = fn(string $text) => '<h2 class="text-label-lg uppercase tracking-wider text-gold">' . esc_html($text) . '</h2>';
    $mono = fn(string $v) => '<bdi dir="ltr" class="font-mono text-[15px] tabular-nums wrap-anywhere">' . esc_html($v) . '</bdi>';
    $contact = array_filter([
        $s['phone'] ? ['call', lp_tel($s['phone']), $mono($s['phone'])] : null,
        $s['whatsapp'] ? ['chat', lp_whatsapp($s['whatsapp']), $ar ? 'استشارة عبر واتساب' : 'WhatsApp Consultation'] : null,
        $s['email'] ? ['mail', 'mailto:' . $s['email'], $mono($s['email'])] : null,
    ]);
    ?>
</main>
<footer class="border-t border-gold/30 bg-navy text-white">
  <div class="shell grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-[1fr_1fr_1.5fr] md:gap-x-8 md:gap-y-12 md:py-16 xl:grid-cols-[2.2fr_1fr_1fr_1.4fr] lg:gap-x-12 lg:py-20">
    <div class="flex flex-col items-start gap-6 col-span-full xl:col-span-1 xl:max-w-md">
      <a href="<?= esc_url(lp_url($lang)) ?>" class="flex items-center gap-4">
        <?= wp_get_attachment_image($s['logo'], 'medium', false, ['alt' => '', 'loading' => 'lazy', 'sizes' => '112px', 'class' => 'h-14 w-auto max-w-28 object-contain']) ?>
        <span class="flex flex-col">
          <span class="font-display text-[26px] leading-8 font-semibold"><?= $ar ? 'لندن بالمز' : 'London Palms' ?></span>
          <span class="text-label-lg uppercase tracking-wider text-gold"><?= $ar ? 'للخدمات' : 'Services Ltd' ?></span>
        </span>
      </a>
      <p class="max-w-md text-body-md text-pretty text-mist"><?= $ar
        ? 'تمثيل محلي موثوق لملاك العقارات في الخارج: رعاية العقار والصيانة والإشراف على التجديد في لندن.'
        : 'Trusted local representation for overseas property owners in London — dedicated property care, maintenance, and refurbishment oversight.' ?></p>
      <?php if ($s['address']): ?>
        <p class="flex items-start gap-3 text-body-md text-mist"><?= lp_icon('location_on', 'mt-0.5 text-[20px] text-gold') ?><bdi dir="ltr"><?= esc_html($s['address']) ?></bdi></p>
      <?php endif ?>
    </div>
    <div class="flex flex-col gap-4"><?= $title($ar ? 'استكشف' : 'Explore') ?><ul class="flex flex-col gap-1"><?= $items(true) ?></ul></div>
    <div class="flex flex-col gap-4"><?= $title($ar ? 'روابط مفيدة' : 'Resources') ?>
      <ul class="flex flex-col gap-1">
        <?= $items(false) ?>
        <li><a href="<?= esc_url(lp_brochure($lang)) ?>" download class="<?= $link ?>"><?= $ar ? 'حمّل الكتيّب (PDF)' : 'Download brochure (PDF)' ?></a></li>
        <?php foreach (['instagram' => 'Instagram', 'linkedin' => 'LinkedIn', 'x' => 'X', 'youtube' => 'YouTube'] as $k => $name) if ($s[$k]) echo '<li><a href="' . esc_url($s[$k]) . '" target="_blank" rel="noopener noreferrer" class="' . $link . '">' . $name . '</a></li>' ?>
        <li><a href="<?= esc_url(lp_url($ar ? 'en' : 'ar')) ?>" hreflang="<?= $ar ? 'en' : 'ar' ?>" lang="<?= $ar ? 'en' : 'ar' ?>" class="<?= $link ?>"><?= $ar ? 'English Version' : 'النسخة العربية' ?></a></li>
      </ul>
    </div>
    <div class="col-span-full md:col-span-1">
      <div class="flex flex-col gap-4"><?= $title($ar ? 'تواصل مباشر' : 'Direct Contact') ?>
        <ul class="flex flex-col gap-1">
          <?php foreach ($contact as [$icon, $href, $label]) echo '<li><a href="' . esc_url($href) . '" class="' . $link . ' !inline-flex items-center gap-3"' . lp_new_tab($href) . '>' . lp_icon($icon, 'text-[20px] text-gold') . $label . '</a></li>' ?>
        </ul>
        <a href="<?= esc_url(lp_link($lang, 'contact')) ?>" class="btn btn-gold mt-2 self-start px-7 py-3.5 text-[16px] max-sm:self-stretch"><?= $ar ? 'احجز مكالمة مجانية' : 'Book a Free Call' ?><?= lp_icon('arrow_forward', 'text-[20px] rtl:-scale-x-100') ?></a>
      </div>
    </div>
  </div>
  <div class="border-t border-mist/20"><div class="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6">
    <p class="text-body-sm text-mist">© <?= wp_date('Y') ?> <?= lp_site_name($lang) ?><?php if ($s['companyNo']): ?> · <?= $ar ? 'رقم الشركة' : 'Company No.' ?> <bdi dir="ltr"><?= esc_html($s['companyNo']) ?></bdi> · <?= $ar ? 'مسجلة في إنجلترا وويلز' : 'Registered in England &amp; Wales' ?><?php endif ?></p>
    <p class="text-body-sm text-mist"><?= $ar ? 'تصميم' : 'Design by' ?> <a href="https://tarekshawky.netlify.app/" target="_blank" rel="noopener" class="inline-block py-1 text-white underline decoration-gold decoration-1 underline-offset-4 transition-colors hover:text-gold"><?= $ar ? 'طارق شوقي' : 'Tarek Shawky' ?></a></p>
  </div></div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
<?php
}

function lp_not_found(string $lang): void
{
    echo '<section class="shell flex flex-col items-start gap-6 py-24"><h1 class="title title-section">' . ($lang === 'ar' ? 'الصفحة غير موجودة' : 'Page not found') . '</h1><div class="flex gap-4">'
        . lp_button(lp_url('en'), 'English home', 'btn btn-dark') . lp_button(lp_url('ar'), 'الصفحة الرئيسية', 'btn btn-dark') . '</div></section>';
}

/* ---------- sections ---------- */

function lp_block(array $block, array $page, string $lang): void
{
    $make = 'lp_block_' . strtolower($block['type']);
    $make($block, $block[$lang], $page, $lang);
}

/** Items that have a title in this language. */
function lp_items(array $block, string $lang): array
{
    return array_values(array_map(fn($it) => $it[$lang] + ['icon' => $it['icon'], 'image' => $it['image']],
        array_filter($block['items'], fn($it) => $it[$lang]['title'] !== '' || $it[$lang]['text'] !== '')));
}

function lp_block_hero(array $b, array $note, array $page, string $lang): void
{
    $t = $page[$lang];
    $home = $page['slug'] === 'home';
    $photo = lp_has_photo($b);
    $offer = lp_link($lang, 'offer');
    $contact = lp_link($lang, 'contact');
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="grid bg-navy text-white <?= $photo ? 'lg:min-h-[680px] lg:grid-cols-[11fr_13fr]' : '' ?>">
  <div class="@container flex flex-col items-start justify-center gap-6 px-4 py-12 md:px-8 md:py-16 lg:ps-[max(2rem,calc((100vw-1280px)/2+2rem))] lg:pe-14">
    <?= lp_eyebrow($t['badge'], true) ?>
    <h1 class="title title-main title-on-dark max-w-4xl"><?= esc_html($t['headline']) ?></h1>
    <p class="max-w-prose text-body-lg text-pretty text-mist"><?= esc_html($t['body']) ?></p>
    <?php if ($t['cta1'] !== '' || $t['cta2'] !== ''): ?>
      <div class="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2">
        <?= lp_button($home ? $offer : $contact, $t['cta1'], 'btn btn-gold px-8 py-4 text-[16px]') ?>
        <?= lp_button($home ? $contact : $offer, $t['cta2'], 'py-2 text-body-md text-white underline decoration-gold decoration-1 underline-offset-8 transition-colors hover:text-gold') ?>
      </div>
    <?php endif ?>
    <?php if ($note['body'] !== ''): ?><p class="mt-4 w-full border-t border-mist/20 pt-6 text-body-sm text-mist/80"><?= esc_html($note['body']) ?></p><?php endif ?>
  </div>
  <?= $photo ? lp_photo($b['image'], 'min-h-80 md:min-h-[480px]', '', '(min-width: 1024px) 55vw, 100vw', true) : '' ?>
</section>
<?php
}

function lp_block_gallery(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="py-16 md:py-24"><div class="shell flex flex-col gap-8 md:gap-10">
  <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
    <?= lp_heading($t) ?>
    <?php if ($page['slug'] === 'home'): ?><a href="<?= esc_url(lp_brochure($lang)) ?>" download class="py-1 <?= LP_TEXT_LINK ?>"><?= $lang === 'ar' ? 'حمّل الكتيّب (PDF)' : 'Download brochure (PDF)' ?></a><?php endif ?>
  </div>
  <ul class="grid gap-x-4 gap-y-8 md:grid-cols-3">
    <?php foreach (lp_items($b, $lang) as $it): ?>
      <li class="flex flex-col gap-3"><?= lp_photo($it['image'], 'aspect-4/3', '', LP_GRID) ?><span class="text-body-md text-muted"><?= esc_html($it['title']) ?></span></li>
    <?php endforeach ?>
  </ul>
</div></section>
<?php
}

function lp_block_portfolio(array $b, array $t, array $page, string $lang): void
{
    // Opening a page, it carries the page heading.
    $shown = array_values(array_filter($page['blocks'], fn($x) => $x['visible']));
    $first = ($shown[0]['id'] ?? '') === $b['id'];
    [$h, $name] = $first ? ['h1', 'h2'] : ['h2', 'h3'];
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="py-14 md:py-20"><div class="shell flex flex-col gap-8 md:gap-11">
  <div class="flex max-w-2xl flex-col gap-3">
    <?= lp_eyebrow($t['eyebrow']) ?>
    <?= $t['title'] === '' ? '' : "<$h class=\"title title-main title-page\">" . esc_html($t['title']) . "</$h>" ?>
    <?= lp_paragraphs($t['body'], 'text-muted') ?>
  </div>
  <ul class="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:gap-y-12 lg:grid-cols-3">
    <?php foreach (lp_items($b, $lang) as $i => $it): ?>
      <li class="flex flex-col gap-4">
        <?= lp_photo($it['image'], 'aspect-3/2', implode(', ', array_filter([$it['title'], $it['text']])), LP_GRID, $first && $i === 0) ?>
        <div class="flex flex-col gap-1"><?= lp_eyebrow($it['text']) ?><?= "<$name class=\"text-[18px] leading-7 font-bold text-ink\">" . esc_html($it['title']) . "</$name>" ?></div>
      </li>
    <?php endforeach ?>
  </ul>
</div></section>
<?php
}

function lp_block_portfolioteaser(array $b, array $t, array $page, string $lang): void
{
    $from = lp_portfolio($lang);
    $homes = $from ? array_slice(lp_items($from['block'], $lang), 0, 3) : [];
    if (!$homes) return;
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="py-16 md:py-24"><div class="shell flex flex-col gap-8 md:gap-10">
  <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><?= lp_heading($t) . lp_button($from['href'], $t['cta'], 'py-1 ' . LP_TEXT_LINK) ?></div>
  <ul class="grid gap-x-4 gap-y-8 md:grid-cols-3">
    <?php foreach ($homes as $it): ?>
      <li><a href="<?= esc_url($from['href']) ?>" class="group flex flex-col gap-3"><?= lp_photo($it['image'], 'aspect-4/3', '', LP_GRID) ?><span class="text-body-md text-muted underline-offset-4 group-hover:underline"><?= esc_html(implode(' · ', array_filter([$it['title'], $it['text']]))) ?></span></a></li>
    <?php endforeach ?>
  </ul>
</div></section>
<?php
}

function lp_block_cards(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="py-16 md:py-20"><div class="shell flex flex-col gap-8 md:gap-10">
  <?= lp_heading($t) . lp_paragraphs($t['body'], 'max-w-prose text-muted') ?>
  <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
    <?php foreach (lp_items($b, $lang) as $it): ?>
      <article class="card flex flex-col gap-4 p-6 md:p-8">
        <?= $it['icon'] ? '<span class="flex size-12 items-center justify-center rounded-base bg-navy text-[24px] text-gold">' . lp_icon($it['icon']) . '</span>' : '' ?>
        <h2 class="text-title-lg"><?= esc_html($it['title']) ?></h2>
        <p class="text-body-md text-pretty text-muted"><?= esc_html($it['text']) ?></p>
      </article>
    <?php endforeach ?>
  </div>
</div></section>
<?php
}

function lp_block_imagetext(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="bg-surface-low py-16 md:py-20"><div class="shell grid items-center gap-10 lg:gap-16 <?= lp_has_photo($b) ? 'lg:grid-cols-2' : '' ?>">
  <?= lp_photo($b['image'], 'aspect-4/3 lg:aspect-auto lg:h-[440px]', '', first: lp_leads($b, $page)) ?>
  <div class="flex flex-col items-start gap-5"><?= lp_heading($t) . lp_paragraphs($t['body'], 'max-w-prose text-muted') . lp_button(lp_link($lang, 'contact'), $t['cta'], 'btn btn-dark mt-2 px-8 py-4') ?></div>
</div></section>
<?php
}

function lp_block_textimage(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="bg-navy py-16 text-white md:py-20"><div class="shell grid items-center gap-10 lg:gap-16 <?= lp_has_photo($b) ? 'lg:grid-cols-2' : '' ?>">
  <div class="flex flex-col items-start gap-5"><?= lp_heading($t, true) . lp_paragraphs($t['body'], 'max-w-prose text-mist') . lp_button(lp_link($lang, 'contact'), $t['cta'], 'btn btn-gold mt-2 px-8 py-4') ?></div>
  <?= lp_photo($b['image'], 'aspect-4/3 lg:aspect-auto lg:h-[440px]', '', first: lp_leads($b, $page)) ?>
</div></section>
<?php
}

function lp_block_services(array $b, array $t, array $page, string $lang): void
{
    $contact = lp_link($lang, 'contact');
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="py-16 md:py-24"><div class="shell grid gap-8 lg:grid-cols-12 lg:gap-14">
  <div class="flex flex-col items-start gap-5 lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
    <?= lp_heading($t) . lp_paragraphs($t['body'], 'max-w-prose text-muted') . lp_button($contact, $t['cta'], 'btn btn-dark px-8 py-4 max-lg:hidden') ?>
  </div>
  <div class="flex flex-col gap-3 lg:col-span-8">
    <?php foreach (lp_items($b, $lang) as $it): $icon = $it['icon']; $points = array_filter(array_map('trim', explode("\n", $it['points']))); ?>
      <article class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 border border-line bg-white p-5 md:gap-x-6 md:p-7">
        <?= $icon ? '<span class="night flex size-12 items-center justify-center rounded-base text-[26px] text-gold md:row-span-2 md:size-14 md:text-[30px]">' . lp_icon($icon) . '</span>' : '' ?>
        <h3 class="self-center text-title-lg <?= $icon ? 'md:self-start' : 'col-span-2' ?>"><?= esc_html($it['title']) ?></h3>
        <div class="col-span-2 grid gap-x-8 gap-y-3 md:grid-cols-2 <?= $icon ? 'md:col-span-1' : '' ?>">
          <p class="text-body-md text-pretty text-muted"><?= esc_html($it['text']) ?></p>
          <?php if ($points): ?><ul class="flex flex-col gap-2"><?php foreach ($points as $p): ?>
            <li class="flex items-start gap-2 text-body-md"><?= lp_icon('check', 'mt-0.5 text-[20px] text-gold-text') . esc_html($p) ?></li>
          <?php endforeach ?></ul><?php endif ?>
        </div>
      </article>
    <?php endforeach ?>
    <?= lp_button($contact, $t['cta'], 'btn btn-dark mt-3 px-8 py-4 lg:hidden') ?>
  </div>
</div></section>
<?php
}

function lp_block_steps(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="night py-16 text-white md:py-24"><div class="shell flex flex-col gap-10 md:gap-14">
  <?= lp_heading($t, true) ?>
  <ol class="grid gap-x-9 gap-y-10 md:grid-cols-3">
    <?php foreach (lp_items($b, $lang) as $i => $it): ?>
      <li class="step flex gap-5 md:flex-col">
        <span class="flex size-14 shrink-0 items-center justify-center rounded-full border border-gold font-display text-[30px] leading-none text-gold tabular-nums" aria-hidden="true"><?= $i + 1 ?></span>
        <div class="flex flex-col gap-2 pt-3.5 md:pt-0"><h3 class="text-title-lg"><?= esc_html($it['title']) ?></h3><p class="text-body-md text-pretty text-mist"><?= esc_html($it['text']) ?></p></div>
      </li>
    <?php endforeach ?>
  </ol>
</div></section>
<?php
}

function lp_block_features(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="py-16 md:py-24"><div class="shell grid items-center gap-10 lg:gap-16 <?= lp_has_photo($b) ? 'lg:grid-cols-2' : '' ?>">
  <?= lp_photo($b['image'], 'aspect-4/3 lg:aspect-auto lg:h-[520px]', '', first: lp_leads($b, $page)) ?>
  <div class="flex flex-col gap-5">
    <?= lp_heading($t) . lp_paragraphs($t['body'], 'max-w-prose text-muted') ?>
    <ul class="mt-2 grid gap-x-9 sm:grid-cols-2"><?php foreach (lp_items($b, $lang) as $it): ?><li class="border-t border-gold py-4 text-title-md"><?= esc_html($it['title']) ?></li><?php endforeach ?></ul>
  </div>
</div></section>
<?php
}

function lp_block_testimonials(array $b, array $t, array $page, string $lang): void
{
    $items = lp_items($b, $lang);
    if (!$items) return; // nothing to show until real quotes are added
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="border-b border-line bg-surface-low py-12 md:py-16"><div class="shell flex flex-col gap-8">
  <?= lp_heading($t) ?>
  <div class="grid gap-6 md:grid-cols-2">
    <?php foreach ($items as $it): ?>
      <figure class="card flex flex-col gap-4 p-6"><?= lp_icon('format_quote', 'text-[28px] text-gold') ?><blockquote class="text-body-lg text-pretty"><?= esc_html($it['text']) ?></blockquote><figcaption class="text-title-md text-muted"><?= esc_html($it['title']) ?></figcaption></figure>
    <?php endforeach ?>
  </div>
</div></section>
<?php
}

function lp_block_faq(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="border-b border-line py-12 md:py-16"><div class="shell flex flex-col gap-6">
  <?= lp_heading($t) ?>
  <div class="max-w-3xl divide-y divide-line border-y border-line">
    <?php foreach (lp_items($b, $lang) as $it): ?>
      <details class="group">
        <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-title-md"><?= esc_html($it['title']) . lp_icon('expand_more', 'text-[20px] transition-transform group-open:rotate-180') ?></summary>
        <p class="max-w-prose pb-4 text-body-md text-muted"><?= esc_html($it['text']) ?></p>
      </details>
    <?php endforeach ?>
  </div>
</div></section>
<?php
}

function lp_block_cta(array $b, array $t, array $page, string $lang): void
{
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="bg-navy py-20 text-white md:py-24"><div class="shell flex flex-col items-center gap-6 text-center">
  <?= lp_heading($t, true) . lp_paragraphs($t['body'], 'max-w-2xl text-mist') . lp_button(lp_link($lang, 'contact'), $t['cta'], 'btn btn-gold mt-2 px-8 py-4 text-[16px]') ?>
</div></section>
<?php
}

function lp_block_contact(array $b, array $t, array $page, string $lang): void
{
    $ar = $lang === 'ar';
    $s = lp_settings();
    // Without its own heading the section follows a navy banner, so it switches to a light ground.
    $dark = $t['title'] !== '';
    $rule = $dark ? 'border-mist/20' : 'border-line';
    $h = $dark ? 'h3' : 'h2';
    $rows = array_filter([
        [$ar ? 'اتصل بنا' : 'Call', $s['phone'], lp_tel($s['phone'])],
        [$ar ? 'واتساب' : 'WhatsApp', $s['whatsapp'], lp_whatsapp($s['whatsapp'])],
        [$ar ? 'البريد الإلكتروني' : 'Email', $s['email'], 'mailto:' . $s['email']],
        [$ar ? 'العنوان' : 'Address', $s['address'], 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode($s['address'])],
    ], fn($r) => $r[1] !== '');
    ?>
<section id="<?= esc_attr($b['id']) ?>" class="py-16 md:py-24 <?= $dark ? 'bg-navy text-white' : 'bg-surface-low' ?>"><div class="shell grid items-start gap-10 lg:grid-cols-12 lg:gap-16">
  <div class="flex flex-col gap-5 lg:col-span-5">
    <?= lp_heading($t, $dark) . lp_paragraphs($t['body'], $dark ? 'text-mist' : 'text-muted') ?>
    <div class="flex flex-col border-b <?= $rule . ($dark ? ' mt-2' : '') ?>">
      <?php foreach ($rows as [$label, $value, $href]): ?>
        <a href="<?= esc_url($href) ?>" class="group flex flex-col items-start gap-1 border-t py-4 <?= $rule ?>"<?= lp_new_tab($href) ?>><span class="text-label-sm <?= $dark ? 'text-gold' : 'text-gold-text' ?>"><?= $label ?></span><bdi dir="ltr" class="text-body-lg tabular-nums transition-colors wrap-anywhere group-hover:underline"><?= esc_html($value) ?></bdi></a>
      <?php endforeach ?>
    </div>
  </div>
  <div class="bg-white p-6 text-on-surface md:p-10 lg:col-span-7">
    <<?= $h ?> class="title title-section title-form mb-2"><?= $ar ? 'اطلب استشارة' : 'Request a Consultation' ?></<?= $h ?>>
    <p class="mb-6 text-body-sm text-muted"><?= $ar ? 'شاركنا الرمز البريدي لعقاركم ومتطلباتكم، وسيرد فريقنا في أقرب وقت.' : 'Share your property postcode and requirements. Our team will respond promptly.' ?></p>
    <?php lp_contact_form($lang, $t['cta'], $b['id']) ?>
  </div>
</div></section>
<?php
}
