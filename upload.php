<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

$target_dir = "uploads/";

// TARKISTUS: Luodaan kansio jos sitä ei ole
if (!file_exists($target_dir)) {
    // Luodaan kansio (0755 = oikeudet, true = sallii alikansioiden luonnin)
    if (!mkdir($target_dir, 0755, true)) {
        die("Error: Failed to create uploads directory.");
    }
    // Varmistetaan oikeudet vielä luonnin jälkeen (mkdir ei aina tottele umaskia)
    chmod($target_dir, 0755);
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

if (!is_writable($target_dir)) die("Error: Directory not writable");

// SIIVOUS: Poistetaan yli 30 vrk vanhat tiedostot
$files = glob($target_dir . "*");
foreach($files as $file) {
    if(is_file($file) && (time() - filemtime($file) > 30 * 24 * 60 * 60)) {
        unlink($file);
    }
}

if (isset($_FILES["file"]) && isset($_POST["board_id"])) {
    $board_id = preg_replace("/[^a-zA-Z0-9]/", "", $_POST["board_id"]);
    $existing = glob($target_dir . $board_id . "_*.*");
    $count = count($existing) + 1;
    $sequence = str_pad($count, 6, "0", STR_PAD_LEFT);
    
    $original_name = pathinfo($_FILES["file"]["name"], PATHINFO_FILENAME);
    $original_name = preg_replace("/[^a-zA-Z0-9\-_]/", "_", $original_name);
    $ext = pathinfo($_FILES["file"]["name"], PATHINFO_EXTENSION) ?: 'png';
    
    $filename = $board_id . "_" . $sequence . "_" . $original_name . "." . $ext;
    $target_file = $target_dir . $filename;
    
    if (move_uploaded_file($_FILES["file"]["tmp_name"], $target_file)) {
        $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? 'https://' : 'http://';
        echo $protocol . $_SERVER['HTTP_HOST'] . "/clip/" . $target_file;
    } else {
        http_response_code(500);
        echo "Error: Upload failed.";
    }
}
?>