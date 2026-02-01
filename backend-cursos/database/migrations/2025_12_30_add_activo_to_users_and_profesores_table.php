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
        // Agregar campo activo a tabla users
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'activo')) {
                $table->boolean('activo')->default(true)->after('perfil_completado');
            }
        });

        // Agregar campo activo a tabla profesores
        Schema::table('profesores', function (Blueprint $table) {
            if (!Schema::hasColumn('profesores', 'activo')) {
                $table->boolean('activo')->default(true)->after('telefono');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'activo')) {
                $table->dropColumn('activo');
            }
        });

        Schema::table('profesores', function (Blueprint $table) {
            if (Schema::hasColumn('profesores', 'activo')) {
                $table->dropColumn('activo');
            }
        });
    }
};
