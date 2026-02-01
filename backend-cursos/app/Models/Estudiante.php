<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Estudiante extends Model
{
    use HasFactory;

    protected $fillable = [
        'nombre',
        'apellidos',
        'cedula',
        'correo',
        'telefono',
        'fecha_nacimiento',
        'sexo',
        'nacionalidad',
        'tipo_documento',
        'canton',
        'parroquia',
        'barrio',
        'direccion'
    ];

    protected $casts = [
        'fecha_nacimiento' => 'date',
    ];

    public function cursos()
    {
        return $this->belongsToMany(Curso::class, 'inscripciones')
                    ->withPivot('fecha_inscripcion')
                    ->withTimestamps();
    }

    public function asistencias()
    {
        return $this->hasMany(Asistencia::class);
    }
}
