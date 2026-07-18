<?php
$rootDir = dirname(__DIR__);
$jsonPath = $rootDir . '/info.json';
$imageDir = $rootDir . '/images';
$errors = [];
$success = '';

if (!is_dir($imageDir)) {
    mkdir($imageDir, 0755, true);
}

$info = [];
if (file_exists($jsonPath)) {
    $info = json_decode(file_get_contents($jsonPath), true);
}

if (!is_array($info)) {
    $info = [];
}

if (!isset($info['autoDeleteNews'])) {
    $info['autoDeleteNews'] = false;
}
if (!isset($info['news']) || !is_array($info['news'])) {
    $info['news'] = [];
}
if (!isset($info['gallery']) || !is_array($info['gallery'])) {
    $info['gallery'] = [];
}

function safeFilename(string $name): string
{
    $name = preg_replace('/[^A-Za-z0-9\._-]+/', '_', $name);
    $name = preg_replace('/_+/', '_', $name);
    return trim($name, '_');
}

function saveInfo(array $data, string $path): bool
{
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    return file_put_contents($path, $json) !== false;
}

function uploadFile(array $file, string $targetDir): ?string
{
    if ($file['error'] !== UPLOAD_ERR_OK) {
        return null;
    }

    $fileName = basename($file['name']);
    $fileName = safeFilename($fileName);
    if (!$fileName) {
        return null;
    }

    $extension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
    $allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    if (!in_array($extension, $allowed, true)) {
        return null;
    }

    $targetPath = $targetDir . '/' . uniqid('img_', true) . '_' . $fileName;
    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        return null;
    }

    return 'images/' . basename($targetPath);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['save_auto_delete'])) {
        $weeks = max(0, (int)($_POST['autoDeleteWeeks'] ?? 0));
        $days = max(0, (int)($_POST['autoDeleteDays'] ?? 0));
        $hours = max(0, (int)($_POST['autoDeleteHours'] ?? 0));
        $info['autoDeleteNews'] = ($weeks * 7 * 24) + ($days * 24) + $hours;

        if (saveInfo($info, $jsonPath)) {
            $success = 'autoDeleteNews עודכן בהצלחה.';
        } else {
            $errors[] = 'שגיאה בכתיבת קובץ info.json.';
        }
    }

    if (isset($_POST['add_news'])) {
        $title = trim((string)($_POST['news_title'] ?? ''));
        $subtitle = trim((string)($_POST['news_subtitle'] ?? ''));
        $content = trim((string)($_POST['news_content'] ?? ''));
        $imagePath = '';
        $dateValue = date('H:M d/m/Y');

        if (isset($_FILES['news_image']) && $_FILES['news_image']['error'] !== UPLOAD_ERR_NO_FILE) {
            $uploaded = uploadFile($_FILES['news_image'], $imageDir);
            if ($uploaded === null) {
                $errors[] = 'כשלון בהעלאת תמונה עבור החדשות. אנא ודא שזו תמונה חוקית.';
            } else {
                $imagePath = $uploaded;
            }
        }

        if ($title === '') {
            $errors[] = 'נא להזין כותרת לחדשה החדשה.';
        }

        if (empty($errors)) {
            $newItem = [
                'title' => $title,
                'subtitle' => $subtitle,
                'content' => $content,
                'date' => $dateValue,
                'image' => $imagePath !== '' ? $imagePath : false,
            ];
            array_unshift($info['news'], $newItem);
            if (saveInfo($info, $jsonPath)) {
                $success = 'החדשה נוספה בהצלחה.';
            } else {
                $errors[] = 'שגיאה בכתיבת קובץ info.json.';
            }
        }
    }

    if (isset($_POST['delete_news'])) {
        $index = (int)($_POST['news_index'] ?? -1);
        if (isset($info['news'][$index])) {
            array_splice($info['news'], $index, 1);
            if (saveInfo($info, $jsonPath)) {
                $success = 'החדשה נמחקה בהצלחה.';
            } else {
                $errors[] = 'שגיאה בכתיבת קובץ info.json.';
            }
        }
    }

    if (isset($_POST['dont_delete_news'])) {
        $index = (int)($_POST['news_index'] ?? -1);
        if (isset($info['news'][$index])) {
            $info['news'][$index]['date'] = true;
            if (saveInfo($info, $jsonPath)) {
                $success = 'החדשה עודכנה ל-true.';
            } else {
                $errors[] = 'שגיאה בכתיבת קובץ info.json.';
            }
        }
    }

    if (isset($_POST['disable_news'])) {
        $index = (int)($_POST['news_index'] ?? -1);
        if (isset($info['news'][$index])) {
            $info['news'][$index]['date'] = false;
            if (saveInfo($info, $jsonPath)) {
                $success = 'החדשה הושבתה בהצלחה.';
            } else {
                $errors[] = 'שגיאה בכתיבת קובץ info.json.';
            }
        }
    }

    if (isset($_POST['delete_image'])) {
        $index = (int)($_POST['gallery_index'] ?? -1);
        if (isset($info['gallery'][$index])) {
            $imageSrc = $info['gallery'][$index]['src'] ?? '';
            if ($imageSrc !== '' && str_starts_with($imageSrc, 'images/')) {
                $imagePath = $rootDir . '/' . $imageSrc;
                if (is_file($imagePath)) {
                    @unlink($imagePath);
                }
            }
            array_splice($info['gallery'], $index, 1);
            if (saveInfo($info, $jsonPath)) {
                $success = 'תמונת הגלריה נמחקה בהצלחה.';
            } else {
                $errors[] = 'שגיאה בכתיבת קובץ info.json.';
            }
        }
    }

    if (isset($_POST['upload_gallery'])) {
        if (!isset($_FILES['gallery_image']) || $_FILES['gallery_image']['error'] === UPLOAD_ERR_NO_FILE) {
            $errors[] = 'נא לבחור תמונה להעלאה לגלריה.';
        } else {
            $uploaded = uploadFile($_FILES['gallery_image'], $imageDir);
            if ($uploaded === null) {
                $errors[] = 'כשלון בהעלאת תמונה לגלריה. ודא שקובץ התמונה תקין.';
            } else {
                $galleryTitle = trim((string)($_POST['gallery_title'] ?? '')) ?: 'תמונה חדשה';
                $galleryDate = trim((string)($_POST['gallery_date'] ?? '')) ?: date('Y');
                $galleryDescription = trim((string)($_POST['gallery_description'] ?? ''));

                $info['gallery'][] = [
                    'src' => $uploaded,
                    'title' => $galleryTitle,
                    'date' => $galleryDate,
                    'description' => $galleryDescription,
                ];

                if (saveInfo($info, $jsonPath)) {
                    $success = 'התמונה נוספה לגלריה ועודכנה ב-info.json.';
                } else {
                    $errors[] = 'שגיאה בכתיבת קובץ info.json.';
                }
            }
        }
    }

    if (isset($_POST['import_json_btn'])) {
        if (!isset($_FILES['import_json']) || $_FILES['import_json']['error'] !== UPLOAD_ERR_OK) {
            $errors[] = 'נא לבחור קובץ JSON תקין לייבוא.';
        } else {
            $uploadedJson = file_get_contents($_FILES['import_json']['tmp_name']);
            $decoded = json_decode($uploadedJson, true);
            if (!is_array($decoded)) {
                $errors[] = 'הקובץ אינו JSON תקין או אינו מבנה מתאים.';
            } else {
                if (!isset($decoded['autoDeleteNews'])) {
                    $decoded['autoDeleteNews'] = $info['autoDeleteNews'];
                }
                if (!isset($decoded['news']) || !is_array($decoded['news'])) {
                    $decoded['news'] = [];
                }
                if (!isset($decoded['gallery']) || !is_array($decoded['gallery'])) {
                    $decoded['gallery'] = [];
                }

                $info = $decoded;
                if (saveInfo($info, $jsonPath)) {
                    $success = 'info.json יובא בהצלחה.';
                } else {
                    $errors[] = 'שגיאה בכתיבת קובץ info.json.';
                }
            }
        }
    }

    if (empty($errors) && $success === '') {
        $success = 'השינויים נשמרו.';
    }
}

$currentJson = json_encode($info, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
?>
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ניהול info.json</title>
  <link rel="stylesheet" href="../style.css">
  <style>
    body {
      min-height: auto;
      padding: 24px;
      background: #f6f8fb;
      color: #2d2d32;
      direction: rtl;
      text-align: right;
    }
    .admin-panel {
      max-width: 1000px;
      margin: auto;
      padding: 18px;
      background: white;
      border-radius: 20px;
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.08);
    }
    .admin-panel h1,
    .admin-panel h2 {
      margin: 0 0 16px;
      font-size: 1.45rem;
      color: #114548;
    }
    .admin-panel form {
      display: grid;
      gap: 16px;
      margin-bottom: 28px;
      padding-bottom: 16px;
      border-bottom: 1px solid #e6e8eb;
    }
    .admin-panel label {
      display: block;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .admin-panel input[type="text"],
    .admin-panel input[type="number"],
    .admin-panel textarea {
      width: 100%;
      padding: 12px 14px;
      border: 1px solid #cbd5db;
      border-radius: 14px;
      font-size: 1rem;
      background: #fbfcfd;
      color: #12212d;
    }
    .admin-panel textarea {
      min-height: 120px;
      resize: vertical;
    }
    .admin-panel .row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .admin-panel .row-full {
      grid-column: 1 / -1;
    }
    .admin-panel .button-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .admin-panel button {
      padding: 12px 18px;
      border: none;
      border-radius: 999px;
      background: #47a2a8;
      color: white;
      font-size: 1rem;
      cursor: pointer;
    }
    .admin-panel button:hover {
      background: #3592a0;
    }
    .admin-panel .notice {
      padding: 14px 18px;
      border-radius: 16px;
      background: #ebf8f5;
      color: #0f4e4b;
      border: 1px solid #d1eeea;
      margin-bottom: 24px;
    }
    .admin-panel .error {
      background: #fde8e8;
      border-color: #f3c6c6;
      color: #7a1212;
    }
    .admin-panel pre {
      background: #0f172a;
      color: #e2e8f0;
      padding: 16px;
      border-radius: 18px;
      overflow-x: auto;
      font-size: 0.94rem;
      line-height: 1.5;
    }
    .admin-panel .panel-grid {
      display: grid;
      gap: 18px;
    }
    .admin-panel .section-card {
      padding: 18px;
      background: #ffffff;
      border: 1px solid #e6e8f0;
      border-radius: 20px;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.04);
    }
    .admin-panel .preview-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
    }
    .admin-panel .preview-list {
      display: grid;
      gap: 12px;
    }
    .admin-panel .preview-item {
      padding: 14px;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      background: #f8fafc;
    }
    .admin-panel .preview-item img {
      max-width: 100%;
      border-radius: 14px;
      display: block;
      margin-top: 10px;
    }
    .admin-panel .item-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 16px;
    }
    .admin-panel .item-actions button {
      min-width: 100px;
    }
    .admin-panel .section-card summary {
      list-style: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 12px;
    }
    .admin-panel .section-card summary::-webkit-details-marker {
      display: none;
    }
    .admin-panel .section-card summary h2 {
      margin: 0;
      font-size: 1.45rem;
    }
    .admin-panel .section-card summary::after {
      content: '▼';
      font-size: 0.9rem;
      transition: transform 0.2s ease;
    }
    .admin-panel .section-card[open] summary::after {
      transform: rotate(180deg);
    }
    .admin-panel .auto-delete-grid {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .admin-panel .import-export {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: flex-end;
      position: sticky;
      top: 16px;
      padding: 10px 14px;
      background: #ffffff;
      border: 1px solid #e6e8f0;
      border-radius: 999px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
      z-index: 20;
    }
    .admin-panel .import-export button,
    .admin-panel .import-export label {
      min-width: 88px;
      padding: 8px 12px;
      border-radius: 999px;
      font-size: 0.94rem;
      border: 1px solid transparent;
      background: #47a2a8;
      color: #fff;
      cursor: pointer;
      text-align: center;
    }
    .admin-panel .import-export label {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .admin-panel .import-export button:hover,
    .admin-panel .import-export label:hover {
      background: #3592a0;
    }
    .admin-panel .import-export input[type="file"] {
      display: none;
    }
    @media (max-width: 760px) {
      .admin-panel .row {
        grid-template-columns: 1fr;
      }
      .admin-panel .preview-grid,
      .admin-panel .auto-delete-grid {
        grid-template-columns: 1fr;
      }
    }
  </style>
  <link rel="icon" href="../images/logo.png"/>
</head>
<body>
<script src="../auth/auth.js" defer></script>
<div id="protected-content">
          <div class="button-row" style="margin-top:16px;">
            <button type="submit" name="save_auto_delete">שמור זמן מחיקה</button>
          </div>
        </form>
      </details>

      <details class="section-card" open>
        <summary><h2>הוסף חדשות</h2></summary>
        <form method="post" enctype="multipart/form-data">
          <div class="row">
            <div>
              <label for="news_title">כותרת</label>
              <input type="text" name="news_title" id="news_title" required>
            </div>
            <div>
              <label for="news_subtitle">תת-כותרת</label>
              <input type="text" name="news_subtitle" id="news_subtitle">
            </div>
          </div>
          <div class="row">
            <div class="row-full">
              <label for="news_content">תוכן</label>
              <textarea name="news_content" id="news_content"></textarea>
            </div>
          </div>
          <div class="row">
            <div>
              <label for="news_image">תמונה לחדשה (אופציונלי)</label>
              <input type="file" name="news_image" id="news_image" accept="image/*">
            </div>
          </div>
          <div class="button-row">
            <button type="submit" name="add_news">הוסף חדשות</button>
          </div>
        </form>
      </details>

      <details class="section-card" open>
        <summary><h2>העלה תמונה לגלריה</h2></summary>
        <form method="post" enctype="multipart/form-data">
          <div class="row">
            <div>
              <label for="gallery_image">תמונה</label>
              <input type="file" name="gallery_image" id="gallery_image" accept="image/*" required>
            </div>
            <div>
              <label for="gallery_title">כותרת תמונה</label>
              <input type="text" name="gallery_title" id="gallery_title" placeholder="כותרת">
            </div>
          </div>
          <div class="row">
            <div>
              <label for="gallery_date">שנת תמונה</label>
              <input type="text" name="gallery_date" id="gallery_date" placeholder="2026">
            </div>
            <div>
              <label for="gallery_description">תיאור</label>
              <input type="text" name="gallery_description" id="gallery_description" placeholder="תיאור מתחת לתמונה">
            </div>
          </div>
          <div class="button-row">
            <button type="submit" name="upload_gallery">העלה תמונה</button>
          </div>
        </form>
      </details>

      <details class="section-card" open>
        <summary><h2>ייבוא / ייצוא info.json</h2></summary>
        <div class="import-export">
          <form id="importForm" method="post" enctype="multipart/form-data">
            <label for="import_json">ייבא</label>
            <input type="file" name="import_json" id="import_json" accept="application/json" required>
          </form>
          <button type="button" id="exportJson">ייצא</button>
        </div>
      </details>

      <div class="preview-grid">
        <details class="section-card" open>
          <summary><h2>חדשות קיימות</h2></summary>
          <div class="preview-list">
            <?php foreach ($info['news'] as $index => $item): ?>
              <div class="preview-item">
                <strong>#<?= $index + 1 ?> <?= htmlspecialchars($item['title'] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></strong>
                <div>תת-כותרת: <?= htmlspecialchars($item['subtitle'] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></div>
                <div>תוכן: <?= nl2br(htmlspecialchars($item['content'] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')) ?></div>
                <div>תאריך: <?= htmlspecialchars((string)($item['date'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></div>
                <div>תמונה: <?= htmlspecialchars((string)($item['image'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></div>
                <form method="post" class="item-actions">
                  <input type="hidden" name="news_index" value="<?= $index ?>">
                  <button type="submit" name="dont_delete_news">אל תמחק</button>
                  <button type="submit" name="disable_news">השבת</button>
                  <button type="submit" name="delete_news" class="confirm-delete">מחק</button>
                </form>
              </div>
            <?php endforeach; ?>
          </div>
        </details>

        <details class="section-card" open>
          <summary><h2>גלריה קיימת</h2></summary>
          <div class="preview-list">
            <?php foreach ($info['gallery'] as $index => $item): ?>
              <div class="preview-item">
                <div><strong><?= htmlspecialchars($item['title'] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></strong></div>
                <div>שנה: <?= htmlspecialchars((string)($item['date'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></div>
                <div>תיאור: <?= htmlspecialchars((string)($item['description'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></div>
                <?php if (!empty($item['src'])): ?>
                  <img src="../<?= htmlspecialchars($item['src'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>" alt="<?= htmlspecialchars($item['title'] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
                <?php endif; ?>
                <form method="post" class="item-actions">
                  <input type="hidden" name="gallery_index" value="<?= $index ?>">
                  <button type="submit" name="delete_image" class="confirm-delete">מחק</button>
                </form>
              </div>
            <?php endforeach; ?>
          </div>
        </details>
      </div>
    </div>

    <script>
      const exportButton = document.getElementById('exportJson');
      const jsonData = <?= json_encode($currentJson, JSON_HEX_TAG | JSON_HEX_QUOT | JSON_HEX_AMP | JSON_HEX_APOS) ?>;
      exportButton.addEventListener('click', () => {
        const blob = new Blob([jsonData], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'info.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      });

      const importForm = document.getElementById('importForm');
      const importInput = document.getElementById('import_json');
      if (importInput && importForm) {
        importInput.addEventListener('change', () => {
          if (importInput.files.length) {
            importForm.submit();
          }
        });
      }

      document.addEventListener('click', function(event) {
      const target = event.target;
      if (target.matches('.confirm-delete')) {
        if (!confirm('are you sure?')) {
          event.preventDefault();
        }
      }
    });
  </script>
  </div>
</body>
</html>

