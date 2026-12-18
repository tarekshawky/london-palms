<?php
// Email from the website goes out in one of two ways that the domain vouches for, so that it is not treated as spam:
// through the company's own mailbox, or from the web server once the domain's SPF record includes the hosting (LP_MAIL_SPF).
defined('ABSPATH') || exit;

const LP_MAIL_PASSWORD = 'lp_mail_password';
const LP_MAIL_SPF = 'include:tb-hosting.com'; // names.co.uk shared hosting sends through these servers

/** The mailbox password: from wp-config.php (LP_SMTP_PASSWORD), or as saved in the dashboard, where it is kept encrypted. */
function lp_mail_password(): string
{
    if (defined('LP_SMTP_PASSWORD') && LP_SMTP_PASSWORD) return LP_SMTP_PASSWORD;
    $raw = base64_decode((string) get_option(LP_MAIL_PASSWORD), true);
    if (!$raw || strlen($raw) < 29) return '';
    return (string) openssl_decrypt(substr($raw, 28), 'aes-256-gcm', lp_mail_key(), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16));
}
function lp_mail_key(): string
{
    return hash('sha256', 'lp-mail' . wp_salt('secure_auth'), true);
}
function lp_save_mail_password(string $password): void
{
    $iv = random_bytes(12);
    $tag = '';
    $text = openssl_encrypt($password, 'aes-256-gcm', lp_mail_key(), OPENSSL_RAW_DATA, $iv, $tag);
    update_option(LP_MAIL_PASSWORD, base64_encode($iv . $tag . $text), false);
}

/** Some mailboxes sign in with the whole address, and names.co.uk's "Auth SMTP" may use the domain. */
function lp_mail_users(): array
{
    $email = lp_settings()['email'];
    return [$email, substr(strrchr($email, '@') ?: '@', 1)];
}

/** Whether the domain's SPF record allows the web server to send. Looked up at most every ten minutes. */
function lp_mail_spf(bool $fresh = false): bool
{
    $known = $fresh ? false : get_transient('lp_mail_spf');
    if ($known === false) {
        $known = 'no';
        foreach (@dns_get_record(lp_mail_users()[1], DNS_TXT) ?: [] as $r) if (stripos($r['txt'] ?? '', 'v=spf1') === 0 && stripos($r['txt'], LP_MAIL_SPF) !== false) $known = 'yes';
        set_transient('lp_mail_spf', $known, 600);
    }
    return $known === 'yes';
}

$GLOBALS['lp_mail_direct'] = false; // true: let the web server send it
add_action('phpmailer_init', function ($mail) {
    if ($GLOBALS['lp_mail_direct'] || !$password = lp_mail_password()) {
        if (lp_mail_spf()) $mail->Sender = lp_settings()['email']; // SPF is checked against this address
        return;
    }
    $mail->isSMTP();
    $mail->Host = defined('LP_SMTP_HOST') ? LP_SMTP_HOST : 'smtp.hosts.co.uk';
    $mail->Port = 465;
    $mail->SMTPSecure = 'ssl';
    $mail->SMTPAuth = true;
    $mail->Username = get_option('lp_mail_user') ?: lp_settings()['email'];
    $mail->Password = $password;
    $mail->Sender = lp_settings()['email'];
    $mail->Timeout = 15;
});
// WordPress's own messages, such as a new password, also come from the company's address.
add_filter('wp_mail_from', fn($from) => str_starts_with($from, 'wordpress@') && is_email(lp_settings()['email']) ? lp_settings()['email'] : $from);
add_filter('wp_mail_from_name', fn($name) => $name === 'WordPress' ? 'London Palms Website' : $name);

/** wp_mail(), and if the mailbox refuses, once more through the web server: better in the spam folder than nowhere. */
function lp_mail(string $to, string $subject, string $text, array $headers): bool
{
    if (wp_mail($to, $subject, $text, $headers)) return true;
    if (lp_mail_password() === '') return false;
    $GLOBALS['lp_mail_direct'] = true;
    $sent = wp_mail($to, $subject, $text, $headers);
    $GLOBALS['lp_mail_direct'] = false;
    return $sent;
}

/** Tries a new password and keeps it only if the mailbox accepts it. Returns what went wrong, or ''. */
function lp_mail_try(string $password): string
{
    $before = [get_option(LP_MAIL_PASSWORD), get_option('lp_mail_user')];
    lp_save_mail_password($password);
    $error = '';
    foreach (lp_mail_users() as $user) {
        update_option('lp_mail_user', $user, false);
        $try = lp_mail_test();
        if ($try === '') return '';
        $error = $error ?: $try;
    }
    foreach ([LP_MAIL_PASSWORD, 'lp_mail_user'] as $i => $name) $before[$i] === false ? delete_option($name) : update_option($name, $before[$i], false);
    return $error;
}

/** Sends a message to the company's own mailbox. Returns what went wrong, or ''. */
function lp_mail_test(): string
{
    $error = '';
    $note = function ($e) use (&$error) { $error = $e->get_error_message(); };
    add_action('wp_mail_failed', $note);
    $to = lp_settings()['email'];
    $sent = wp_mail($to, 'London Palms website: email is working', "This is a test from the website's dashboard.\n\nMessages from the contact form will arrive here in the same way.", ["From: London Palms Website <$to>"]);
    remove_action('wp_mail_failed', $note);
    return $sent ? '' : ($error ?: 'unknown');
}
