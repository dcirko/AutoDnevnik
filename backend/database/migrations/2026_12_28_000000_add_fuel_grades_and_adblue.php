<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class () extends Migration {
    public function up(): void
    {
        DB::statement("ALTER TABLE expenses DROP CHECK chk_expense_category,
            ADD CONSTRAINT chk_expense_category_with_adblue CHECK (category IN
                ('registration', 'insurance', 'parking', 'toll', 'equipment', 'adblue', 'other'))");
        DB::statement('ALTER TABLE energy_entries ADD fuel_grade VARCHAR(24) NULL');
    }

    public function down(): void
    {
        if (DB::table('energy_entries')->whereNotNull('fuel_grade')->exists()
            || DB::table('expenses')->where('category', 'adblue')->exists()) {
            throw new RuntimeException('Povratak bi izgubio evidentirane vrste goriva ili troškove za AdBlue.');
        }
        DB::statement("ALTER TABLE expenses DROP CHECK chk_expense_category_with_adblue,
            ADD CONSTRAINT chk_expense_category CHECK (category IN
                ('registration', 'insurance', 'parking', 'toll', 'equipment', 'other'))");
        DB::statement('ALTER TABLE energy_entries DROP COLUMN fuel_grade');
    }
};
