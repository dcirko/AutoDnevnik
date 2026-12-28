<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Rules\PasswordBytes;
use Illuminate\Foundation\Http\FormRequest;

final class RegistrationRequest extends FormRequest
{
    public const EMAIL_TAKEN = 'Račun s tom e-mail adresom već postoji.';

    public function rules(): array
    {
        return [
            'name' => ['bail', 'required', 'string', 'max:100'],
            'email' => ['bail', 'required', 'string', 'max:254', 'email', 'unique:users,email'],
            'password' => self::newPasswordRules(),
        ];
    }

    public static function newPasswordRules(): array
    {
        return [
            'bail', 'required', 'string', 'min:12', new PasswordBytes(),
            'regex:/^(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\p{Nd})(?=.*[\p{P}\p{S}])/su',
            'confirmed',
        ];
    }

    public function messages(): array
    {
        return self::accountMessages();
    }

    public static function accountMessages(): array
    {
        return [
            'name.required' => 'Unesi ime.',
            'name.string' => 'Ime mora biti tekst.',
            'name.max' => 'Ime može imati najviše 100 znakova.',
            'email.required' => 'Unesi e-mail adresu.',
            'email.string' => 'E-mail adresa mora biti tekst.',
            'email.max' => 'E-mail adresa može imati najviše 254 znaka.',
            'email.email' => 'Unesi ispravnu e-mail adresu.',
            'email.unique' => self::EMAIL_TAKEN,
            'password.required' => 'Unesi lozinku.',
            'password.string' => 'Lozinka mora biti tekst.',
            'password.min' => 'Lozinka mora imati najmanje 12 znakova.',
            'password.regex' => 'Dodaj veliko i malo slovo, znamenku i poseban znak.',
            'password.confirmed' => 'Lozinka i potvrda moraju se podudarati.',
        ];
    }
}
