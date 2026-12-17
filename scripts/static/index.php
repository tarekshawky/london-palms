<?php
// Sends visitors to the Arabic or the English website, by their browser's first language.
$lang = strtolower(substr($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '', 0, 2)) === 'ar' ? 'ar' : 'en';
header('Vary: Accept-Language');
header('Cache-Control: no-cache');
header("Location: /$lang/", true, 302);
