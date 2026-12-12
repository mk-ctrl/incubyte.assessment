-- Runs once, when the Postgres volume is first created.
-- tickets_dev is created by POSTGRES_DB; this adds the separate test database.
CREATE DATABASE tickets_test;
