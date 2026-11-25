<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class ProfileRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['bail', 'required', 'string', 'max:100'],
            'email' => [
                'bail', 'required', 'string', 'max:254', 'email',
                Rule::unique('users', 'email')->ignore($this->user()->getKey()),
            ],
        ];
    }

    public function messages(): array
    {
        return RegistrationRequest::accountMessages();
    }
}
