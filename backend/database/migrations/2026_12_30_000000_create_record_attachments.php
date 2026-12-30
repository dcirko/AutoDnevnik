<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('record_attachments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('services_id')->nullable()->constrained('service_entries')->cascadeOnDelete();
            $table->foreignId('energy_id')->nullable()->constrained('energy_entries')->cascadeOnDelete();
            $table->foreignId('expenses_id')->nullable()->constrained('expenses')->cascadeOnDelete();
            $table->foreignId('reminders_id')->nullable()->constrained('reminders')->cascadeOnDelete();
            $table->string('name');
        });
        DB::statement('ALTER TABLE record_attachments ADD content MEDIUMBLOB NOT NULL');
    }

    public function down(): void
    {
        Schema::dropIfExists('record_attachments');
    }
};
