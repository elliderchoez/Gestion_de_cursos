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
        Schema::table('asistencias', function (Blueprint $table) {
            // Agregar índices
            if (!Schema::hasIndex('asistencias', ['curso_id', 'estudiante_id', 'fecha'])) {
                $table->unique(['curso_id', 'estudiante_id', 'fecha']);
            }

            // Agregar índices individuales si no existen
            if (!Schema::hasIndex('asistencias', 'asistencias_curso_id_index')) {
                $table->index('curso_id');
            }
            if (!Schema::hasIndex('asistencias', 'asistencias_estudiante_id_index')) {
                $table->index('estudiante_id');
            }
            if (!Schema::hasIndex('asistencias', 'asistencias_fecha_index')) {
                $table->index('fecha');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('asistencias', function (Blueprint $table) {
            // Los índices se eliminarán automáticamente
        });
    }
};
