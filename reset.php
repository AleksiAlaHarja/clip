<?php
/**
 * reset.php - Järjestelmän tiedostojen tyhjennys (POST)
 */

$correct_username = getenv('ADMIN_USERNAME');
$correct_password = getenv('ADMIN_PASSWORD');

$user_name = $_POST['user'] ?? '';
$user_pwd  = $_POST['pwd'] ?? '';

if (empty($user_name) || empty($user_pwd) || 
    $user_name !== $correct_username || $user_pwd !== $correct_password) {
    http_response_code(403);
    die("Virhe: Pääsy evätty. Tarkista tunnus ja salasana.");
}

$target_dir = "uploads/";
$files = glob($target_dir . "*");
$count = 0;
$total_size = 0;
$errors = 0;

if ($files) {
    foreach($files as $file) {
        if(is_file($file)) {
            $current_file_size = filesize($file);
            if(unlink($file)) {
                $count++;
                $total_size += $current_file_size;
            } else {
                $errors++;
            }
        }
    }
}

function formatSizeUnits($bytes) {
    if ($bytes >= 1073741824) { $bytes = number_format($bytes / 1073741824, 2, ',', ' ') . ' GB'; }
    elseif ($bytes >= 1048576) { $bytes = number_format($bytes / 1048576, 2, ',', ' ') . ' MB'; }
    elseif ($bytes >= 1024) { $bytes = number_format($bytes / 1024, 2, ',', ' ') . ' KB'; }
    else { $bytes = $bytes . ' bytes'; }
    return $bytes;
}
?>
<!DOCTYPE html>
<html lang="fi">
<head>
    <meta charset="UTF-8">
    <title>Siivous Raportti</title>
    <style>
        body { font-family: sans-serif; padding: 40px; background: #f4f4f9; color: #333; }
        .card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 400px; }
        h2 { color: #dc3545; margin-top: 0; }
        ul { padding-left: 20px; }
        .back-link { display: inline-block; margin-top: 20px; color: #007bff; text-decoration: none; }
    </style>
</head>
<body>
    <div class="card">
        <h2>Siivous suoritettu</h2>
        <p>Ylläpitäjä: <strong><?php echo htmlspecialchars($user_name); ?></strong></p>
        <ul>
            <li>Poistettu: <strong><?php echo $count; ?> kpl</strong></li>
            <li>Vapautettu: <strong><?php echo formatSizeUnits($total_size); ?></strong></li>
            <?php if ($errors > 0): ?>
                <li style="color:red;">Virheitä: <?php echo $errors; ?> kpl</li>
            <?php endif; ?>
        </ul>
        <p><small>Muista tyhjentää Firestore manuaalisesti.</small></p>
        <a href="index.html" class="back-link">&larr; Takaisin aloitukseen</a>
    </div>
</body>
</html>