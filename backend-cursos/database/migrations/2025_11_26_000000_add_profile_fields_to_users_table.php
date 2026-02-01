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
        Schema::table('users', function (Blueprint $table) {
            $table->string('telefono')->nullable()->after('email');
            $table->string('especialidad')->nullable()->after('telefono');
            $table->text('biografia')->nullable()->after('especialidad');
            $table->string('url_foto')->nullable()->after('biografia');
            $table->boolean('perfil_completado')->default(false)->after('url_foto');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['telefono', 'especialidad', 'biografia', 'url_foto', 'perfil_completado']);
        });
    }
};
