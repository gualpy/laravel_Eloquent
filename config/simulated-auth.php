<?php

declare(strict_types=1);

return [
    'credentials' => [
        'admin' => [
            'email' => 'admin@example.com',
            'password' => 'admin123',
        ],
        'client' => [
            'email' => 'client@example.com',
            'password' => 'client123',
        ],
    ],
    'tokens' => [
        'admin-token' => [
            'id' => 1,
            'role' => 'admin',
            'email' => 'admin@example.com',
        ],
        'client-token' => [
            'id' => 2,
            'role' => 'client',
            'email' => 'client@example.com',
        ],
    ],
];
