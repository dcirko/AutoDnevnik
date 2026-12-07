<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class AdminUserRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function rules(): array
    {
        return [
            'role' => ['required_without:is_active', 'string', Rule::in(['user', 'editor', 'admin'])],
            'is_active' => ['required_without:role', 'boolean:strict'],
        ];
    }

    public function messages(): array
    {
        return [
            'required_without' => 'Zadaj barem ulogu ili aktivnost računa.',
            'role.in' => 'Odaberi valjanu ulogu.',
            'role.string' => 'Odaberi valjanu ulogu.',
            'is_active.boolean' => 'Zadaj je li račun aktivan.',
        ];
    }
}
