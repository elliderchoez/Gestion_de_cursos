<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Carbon\Carbon;

class Curso extends Model
{
    use HasFactory;

    protected $table = 'cursos';

    protected $fillable = [
        'nombre',
        'descripcion',
        'duracion_horas',
        'profesor_id',
        'fecha_inicio',
        'fecha_fin',
        'estado',
    ];

    protected $casts = [
        'duracion_horas' => 'integer',
        'fecha_inicio' => 'datetime',
        'fecha_fin' => 'datetime',
    ];


    //Relación: Un curso pertenece a un profesor (usuario con rol=profesor)

    public function profesor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profesor_id');
    }


    //Relación: Un curso tiene muchos horarios

    public function horarios(): HasMany
    {
        return $this->hasMany(Horario::class, 'curso_id');
    }

    //Relación: Un curso tiene muchas inscripciones

    public function inscripciones(): HasMany
    {
        return $this->hasMany(Inscripcion::class, 'curso_id');
    }


    //Obtener solo cursos activos

    public function scopeActivos($query)
    {
        return $query->where('estado', 'activo');
    }


    //Obtener solo cursos terminados

    public function scopeTerminados($query)
    {
        return $query->where('estado', 'terminado');
    }


    // Obtener solo cursos archivados

    public function scopeArchivados($query)
    {
        return $query->where('estado', 'archivado');
    }


    //Verificar si el curso ha terminado

    public function hasTerminado(): bool
    {
        return $this->estado === 'terminado' ||
               (isset($this->fecha_fin) && Carbon::parse($this->fecha_fin)->isPast());
    }


    //Actualizar estado automáticamente si ha terminado

    public function actualizarEstadoSiTerminado(): void
    {
        if ($this->hasTerminado() && $this->estado !== 'terminado') {
            $this->update(['estado' => 'terminado']);
        }
    }


    //Calcular la fecha de fin basada en duración en horas

    public static function calcularFechaFin($fecha_inicio, $duracion_horas): Carbon
    {
        return Carbon::parse($fecha_inicio)->addHours($duracion_horas);
    }
}
