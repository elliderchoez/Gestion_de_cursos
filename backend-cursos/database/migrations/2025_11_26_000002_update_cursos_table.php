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
        // Actualizar la tabla cursos para usar users en lugar de profesores
        Schema::table('cursos', function (Blueprint $table) {
            // Verificar si la columna profesor_id existe y es de profesores
            // Si es así, necesitamos recrearla apuntando a users
            
            // Primero, eliminar la restricción de clave foránea existente
            if (Schema::hasColumn('cursos', 'profesor_id')) {
                try {
                    $table->dropForeign(['profesor_id']);
                } catch (\Exception $e) {
                    // La restricción puede no existir
                }
            }
        });

        // Ahora recrear con la restricción correcta
        Schema::table('cursos', function (Blueprint $table) {
            if (Schema::hasColumn('cursos', 'profesor_id')) {
                // Cambiar la restricción de clave foránea a apuntar a users
                $table->foreign('profesor_id')
                    ->references('id')
                    ->on('users')
                    ->onDelete('cascade');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cursos', function (Blueprint $table) {
            try {
                $table->dropForeign(['profesor_id']);
            } catch (\Exception $e) {
                // La restricción puede no existir
            }
        });
    }
};
