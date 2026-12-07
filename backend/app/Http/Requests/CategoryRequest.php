<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Services\Categories;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class CategoryRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function rules(): array
    {
        return [
            'name' => ['bail', 'required', 'string', 'max:100', Rule::unique('categories')->ignore($this->route('category'))],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Unesi naziv kategorije.',
            'name.string' => 'Naziv kategorije mora biti tekst.',
            'name.max' => 'Naziv kategorije može imati najviše 100 znakova.',
            'name.unique' => Categories::NAME_TAKEN,
        ];
    }
}
