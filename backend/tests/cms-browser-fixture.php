<?php

declare(strict_types=1);

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (!$app->environment('test', 'testing') || !str_ends_with(DB::connection()->getDatabaseName(), '_test')) {
    fwrite(STDERR, "CMS test zahtijeva testno okruženje i izoliranu bazu s nastavkom _test.\n");
    exit(1);
}

DB::transaction(function (): void {
    DB::table('categories')->insertOrIgnore(['name' => 'CMS preglednički test']);
    $usedCategory = ['name' => 'Kategorija s testnim nacrtom'];
    DB::table('categories')->insertOrIgnore($usedCategory);
    foreach ([
        ['cms-browser-editor@example.test', 'Testni urednik CMS-a', 'editor', 'Sintetička lozinka urednika 42'],
        ['cms-browser-admin@example.test', 'Testni administrator', 'admin', 'Sintetička lozinka administratora 42'],
        ['cms-browser-target@example.test', 'Testni korisnik administracije', 'user', 'Sintetička lozinka korisnika 42'],
    ] as [$email, $name, $role, $password]) {
        DB::table('users')->updateOrInsert(['email' => $email], [
            'name' => $name,
            'role_id' => DB::table('roles')->where('code', $role)->value('id'),
            'password_hash' => Hash::make($password),
            'is_active' => true,
        ]);
    }

    DB::table('articles')->updateOrInsert([
        'author_id' => DB::table('users')->where('email', 'cms-browser-admin@example.test')->value('id'),
        'title' => 'Testni nacrt za provjeru kategorije',
    ], [
        'category_id' => DB::table('categories')->where($usedCategory)->value('id'),
        'summary' => 'Provjera zaštite kategorije s povezanom viješću.',
        'content_html' => '<p>Testni sadržaj.</p>',
    ]);
});
