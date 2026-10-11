<?php
// ============================================
// catalog-admin.php — CRUD каталога LSYSTEM
//
// Все эндпоинты требуют админской сессии.
// Работают с data.json (атомарная запись).
//
// Endpoints:
//   GET  ?action=all
//   GET  ?action=categories
//   POST ?action=category-create   { name, iconKey, order }
//   POST ?action=category-update   { id, name, iconKey, order }
//   POST ?action=category-delete   { id }
//   POST ?action=subcategory-create { name, categoryId, order }
//   POST ?action=subcategory-update { id, name, categoryId, order }
//   POST ?action=subcategory-delete { id }
//   POST ?action=product-create    { ...поля товара }
//   POST ?action=product-update    { id, ...поля }
//   POST ?action=product-delete    { id }
//   POST ?action=faq-create        { topic, title, content, details }
//   POST ?action=faq-update        { id, topic, title, content, details }
//   POST ?action=faq-delete        { id }
//   POST ?action=social-create     { ... }
//   POST ?action=social-update     { id, ... }
//   POST ?action=social-delete     { id }
// ============================================

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

$action = $_GET['action'] ?? '';

match ($action) {
    'all'                  => cat_all(),
    'categories'           => cat_categories(),
    'category-create'      => cat_category_create(),
    'category-update'      => cat_category_update(),
    'category-delete'      => cat_category_delete(),
    'subcategory-create'   => cat_subcategory_create(),
    'subcategory-update'   => cat_subcategory_update(),
    'subcategory-delete'   => cat_subcategory_delete(),
    'product-create'       => cat_product_create(),
    'product-update'       => cat_product_update(),
    'product-delete'       => cat_product_delete(),
    'faq-create'           => cat_faq_create(),
    'faq-update'           => cat_faq_update(),
    'faq-delete'           => cat_faq_delete(),
    'social-create'        => cat_social_create(),
    'social-update'        => cat_social_update(),
    'social-delete'        => cat_social_delete(),
    default                => json_error('unknown_action', 404),
};

// ============================================
// ЧТЕНИЕ
// ============================================

function cat_all(): void
{
    require_admin();
    $data = catalog_read();
    $data = cat_ensure_ids($data);
    json_ok(['catalog' => $data]);
}

function cat_categories(): void
{
    require_admin();
    $data = catalog_read();
    json_ok([
        'categories'    => $data['categories'],
        'subcategories' => $data['subcategories'],
    ]);
}

// ============================================
// КАТЕГОРИИ
// ============================================

function cat_category_create(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body    = read_json_body();
    $name    = input_string($body, 'name');
    $iconKey = input_string($body, 'iconKey', 'speaker');
    $order   = (int)($body['order'] ?? 0);

    if ($name === '' || mb_strlen($name) > 100) json_error('invalid_name', 400);

    $data = catalog_read();
    $id   = cat_slugify($name);
    if ($id === '') json_error('invalid_id', 400);

    foreach ($data['categories'] as $c) {
        if ($c['id'] === $id) json_error('id_exists', 409);
    }

    $data['categories'][] = [
        'id'      => $id,
        'name'    => $name,
        'iconKey' => $iconKey,
        'order'   => $order,
    ];

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/category-create: {$id}");
    json_ok(['id' => $id]);
}

function cat_category_update(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body    = read_json_body();
    $id      = input_string($body, 'id');
    $name    = input_string($body, 'name');
    $iconKey = input_string($body, 'iconKey', 'speaker');
    $order   = (int)($body['order'] ?? 0);

    if ($id === '' || $name === '') json_error('invalid_input', 400);

    $data = catalog_read();
    $found = false;
    foreach ($data['categories'] as &$c) {
        if ($c['id'] === $id) {
            $c['name']    = $name;
            $c['iconKey'] = $iconKey;
            $c['order']   = $order;
            $found = true;
            break;
        }
    }
    unset($c);

    if (!$found) json_error('not_found', 404);
    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/category-update: {$id}");
    json_ok(['id' => $id]);
}

function cat_category_delete(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    $data = catalog_read();

    $subIds = [];
    foreach ($data['subcategories'] as $s) {
        if ($s['categoryId'] === $id) $subIds[] = $s['id'];
    }

    $data['categories']    = array_values(array_filter($data['categories'],    fn($c) => $c['id'] !== $id));
    $data['subcategories'] = array_values(array_filter($data['subcategories'], fn($s) => $s['categoryId'] !== $id));
    $data['products']      = array_values(array_filter($data['products'],      fn($p) => $p['categoryId'] !== $id));

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_warning("catalog/category-delete: {$id}, каскадно удалено подкатегорий=" . count($subIds));
    json_ok(['id' => $id, 'cascadeSubcategories' => count($subIds)]);
}

// ============================================
// ПОДКАТЕГОРИИ
// ============================================

function cat_subcategory_create(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body       = read_json_body();
    $name       = input_string($body, 'name');
    $categoryId = input_string($body, 'categoryId');
    $order      = (int)($body['order'] ?? 0);

    if ($name === '' || $categoryId === '') json_error('invalid_input', 400);

    $data = catalog_read();
    $catOk = false;
    foreach ($data['categories'] as $c) {
        if ($c['id'] === $categoryId) { $catOk = true; break; }
    }
    if (!$catOk) json_error('category_not_found', 404);

    $id = cat_slugify($name);
    if ($id === '') json_error('invalid_id', 400);

    foreach ($data['subcategories'] as $s) {
        if ($s['id'] === $id) json_error('id_exists', 409);
    }

    $data['subcategories'][] = [
        'id'         => $id,
        'categoryId' => $categoryId,
        'name'       => $name,
        'order'      => $order,
    ];

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/subcategory-create: {$id} cat={$categoryId}");
    json_ok(['id' => $id]);
}

function cat_subcategory_update(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body       = read_json_body();
    $id         = input_string($body, 'id');
    $name       = input_string($body, 'name');
    $categoryId = input_string($body, 'categoryId');
    $order      = (int)($body['order'] ?? 0);

    if ($id === '' || $name === '' || $categoryId === '') json_error('invalid_input', 400);

    $data = catalog_read();
    $found = false;
    foreach ($data['subcategories'] as &$s) {
        if ($s['id'] === $id) {
            $s['name']       = $name;
            $s['categoryId'] = $categoryId;
            $s['order']      = $order;
            $found = true;
            break;
        }
    }
    unset($s);

    if (!$found) json_error('not_found', 404);
    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/subcategory-update: {$id}");
    json_ok(['id' => $id]);
}

function cat_subcategory_delete(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    $data = catalog_read();
    $data['subcategories'] = array_values(array_filter($data['subcategories'], fn($s) => $s['id'] !== $id));

    foreach ($data['products'] as &$p) {
        if (($p['subcategoryId'] ?? null) === $id) {
            $p['subcategoryId'] = null;
        }
    }
    unset($p);

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/subcategory-delete: {$id}");
    json_ok(['id' => $id]);
}

// ============================================
// ТОВАРЫ
// ============================================

function cat_product_create(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = cat_slugify(input_string($body, 'id'));
    if ($id === '') $id = generate_catalog_id('p');

    $data = catalog_read();
    foreach ($data['products'] as $p) {
        if ($p['id'] === $id) json_error('id_exists', 409);
    }

    $product = cat_product_from_body($body, $id);
    if ($product === null) json_error('invalid_input', 400);

    $data['products'][] = $product;
    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/product-create: {$id}");
    json_ok(['id' => $id]);
}

function cat_product_update(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    $data  = catalog_read();
    $found = false;

    foreach ($data['products'] as &$p) {
        if ($p['id'] === $id) {
            $updated = cat_product_from_body($body, $id);
            if ($updated === null) json_error('invalid_input', 400);
            $p = $updated;
            $found = true;
            break;
        }
    }
    unset($p);

    if (!$found) json_error('not_found', 404);
    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/product-update: {$id}");
    json_ok(['id' => $id]);
}

function cat_product_delete(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    $data = catalog_read();
    $data['products'] = array_values(array_filter($data['products'], fn($p) => $p['id'] !== $id));

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/product-delete: {$id}");
    json_ok(['id' => $id]);
}

function cat_product_from_body(array $body, string $id): ?array
{
    $title       = input_string($body, 'title');
    $description = input_string($body, 'description');
    $fullDesc    = input_string($body, 'fullDescription');
    $categoryId  = input_string($body, 'categoryId');
    $subcat      = input_string($body, 'subcategoryId');
    $price       = (int)($body['price'] ?? 0);
    $oldPrice    = isset($body['oldPrice']) && $body['oldPrice'] !== null && $body['oldPrice'] !== ''
        ? (int)$body['oldPrice']
        : null;
    $weight      = (int)($body['weight'] ?? 0);
    $image       = input_string($body, 'image', '');
    $brand       = input_string($body, 'brand', 'LSYSTEM');
    $model       = input_string($body, 'model', '');
    $isNew       = (bool)($body['isNew'] ?? false);
    $inStock     = (bool)($body['inStock'] ?? true);
    $rating      = isset($body['rating']) ? (float)$body['rating'] : 0.0;
    $reviews     = (int)($body['reviewsCount'] ?? 0);

    if ($title === '' || $categoryId === '' || $price <= 0) return null;

    $specs = [];
    if (isset($body['specs']) && is_array($body['specs'])) {
        foreach ($body['specs'] as $k => $v) {
            $k = trim((string)$k);
            $v = trim((string)$v);
            if ($k !== '' && $v !== '') $specs[$k] = $v;
        }
    }

    $features = [];
    if (isset($body['features']) && is_array($body['features'])) {
        foreach ($body['features'] as $f) {
            $f = trim((string)$f);
            if ($f !== '') $features[] = $f;
        }
    }

    return [
        'id'              => $id,
        'title'           => $title,
        'description'     => $description,
        'fullDescription' => $fullDesc,
        'categoryId'      => $categoryId,
        'subcategoryId'   => $subcat !== '' ? $subcat : null,
        'price'           => $price,
        'oldPrice'        => $oldPrice,
        'weight'          => $weight,
        'image'           => $image,
        'brand'           => $brand,
        'model'           => $model,
        'isNew'           => $isNew,
        'inStock'         => $inStock,
        'rating'          => $rating,
        'reviewsCount'    => $reviews,
        'specs'           => $specs,
        'features'        => $features,
    ];
}

// ============================================
// FAQ
// ============================================

function cat_faq_create(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body    = read_json_body();
    $topic   = input_string($body, 'topic');
    $title   = input_string($body, 'title');
    $content = input_string($body, 'content');

    if ($topic === '' || $title === '' || $content === '') json_error('invalid_input', 400);

    $data = catalog_read();
    $id   = generate_catalog_id('faq');

    $data['faq'][] = [
        'id'      => $id,
        'topic'   => $topic,
        'title'   => $title,
        'content' => $content,
        'details' => cat_details_from_body($body),
    ];

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/faq-create: {$id}");
    json_ok(['id' => $id]);
}

function cat_faq_update(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body    = read_json_body();
    $id      = input_string($body, 'id');
    $topic   = input_string($body, 'topic');
    $title   = input_string($body, 'title');
    $content = input_string($body, 'content');

    if ($id === '' || $topic === '' || $title === '' || $content === '') json_error('invalid_input', 400);

    $data  = catalog_read();
    $found = false;

    foreach ($data['faq'] as &$f) {
        if (($f['id'] ?? '') === $id) {
            $f['topic']   = $topic;
            $f['title']   = $title;
            $f['content'] = $content;
            $f['details'] = cat_details_from_body($body);
            $found = true;
            break;
        }
    }
    unset($f);

    if (!$found) json_error('not_found', 404);
    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/faq-update: {$id}");
    json_ok(['id' => $id]);
}

function cat_faq_delete(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    $data = catalog_read();
    $data['faq'] = array_values(array_filter($data['faq'], fn($f) => ($f['id'] ?? '') !== $id));

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/faq-delete: {$id}");
    json_ok(['id' => $id]);
}

function cat_details_from_body(array $body): array
{
    $out = [];
    if (isset($body['details']) && is_array($body['details'])) {
        foreach ($body['details'] as $d) {
            if (!is_array($d)) continue;
            $label = trim((string)($d['label'] ?? ''));
            $value = trim((string)($d['value'] ?? ''));
            if ($label !== '' && $value !== '') {
                $out[] = ['label' => $label, 'value' => $value];
            }
        }
    }
    return $out;
}

// ============================================
// SOCIAL
// ============================================

function cat_social_create(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $type = input_string($body, 'type');
    if ($type === '') json_error('invalid_input', 400);

    $data = catalog_read();
    $id   = generate_catalog_id('sp');

    $item = cat_social_from_body($body);
    $item['id'] = $id;

    $data['social'][] = $item;
    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/social-create: {$id} type={$type}");
    json_ok(['id' => $id]);
}

function cat_social_update(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    $data  = catalog_read();
    $found = false;

    foreach ($data['social'] as &$s) {
        if (($s['id'] ?? '') === $id) {
            $item = cat_social_from_body($body);
            $item['id'] = $id;
            $s = $item;
            $found = true;
            break;
        }
    }
    unset($s);

    if (!$found) json_error('not_found', 404);
    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/social-update: {$id}");
    json_ok(['id' => $id]);
}

function cat_social_delete(): void
{
    require_method('POST');
    require_csrf();
    require_admin();

    $body = read_json_body();
    $id   = input_string($body, 'id');
    if ($id === '') json_error('missing_id', 400);

    $data = catalog_read();
    $data['social'] = array_values(array_filter($data['social'], fn($s) => ($s['id'] ?? '') !== $id));

    if (!catalog_write($data)) json_error('write_failed', 500);

    log_info("catalog/social-delete: {$id}");
    json_ok(['id' => $id]);
}

function cat_social_from_body(array $body): array
{
    $type = input_string($body, 'type');
    $out  = [
        'type'        => $type,
        'isActive'    => (bool)($body['isActive'] ?? true),
        'order'       => (int)($body['order'] ?? 0),
    ];

    $title = input_string($body, 'title');
    if ($title !== '') $out['title'] = $title;

    $description = input_string($body, 'description');
    if ($description !== '') $out['description'] = $description;

    $author = input_string($body, 'author');
    if ($author !== '') $out['author'] = $author;

    $platform = input_string($body, 'platform');
    if ($platform !== '') $out['platform'] = $platform;

    $videoUrl = input_string($body, 'videoUrl');
    if ($videoUrl !== '') $out['videoUrl'] = $videoUrl;

    $imageUrl = input_string($body, 'imageUrl');
    if ($imageUrl !== '') $out['imageUrl'] = $imageUrl;

    if (isset($body['count']))        $out['count']     = (int)$body['count'];
    if (isset($body['avgRating']))    $out['avgRating'] = (float)$body['avgRating'];
    if (isset($body['rating']))       $out['rating']    = (int)$body['rating'];

    $product = input_string($body, 'product');
    if ($product !== '') $out['product'] = $product;

    $text = input_string($body, 'text');
    if ($text !== '') $out['text'] = $text;

    return $out;
}

// ============================================
// ХЕЛПЕРЫ
// ============================================

function cat_ensure_ids(array $data): array
{
    $changed = false;

    foreach ($data['faq'] as &$f) {
        if (empty($f['id'])) {
            $f['id'] = generate_catalog_id('faq');
            $changed = true;
        }
    }
    unset($f);

    foreach ($data['social'] as &$s) {
        if (empty($s['id'])) {
            $s['id'] = generate_catalog_id('sp');
            $changed = true;
        }
    }
    unset($s);

    if ($changed) {
        catalog_write($data);
        log_info('catalog: сгенерированы id для FAQ/social');
    }

    return $data;
}

function cat_slugify(string $s): string
{
    $s = mb_strtolower(trim($s));
    $map = [
        'а'=>'a','б'=>'b','в'=>'v','г'=>'g','д'=>'d','е'=>'e','ё'=>'e','ж'=>'zh','з'=>'z',
        'и'=>'i','й'=>'y','к'=>'k','л'=>'l','м'=>'m','н'=>'n','о'=>'o','п'=>'p','р'=>'r',
        'с'=>'s','т'=>'t','у'=>'u','ф'=>'f','х'=>'h','ц'=>'c','ч'=>'ch','ш'=>'sh','щ'=>'sch',
        'ъ'=>'','ы'=>'y','ь'=>'','э'=>'e','ю'=>'yu','я'=>'ya',
    ];
    $s = strtr($s, $map);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    $s = trim($s, '-');
    return mb_substr($s, 0, 60);
}