-- A CHECK passes when its expression is NULL, so a paid prompt with no price
-- slipped through `price_minor > 0`. Test for NULL explicitly.
ALTER TABLE "prompt" DROP CONSTRAINT "prompt_price_matches_access";
ALTER TABLE "prompt" ADD CONSTRAINT "prompt_price_matches_access" CHECK (
    ("access" = 'free' AND "price_minor" IS NULL AND "currency" IS NULL)
    OR ("access" = 'paid' AND "price_minor" IS NOT NULL AND "price_minor" > 0
        AND "currency" IS NOT NULL AND "currency" ~ '^[A-Z]{3}$')
);
