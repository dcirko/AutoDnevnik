<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Rules\PasswordBytes;
use Illuminate\Foundation\Http\FormRequest;

final class PasswordChangeRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'current_password' => ['bail', 'required', 'string', new PasswordBytes()],
            'password' => RegistrationRequest::newPasswordRules(),
        ];
    }

    public function messages(): array
    {
        return [
            'current_password.required' => 'Unesi trenutačnu lozinku.',
            'current_password.string' => 'Trenutačna lozinka mora biti tekst.',
        ] + RegistrationRequest::accountMessages();
    }
}
