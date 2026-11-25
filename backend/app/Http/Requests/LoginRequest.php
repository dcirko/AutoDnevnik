<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Rules\PasswordBytes;
use Illuminate\Foundation\Http\FormRequest;

final class LoginRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['bail', 'required', 'string', 'max:254', 'email'],
            'password' => ['bail', 'required', 'string', new PasswordBytes()],
        ];
    }

    public function messages(): array
    {
        return RegistrationRequest::accountMessages();
    }
}
