<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Services\TollCatalog;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class TripRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function rules(): array
    {
        $text = ['required', 'string', 'max:150'];
        $positive = ['bail', 'required', 'string', 'regex:/^\d{1,7}(\.\d{1,3})?$/D', 'numeric', 'gt:0'];
        $amount = ['required', 'string', 'regex:/^\d{1,7}(\.\d{1,2})?$/D'];
        $unit = $this->route('vehicle')->energy_type === 'electricity' ? 'kWh' : 'l';
        $rules = [
            'name' => $text,
            'origin' => $text,
            'destination' => $text,
            'category' => ['sometimes', 'required', 'string', Rule::in(TollCatalog::CATEGORIES)],
            'unit' => ['required', 'string', Rule::in([$unit])],
            'consumption' => $positive,
            'unit_price_eur' => $positive,
            'extras' => ['present', 'list', 'max:50'],
            'extras.*' => ['required', 'array:description,amount_eur'],
            'extras.*.description' => $text,
            'extras.*.amount_eur' => $amount,
        ];
        if (!$this->routeIs('trips.estimate')) {
            $rules['quote'] = ['required', 'string', 'regex:/^[a-f0-9]{64}$/D'];
        }
        foreach (['outbound', 'return'] as $direction) {
            if ($direction === 'return' && !array_key_exists('return', $this->validationData())) {
                continue;
            }
            $rules[$direction] = ['required', 'array:km,tolls'];
            $rules["$direction.km"] = $positive;
            $rules["$direction.tolls"] = ['present', 'list', 'max:50'];
            $tolls = $this->json("$direction.tolls");
            if (!is_array($tolls) || !array_is_list($tolls) || count($tolls) > 50) {
                continue;
            }
            foreach ($tolls as $index => $toll) {
                $key = "$direction.tolls.$index";
                if (isset($toll['description']) || isset($toll['amount_eur'])) {
                    $rules[$key] = ['required', 'array:description,amount_eur'];
                    $rules["$key.description"] = $text;
                    $rules["$key.amount_eur"] = $amount;
                } else {
                    $rules[$key] = ['required', 'array:entry,exit,highway'];
                    $rules["$key.entry"] = $rules["$key.exit"] = ['required', 'string', 'max:100'];
                    $rules["$key.highway"] = ['required', 'string', 'max:30'];
                }
            }
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'name.*' => 'Unesi naziv plana do 150 znakova.',
            'origin.*' => 'Unesi polazište do 150 znakova.',
            'destination.*' => 'Unesi odredište do 150 znakova.',
            'category.*' => 'Odaberi skupinu vozila.',
            'unit.*' => 'Jedinica ne odgovara pogonu vozila.',
            'consumption.*' => 'Unesi pozitivnu potrošnju s najviše tri decimale.',
            'unit_price_eur.*' => 'Unesi pozitivnu cijenu energije s najviše tri decimale.',
            '*.km.*' => 'Unesi pozitivnu udaljenost s najviše tri decimale.',
            '*.amount_eur.*' => 'Unesi nenegativan iznos s najviše dvije decimale.',
            '*.description.*' => 'Unesi opis do 150 znakova.',
            '*.tolls.*' => 'Provjeri odabrane dionice i skupinu vozila.',
            'extras.*' => 'Provjeri dodatne stavke.',
            'quote.*' => 'Ponovno izračunaj putovanje.',
        ];
    }
}
