<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        // Crear usuario admin
        User::factory()->create([
            'name' => 'Admin User',
            'email' => 'admin@example.com',
            'rol' => 'admin',
        ]);

        // Crear usuario profesor
        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'rol' => 'profesor',
        ]);
    }
}
