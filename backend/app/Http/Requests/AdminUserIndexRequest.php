<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class AdminUserIndexRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:254'],
            'role' => ['sometimes', 'required', 'string', 'in:user,editor,admin'],
            'is_active' => ['sometimes', 'required', 'boolean'],
            'sort' => ['sometimes', 'required', 'string', 'in:name_asc,name_desc,newest,oldest'],
            'page' => ['sometimes', 'required', 'integer', 'between:1,2147483647'],
        ];
    }

    public function messages(): array
    {
        return [
            'q.string' => 'Unesi tekst za pretragu.',
            'q.max' => 'Pretraga može sadržavati najviše 254 znaka.',
            'role' => 'Odaberi valjanu ulogu.',
            'is_active' => 'Odaberi valjan status računa.',
            'sort' => 'Odaberi valjan redoslijed.',
            'page' => 'Unesi valjan broj stranice.',
        ];
    }
}
