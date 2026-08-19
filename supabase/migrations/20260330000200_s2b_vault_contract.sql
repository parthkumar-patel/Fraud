BEGIN;

ALTER TABLE public.pack_vault
  ADD COLUMN IF NOT EXISTS asset_type text,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.pack_vault
SET asset_type = CASE
  WHEN proof_id IS NOT NULL THEN 'proof'
  ELSE 'image'
END
WHERE asset_type IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'pack_vault_asset_type_check'
  ) THEN
    ALTER TABLE public.pack_vault
      ADD CONSTRAINT pack_vault_asset_type_check
      CHECK (asset_type IN ('proof', 'image', 'pdf', 'link', 'strava', 'text'));
  END IF;
END $$;

ALTER TABLE public.pack_vault
  ALTER COLUMN asset_type SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pack_vault_challenge_pin_created
  ON public.pack_vault(challenge_id, is_pinned DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pack_vault_challenge_asset_type_created
  ON public.pack_vault(challenge_id, asset_type, created_at DESC);

DROP POLICY IF EXISTS "vault_insert" ON public.pack_vault;
CREATE POLICY "vault_insert" ON public.pack_vault FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.challenge_members cm
      WHERE cm.challenge_id = challenge_id
        AND cm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "vault_update_admin" ON public.pack_vault;
CREATE POLICY "vault_update_admin" ON public.pack_vault FOR UPDATE
  USING (
    EXISTS (
      SELECT 1
      FROM public.challenge_members cm
      WHERE cm.challenge_id = challenge_id
        AND cm.user_id = auth.uid()
        AND cm.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.challenge_members cm
      WHERE cm.challenge_id = challenge_id
        AND cm.user_id = auth.uid()
        AND cm.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "vault_delete_owner_or_admin" ON public.pack_vault;
CREATE POLICY "vault_delete_owner_or_admin" ON public.pack_vault FOR DELETE
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.challenge_members cm
      WHERE cm.challenge_id = challenge_id
        AND cm.user_id = auth.uid()
        AND cm.role = 'admin'
    )
  );

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'pack-vault',
  'pack-vault',
  false,
  26214400,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'application/pdf'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "pack_vault_upload_member" ON storage.objects;
CREATE POLICY "pack_vault_upload_member" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'pack-vault'
    AND array_length(storage.foldername(name), 1) >= 3
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND EXISTS (
      SELECT 1
      FROM public.challenge_members cm
      WHERE cm.challenge_id::text = (storage.foldername(name))[1]
        AND cm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "pack_vault_select_member" ON storage.objects;
CREATE POLICY "pack_vault_select_member" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'pack-vault'
    AND array_length(storage.foldername(name), 1) >= 3
    AND EXISTS (
      SELECT 1
      FROM public.challenge_members cm
      WHERE cm.challenge_id::text = (storage.foldername(name))[1]
        AND cm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "pack_vault_delete_owner_or_admin" ON storage.objects;
CREATE POLICY "pack_vault_delete_owner_or_admin" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'pack-vault'
    AND array_length(storage.foldername(name), 1) >= 3
    AND (
      (storage.foldername(name))[2] = auth.uid()::text
      OR EXISTS (
        SELECT 1
        FROM public.challenge_members cm
        WHERE cm.challenge_id::text = (storage.foldername(name))[1]
          AND cm.user_id = auth.uid()
          AND cm.role = 'admin'
      )
    )
  );

COMMIT;
