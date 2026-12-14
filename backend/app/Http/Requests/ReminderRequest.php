<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class ReminderRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:150'],
            'due_on' => ['bail', 'nullable', 'required_without:due_odometer_km', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
            'due_odometer_km' => ['nullable', 'integer:strict', 'between:0,4294967295'],
            'completed' => ['required', 'boolean:strict'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.*' => 'Unesi naziv do 150 znakova.',
            'due_on.required_without' => 'Unesi datum ili kilometražu.',
            'due_on.*' => 'Unesi valjan datum.',
            'due_odometer_km.*' => 'Unesi cijeli broj od 0 do 4294967295 km.',
            'completed.*' => 'Odaberi je li podsjetnik dovršen.',
            'note.*' => 'Napomena može imati do 500 znakova.',
        ];
    }
}
