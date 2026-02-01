<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Restaurar UNIQUE constraint para permitir solo UNA asistencia por día
     * Primero elimina registros duplicados, manteniendo el más reciente
     */
    public function up(): void
    {
        // Eliminar registros duplicados, manteniendo el más reciente (por created_at)
        DB::statement(
            "DELETE FROM asistencias a WHERE id NOT IN (
                SELECT id FROM (
                    SELECT MAX(id) as id
                    FROM asistencias
                    GROUP BY curso_id, estudiante_id, fecha
                ) as latest
            )"
        );

        Schema::table('asistencias', function (Blueprint $table) {
            // Restaurar la restricción UNIQUE
            // (Solo UNA asistencia por: curso, estudiante y fecha)
            $table->unique(['curso_id', 'estudiante_id', 'fecha']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('asistencias', function (Blueprint $table) {
            $table->dropUnique(['curso_id', 'estudiante_id', 'fecha']);
        });
    }
};
