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
        Schema::table('estudiantes', function (Blueprint $table) {
            // Agregar campos faltantes
            $table->string('apellidos')->nullable()->after('nombre');
            $table->string('email')->nullable()->after('correo'); // Agregar email (además de correo existente)
            $table->string('sexo')->nullable()->after('fecha_nacimiento');
            $table->string('nacionalidad')->nullable()->after('sexo');
            $table->string('tipo_documento')->nullable()->after('nacionalidad'); // cédula o RUC
            $table->string('canton')->nullable()->after('telefono');
            $table->string('parroquia')->nullable()->after('canton');
            $table->string('barrio')->nullable()->after('parroquia');
            $table->text('direccion')->nullable()->after('barrio');

            // Agregar columnas para contraseña encriptada si es necesario
            $table->string('password')->nullable()->after('direccion');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('estudiantes', function (Blueprint $table) {
            $table->dropColumn([
                'apellidos',
                'sexo',
                'nacionalidad',
                'tipo_documento',
                'canton',
                'parroquia',
                'barrio',
                'direccion',
                'password'
            ]);
        });
    }
};
