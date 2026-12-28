<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\VehicleRecordKind;
use App\Services\VehicleRecords;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class VehicleRecordRequest extends FormRequest
{
    public function authorize(VehicleRecords $records): bool
    {
        if ($this->isMethod('PATCH')) {
            $records->find($this->route('vehicle'), $this->route('kind'), $this->route('record'));
        }

        return true;
    }

    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function rules(): array
    {
        $presence = $this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required'];
        $odometer = ['integer:strict', 'between:0,4294967295'];

        return [
            'occurred_on' => ['bail', ...$presence, 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
            'amount_eur' => ['bail', ...$presence, 'string', 'regex:/\A[0-9]{1,10}(?:\.[0-9]{1,2})?\z/'],
            ...match ($this->route('kind')) {
                VehicleRecordKind::Services => [
                    'odometer_km' => [...$presence, ...$odometer],
                    'description' => [...$presence, 'string', 'max:16000'],
                    'workshop' => ['nullable', 'string', 'max:150'],
                ],
                VehicleRecordKind::Energy => [
                    'odometer_km' => [...$presence, ...$odometer],
                    'quantity' => ['bail', ...$presence, 'string', 'regex:/\A[0-9]{1,9}(?:\.[0-9]{1,3})?\z/', 'numeric', 'min:0.001'],
                    'fuel_grade' => ['nullable', 'string'],
                    'is_full_tank' => ['nullable', 'boolean:strict'],
                    'note' => ['nullable', 'string', 'max:500'],
                ],
                VehicleRecordKind::Expenses => [
                    'odometer_km' => ['nullable', ...$odometer],
                    'description' => [...$presence, 'string', 'max:500'],
                    'category' => [...$presence, Rule::in(VehicleRecordKind::EXPENSE_CATEGORIES)],
                ],
            },
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Unesi vrijednost u ovo polje.',
            'string' => 'Unesi tekst.',
            'max' => 'Unesi najviše :max znakova.',
            'occurred_on.date_format' => 'Unesi valjan kalendarski datum.',
            'occurred_on.after_or_equal' => 'Datum mora biti od godine 1000 nadalje.',
            'amount_eur.string' => 'Pošalji iznos kao decimalni niz.',
            'amount_eur.regex' => 'Unesi nenegativan iznos s najviše deset znamenki prije i dvije nakon decimalnog znaka.',
            'odometer_km.integer' => 'Unesi kilometražu kao cijeli broj.',
            'odometer_km.between' => 'Kilometraža mora biti između :min i :max km.',
            'quantity.string' => 'Pošalji količinu kao decimalni niz.',
            'quantity.regex' => 'Unesi količinu s najviše devet znamenki prije i tri nakon decimalnog znaka.',
            'quantity.min' => 'Količina mora biti veća od nule.',
            'is_full_tank.boolean' => 'Označi je li spremnik bio pun.',
            'category.in' => 'Odaberi ponuđenu kategoriju troška.',
        ];
    }
}
