<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Vehicle;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class VehicleRequest extends FormRequest
{
    public const VIN_TAKEN = 'Vozilo s tim VIN-om već je u tvojoj evidenciji.';

    public function validationData(): array
    {
        return $this->json()->all();
    }

    protected function prepareForValidation(): void
    {
        $vin = $this->json('vin');
        if (is_string($vin)) {
            $this->json()->set('vin', strtoupper($vin));
        }
    }

    public function rules(): array
    {
        $required = $this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required'];
        $maximumYear = min(2100, now('Europe/Zagreb')->year + 1);
        $uniqueVin = Rule::unique('vehicles')->where('owner_id', $this->user()->id);
        $vehicle = $this->route('vehicle');
        if ($vehicle instanceof Vehicle) {
            $uniqueVin->ignore($vehicle);
        }

        return [
            'name' => [...$required, 'string', 'max:100'],
            'make' => [...$required, 'string', 'max:80'],
            'model' => [...$required, 'string', 'max:100'],
            'model_year' => [...$required, 'integer', 'between:1886,' . $maximumYear],
            'energy_type' => [...$required, Rule::in(Vehicle::ENERGY_TYPES)],
            'initial_odometer_km' => [...$required, 'integer', 'between:0,4294967295'],
            'vin' => ['bail', 'nullable', 'string', 'regex:/\A[A-HJ-NPR-Z0-9]{17}\z/', $uniqueVin],
            'license_plate' => ['nullable', 'string', 'max:20'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Unesi vrijednost u ovo polje.',
            'string' => 'Unesi tekst.',
            'max' => 'Unesi najviše :max znakova.',
            'model_year.integer' => 'Unesi modelnu godinu kao cijeli broj.',
            'model_year.between' => 'Modelna godina mora biti između :min i :max.',
            'energy_type.in' => 'Odaberi benzin, dizel ili električni pogon.',
            'initial_odometer_km.integer' => 'Unesi kilometražu kao cijeli broj.',
            'initial_odometer_km.between' => 'Kilometraža mora biti između :min i :max km.',
            'vin.regex' => 'VIN mora imati 17 znamenki ili slova, bez I, O i Q.',
            'vin.unique' => self::VIN_TAKEN,
        ];
    }
}
