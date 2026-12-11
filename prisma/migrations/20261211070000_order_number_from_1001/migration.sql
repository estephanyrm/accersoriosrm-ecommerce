-- Los números de pedido visibles empiezan en 1001 (RM-1001)
SELECT setval(pg_get_serial_sequence('"Order"', 'number'), GREATEST(1000, (SELECT COALESCE(MAX("number"), 0) FROM "Order")));
