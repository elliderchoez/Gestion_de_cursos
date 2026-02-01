<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Deshabilitar foreign keys temporalmente
        DB::statement('SET CONSTRAINTS ALL DEFERRED');

        // Crear tabla temporal con columnas en el orden correcto
        Schema::create('estudiantes_temp', function (Blueprint $table) {
            $table->id();

            // 1. Información Personal
            $table->string('nombre');
            $table->string('apellidos')->nullable();
            $table->string('sexo')->nullable();
            $table->date('fecha_nacimiento')->nullable();
            $table->string('nacionalidad')->nullable();

            // 2. Documentación
            $table->string('tipo_documento')->nullable();
            $table->string('cedula')->unique();

            // 3. Contacto
            $table->string('correo')->nullable();
            $table->string('telefono')->nullable();

            // 4. Ubicación
            $table->string('canton')->nullable();
            $table->string('parroquia')->nullable();
            $table->string('barrio')->nullable();
            $table->text('direccion')->nullable();

            $table->timestamps();
        });

        // Copiar datos de la tabla original a la temporal
        DB::statement('INSERT INTO estudiantes_temp
            (id, nombre, apellidos, sexo, fecha_nacimiento, nacionalidad, tipo_documento, cedula, correo, telefono, canton, parroquia, barrio, direccion, created_at, updated_at)
            SELECT id, nombre, apellidos, sexo, fecha_nacimiento, nacionalidad, tipo_documento, cedula, correo, telefono, canton, parroquia, barrio, direccion, created_at, updated_at
            FROM estudiantes');

        // Eliminar tabla original (CASCADE para eliminar dependencias)
        DB::statement('DROP TABLE IF EXISTS estudiantes CASCADE');

        // Renombrar tabla temporal como la original
        DB::statement('ALTER TABLE estudiantes_temp RENAME TO estudiantes');

        // Recriar las foreign keys
        Schema::table('inscripciones', function (Blueprint $table) {
            $table->foreign('estudiante_id')->references('id')->on('estudiantes')->onDelete('cascade');
        });

        Schema::table('asistencias', function (Blueprint $table) {
            $table->foreign('estudiante_id')->references('id')->on('estudiantes')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Revertir no es práctico, pero dejamos la estructura como está
        // En caso de necesidad, se puede restaurar desde un backup
    }
};
