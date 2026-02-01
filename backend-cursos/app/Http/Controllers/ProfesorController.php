<?php

namespace App\Http\Controllers;

use App\Models\Profesor;
use Illuminate\Http\Request;

class ProfesorController extends Controller
{
    public function index()
    {
        return Profesor::all();
    }

    public function store(Request $request)
    {
        return Profesor::create($request->all());
    }

    public function show(Profesor $profesor)
    {
        return $profesor->load('cursos');
    }

    public function update(Request $request, Profesor $profesor)
    {
        $profesor->update($request->all());
        return $profesor;
    }

    public function destroy(Profesor $profesor)
    {
        $profesor->delete();
        return response()->noContent();
    }
}
