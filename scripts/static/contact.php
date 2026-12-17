<?php
// Emails the website's contact form.
const TO = 'info@londonpalms.co.uk';
// Must be a mailbox on this domain: hosts refuse mail sent in a visitor's name.
const FROM = 'info@londonpalms.co.uk';
const SERVICES = [
    'inspections' => 'Scheduled Inspections & Asset Protection',
    'maintenance' => 'Property Maintenance & Contractors',
    'refurbishment' => 'Refurbishment & Project Management',
    'cleaning' => 'Cleaning Services',
    'security' => 'Security Arrangements',
    'gardening' => 'Gardening & Outdoor Care',
];

$ar = ($_POST['lang'] ?? '') === 'ar';

function finish(int $status, ?string $error)
{
    global $ar;
    http_response_code($status);
    header('Cache-Control: no-store');
    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json');
        exit(json_encode($error ? ['ok' => false, 'error' => $error] : ['ok' => true]));
    }
    // Without JavaScript: a plain page with the answer and a way back.
    $text = $ar
        ? ['' => 'شكراً لكم. سيرد عليكم فريقنا في لندن قريباً.', 'invalid' => 'يرجى التأكد من الاسم والبريد الإلكتروني ثم إعادة الإرسال.', 'rate' => 'لقد أرسلتم عدة طلبات. يرجى المحاولة بعد بضع دقائق.', 'failed' => 'تعذّر إرسال الرسالة. يرجى الاتصال بنا.']
        : ['' => 'Thank you. Our London team will reply shortly.', 'invalid' => 'Please check your name and email address, then send again.', 'rate' => 'You have sent several requests. Please try again in a few minutes.', 'failed' => 'Your message could not be sent. Please call or email us instead.'];
    $line = $text[$error ?? ''];
    $lang = $ar ? 'ar' : 'en';
    $dir = $ar ? 'rtl' : 'ltr';
    $back = $ar ? 'العودة إلى الموقع' : 'Back to the website';
    header('Content-Type: text/html; charset=utf-8');
    exit("<!doctype html><html lang=\"$lang\" dir=\"$dir\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>London Palms</title><link rel=\"stylesheet\" href=\"/assets/site.css\"><body class=\"site\"><main class=\"shell flex flex-col items-start gap-6 py-24\"><p class=\"text-body-lg\">$line</p><a class=\"btn btn-dark\" href=\"/$lang/\">$back</a></main></body></html>");
}

/** One line of text: line breaks in a name or address could add headers to the email. */
function field(string $key, int $max): string
{
    $v = $_POST[$key] ?? '';
    $v = is_string($v) ? (preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '') : '';
    return trim(preg_match("/^.{0,$max}/us", $v, $m) ? $m[0] : '');
}

/** At most 5 messages per visitor in 10 minutes. */
function allowed(): bool
{
    $file = sys_get_temp_dir() . '/lp-contact-' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . __DIR__);
    $recent = array_filter(explode(',', (string) @file_get_contents($file)), fn($t) => (int) $t > time() - 600);
    if (count($recent) >= 5) return false;
    $recent[] = time();
    @file_put_contents($file, implode(',', $recent), LOCK_EX);
    return true;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Location: /en/contact/', true, 302);
    exit;
}
if (field('website', 100) !== '') finish(200, null); // honeypot: let bots think it worked

$name = field('name', 120);
$email = field('email', 200);
$phone = field('phone', 40);
$service = SERVICES[field('service', 40)] ?? null;
$message = $_POST['message'] ?? '';
$message = is_string($message) && preg_match('/^.{0,3000}/us', str_replace("\r\n", "\n", $message), $m) ? trim($m[0]) : '';

if ($name === '' || !$service || !filter_var($email, FILTER_VALIDATE_EMAIL)) finish(400, 'invalid');
if (!allowed()) finish(429, 'rate');

$body = implode("\n", [
    "Name: $name",
    "Email: $email",
    'Phone: ' . ($phone ?: '-'),
    "Service: $service",
    'Website language: ' . ($ar ? 'Arabic' : 'English'),
    '',
    $message ?: '(no message)',
    '',
    '--',
    'Reply to this email to answer the client directly.',
]);
$sent = mail(
    TO,
    'New website inquiry: ' . $service,
    chunk_split(base64_encode($body)),
    implode("\r\n", [
        'From: London Palms Website <' . FROM . '>',
        "Reply-To: $email",
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        'Content-Transfer-Encoding: base64',
    ]),
    '-f' . FROM
);
if (!$sent) error_log('London Palms contact form: mail() failed');
finish($sent ? 200 : 500, $sent ? null : 'failed');
