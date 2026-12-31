<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('vehicle_photos', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('vehicle_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('mime_type', 32);
            $table->unsignedInteger('size_bytes');
            $table->timestamps();
        });
        DB::statement('ALTER TABLE vehicle_photos ADD content MEDIUMBLOB NOT NULL');
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_photos');
    }
};
