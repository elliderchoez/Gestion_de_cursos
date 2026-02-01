<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Permitir múltiples registros de asistencia del mismo estudiante el mismo día
     */
    public function up(): void
    {
        Schema::table('asistencias', function (Blueprint $table) {
            // Eliminar la restricción UNIQUE que impedía múltiples registros
            $table->dropUnique(['curso_id', 'estudiante_id', 'fecha']);

            // Agregar una columna para identificar sesiones de asistencia (ej: mañana, tarde)
            $table->string('sesion')->nullable()->default(null)->comment('mañana, tarde, noche, etc.');

            // Crear un nuevo índice sin restricción UNIQUE pero con orden
            $table->index(['curso_id', 'fecha']);
            $table->index(['estudiante_id', 'fecha']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('asistencias', function (Blueprint $table) {
            // Restaurar la restricción UNIQUE anterior
            $table->unique(['curso_id', 'estudiante_id', 'fecha']);

            // Eliminar la columna sesion
            $table->dropColumn('sesion');
        });
    }
};
