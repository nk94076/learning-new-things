-- Rule configuration is for inspecting and labeling consented analytics events.
-- It NEVER changes HTTP responses or redirects visitors.
CREATE TABLE IF NOT EXISTS domain_filter_configs(
  domain_id uuid PRIMARY KEY REFERENCES domains(id) ON DELETE CASCADE,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS domain_filter_templates(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id uuid NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
  label text NOT NULL,
  config jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(domain_id,label)
);
