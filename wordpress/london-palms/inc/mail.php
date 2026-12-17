<?php
// Email from the website goes out through the company's own mailbox. Mail sent by the web server itself is not covered
// by the domain's SPF record, so it would often be treated as spam.
defined('ABSPATH') || exit;

const LP_MAIL_PASSWORD = 'lp_mail_password';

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

add_action('phpmailer_init', function ($mail) {
    if (!$password = lp_mail_password()) return;
    $mail->isSMTP();
    $mail->Host = defined('LP_SMTP_HOST') ? LP_SMTP_HOST : 'smtp.hosts.co.uk';
    $mail->Port = 465;
    $mail->SMTPSecure = 'ssl';
    $mail->SMTPAuth = true;
    $mail->Username = lp_settings()['email'];
    $mail->Password = $password;
    $mail->Sender = $mail->Username;
    $mail->Timeout = 15;
});
// WordPress's own messages, such as a new password, also come from the company's address.
add_filter('wp_mail_from', fn($from) => str_starts_with($from, 'wordpress@') && is_email(lp_settings()['email']) ? lp_settings()['email'] : $from);
add_filter('wp_mail_from_name', fn($name) => $name === 'WordPress' ? 'London Palms Website' : $name);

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
