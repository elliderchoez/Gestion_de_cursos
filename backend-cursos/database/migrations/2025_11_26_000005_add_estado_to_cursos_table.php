<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('cursos', function (Blueprint $table) {
            // Agregar campos para el estado y fechas solo si no existen
            if (!Schema::hasColumn('cursos', 'fecha_inicio')) {
                $table->timestamp('fecha_inicio')->nullable()->after('profesor_id');
            }
            if (!Schema::hasColumn('cursos', 'fecha_fin')) {
                $table->timestamp('fecha_fin')->nullable()->after('fecha_inicio');
            }
            if (!Schema::hasColumn('cursos', 'estado')) {
                $table->enum('estado', ['activo', 'terminado', 'archivado'])->default('activo')->after('fecha_fin');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cursos', function (Blueprint $table) {
            $table->dropColumn(['fecha_inicio', 'fecha_fin', 'estado']);
        });
    }
};
