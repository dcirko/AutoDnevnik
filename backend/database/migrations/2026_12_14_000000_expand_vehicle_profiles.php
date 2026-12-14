<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class () extends Migration {
    public function up(): void
    {
        DB::statement(<<<'SQL'
            ALTER TABLE vehicles
                MODIFY model_year SMALLINT UNSIGNED NULL,
                ADD production_year SMALLINT UNSIGNED NULL,
                ADD first_registration_date DATE NULL,
                ADD generation VARCHAR(80) NULL,
                ADD body_type VARCHAR(20) NULL,
                ADD body_type_other VARCHAR(80) NULL,
                ADD production_country CHAR(2) NULL,
                ADD engine_code VARCHAR(80) NULL,
                ADD power_kw DECIMAL(6,2) NULL,
                ADD displacement_cc INT UNSIGNED NULL,
                ADD emission_standard VARCHAR(20) NULL,
                ADD emission_standard_other VARCHAR(80) NULL,
                ADD transmission VARCHAR(20) NULL,
                ADD transmission_other VARCHAR(80) NULL,
                ADD gear_count TINYINT UNSIGNED NULL,
                ADD drive_type VARCHAR(10) NULL,
                ADD CONSTRAINT chk_vehicle_production CHECK (production_year BETWEEN 1886 AND 2100),
                ADD CONSTRAINT chk_vehicle_registration CHECK (YEAR(first_registration_date) >= production_year),
                ADD CONSTRAINT chk_vehicle_specs CHECK (power_kw IS NULL OR power_kw > 0),
                ADD CONSTRAINT chk_vehicle_gears CHECK (gear_count IS NULL OR gear_count > 0),
                ADD CONSTRAINT chk_vehicle_displacement CHECK (displacement_cc IS NULL OR displacement_cc > 0)
            SQL);
    }

    public function down(): void
    {
        throw new RuntimeException('Povratak bi izgubio podatke profila i zahtijevao nepoznate modelne godine.');
    }
};
