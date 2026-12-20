-- Saved QR codes, one row per design, owned by a Neon Auth user.
CREATE TABLE IF NOT EXISTS qr_codes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     text NOT NULL,
  name        text NOT NULL,
  content     jsonb NOT NULL, -- what the QR holds (link, wifi, contact form fields)
  options     jsonb NOT NULL, -- full design, renders with buildQrSvg()
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS qr_codes_user_updated_idx ON qr_codes (user_id, updated_at DESC);
