<?php

declare(strict_types=1);

return [
    'fuel_prices' => [
        'ca_bundle' => env('FUEL_CA_BUNDLE', env('HAC_CA_BUNDLE')),
    ],
    'hac' => [
        'token' => env('HAC_TOKEN'),
        'ca_bundle' => env('HAC_CA_BUNDLE'),
    ],
];
