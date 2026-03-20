-- Run this once in your Neon dashboard or psql to create tables

CREATE TABLE IF NOT EXISTS members (
  id              SERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  phone           TEXT,
  "joinDate"      TEXT,
  active          BOOLEAN DEFAULT true,
  "monthlyContrib" INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS loans (
  id              SERIAL PRIMARY KEY,
  "memberId"      INTEGER REFERENCES members(id),
  amount          NUMERIC,
  "interestRate"  NUMERIC,
  "startDate"     TEXT,
  status          TEXT,
  "emiAmount"     NUMERIC
);

CREATE TABLE IF NOT EXISTS contributions (
  id          SERIAL PRIMARY KEY,
  "memberId"  INTEGER REFERENCES members(id),
  amount      NUMERIC,
  date        TEXT,
  month       TEXT,
  status      TEXT
);