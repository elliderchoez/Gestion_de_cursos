<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreEstudianteRequest extends FormRequest
{

    //Determina si el usuario está autorizado para hacer esta petición.

    public function authorize(): bool
    {
        return true;
    }


    //Reglas de validación para crear un estudiante.

    public function rules(): array
    {
        return [
            'nombre'   => ['required', 'string', 'max:255'],
            'correo'   => ['nullable', 'email', 'unique:estudiantes,correo'],
            'cedula'   => ['required', 'regex:/^\d{10}$/', 'unique:estudiantes,cedula'],
            'telefono' => ['nullable', 'regex:/^\d{10}$/'],
            'fecha_nacimiento' => ['nullable', 'date'],
        ];
    }


    // Mensajes personalizados de validación.

    public function messages(): array
    {
        return [
            'cedula.required' => 'La cédula es requerida',
            'cedula.regex' => 'La cédula debe ser exactamente 10 dígitos numéricos',
            'cedula.unique' => 'Esta cédula ya está registrada',
            'telefono.regex' => 'El teléfono debe ser exactamente 10 dígitos numéricos',
            'nombre.required' => 'El nombre es requerido',
        ];
    }
}
