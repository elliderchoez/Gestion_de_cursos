<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations - Solo agrega campos a profesores existentes
     */
    public function up(): void
    {
        // Agregar campos nuevos a profesores si no existen
        if (Schema::hasTable('profesores') && !Schema::hasColumn('profesores', 'especialidad')) {
            Schema::table('profesores', function (Blueprint $table) {
                $table->string('especialidad')->nullable()->after('telefono');
                $table->text('biografia')->nullable()->after('especialidad');
                $table->string('url_foto')->nullable()->after('biografia');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('profesores')) {
            Schema::table('profesores', function (Blueprint $table) {
                $table->dropColumn(['especialidad', 'biografia', 'url_foto']);
            });
        }
    }
};
