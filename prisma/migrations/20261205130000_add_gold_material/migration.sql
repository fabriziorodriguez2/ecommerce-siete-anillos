-- Expand-only: agrega el material "Oro". No modifica filas existentes.
ALTER TYPE "product_material" ADD VALUE IF NOT EXISTS 'GOLD' AFTER 'SILVER_950';
