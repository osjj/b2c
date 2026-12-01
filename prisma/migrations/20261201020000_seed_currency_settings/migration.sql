INSERT INTO "settings" ("id", "key", "value", "updatedAt")
VALUES (
    'currency_settings',
    'currency_settings',
    '{"baseCurrency":"USD","rates":{"USD":1,"EUR":0.92},"roundingDecimals":2}'::jsonb,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;
