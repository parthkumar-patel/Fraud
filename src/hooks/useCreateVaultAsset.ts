import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/store/authStore';
import type { Database } from '@/types/database';
import {
  buildVaultStoragePath,
  getExternalHost,
  isStravaHost,
  normalizeHttpsUrl,
  PACK_VAULT_BUCKET,
  sanitizeVaultFileName,
  validateVaultUpload,
  type VaultAssetMetadata,
  type VaultAssetType,
} from '@/lib/vault';

type PackVaultInsert = Database['public']['Tables']['pack_vault']['Insert'];
type PackMessageInsert = Database['public']['Tables']['pack_messages']['Insert'];

type CreateUploadVaultAssetInput = {
  mode: 'image' | 'pdf';
  localUri: string;
  fileName: string;
  fileSizeBytes: number | null;
  mimeType: string | null;
  title?: string | null;
  caption?: string | null;
};

type CreateLinkVaultAssetInput = {
  mode: 'link' | 'strava';
  url: string;
  title?: string | null;
  caption?: string | null;
};

export type CreateVaultAssetInput = CreateUploadVaultAssetInput | CreateLinkVaultAssetInput;

function getActorLabel(user: ReturnType<typeof useAuthStore.getState>['user']) {
  const displayName = user?.user_metadata?.['display_name'];
  if (typeof displayName === 'string' && displayName.trim()) return displayName.trim();

  const username = user?.user_metadata?.['username'];
  if (typeof username === 'string' && username.trim()) return username.trim();

  const emailPrefix = user?.email?.split('@')[0]?.trim();
  if (emailPrefix) return emailPrefix;

  return 'A pack member';
}

async function uploadLocalFile(localUri: string, storagePath: string, contentType: string | null) {
  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from(PACK_VAULT_BUCKET)
    .upload(storagePath, arrayBuffer, {
      contentType: contentType ?? undefined,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }
}

async function bestEffortRemoveStorageObject(path: string | null) {
  if (!path) return;

  await supabase.storage
    .from(PACK_VAULT_BUCKET)
    .remove([path])
    .catch(() => {});
}

export function useCreateVaultAsset(challengeId: string | null) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  return useMutation<void, Error, CreateVaultAssetInput>({
    mutationFn: async (input) => {
      if (!challengeId) {
        throw new Error('Vault assets require a challenge ID.');
      }

      if (!user?.id) {
        throw new Error('You must be signed in to add pack vault assets.');
      }

      const assetId = Crypto.randomUUID();
      const trimmedTitle = input.title?.trim() || null;
      const trimmedCaption = input.caption?.trim() || null;
      const actorLabel = getActorLabel(user);

      let storagePath: string | null = null;
      let thumbnailPath: string | null = null;
      let assetType: VaultAssetType;
      let mediaUrl: string;
      let mediaType: string | null = null;
      let metadata: VaultAssetMetadata;

      if (input.mode === 'image' || input.mode === 'pdf') {
        assetType = input.mode === 'image' ? 'image' : 'pdf';
        validateVaultUpload({
          fileName: input.fileName,
          fileSizeBytes: input.fileSizeBytes,
          mimeType: input.mimeType,
          assetType,
        });

        const safeFileName = sanitizeVaultFileName(input.fileName);
        storagePath = buildVaultStoragePath({
          challengeId,
          userId: user.id,
          assetId,
          fileName: safeFileName,
        });
        thumbnailPath = input.mode === 'image' ? storagePath : null;
        mediaType = input.mode === 'image' ? 'photo' : null;
        mediaUrl = storagePath;
        metadata = {
          source_provider: 'upload',
          file_name: input.fileName,
          mime_type: input.mimeType ?? undefined,
          file_size_bytes: input.fileSizeBytes ?? undefined,
          storage_bucket: PACK_VAULT_BUCKET,
        };

        await uploadLocalFile(input.localUri, storagePath, input.mimeType);
      } else {
        const linkInput = input as CreateLinkVaultAssetInput;
        const normalizedUrl = normalizeHttpsUrl(linkInput.url);
        const externalHost = normalizedUrl.hostname.toLowerCase();
        const resolvedAssetType =
          linkInput.mode === 'strava' || isStravaHost(externalHost) ? 'strava' : 'link';

        if (linkInput.mode === 'strava' && !isStravaHost(externalHost)) {
          throw new Error('Strava assets must use a Strava URL.');
        }

        assetType = resolvedAssetType;
        mediaUrl = normalizedUrl.toString();
        thumbnailPath = null;
        mediaType = null;
        metadata = {
          source_provider: resolvedAssetType === 'strava' ? 'strava' : 'link',
          external_host: getExternalHost(mediaUrl),
        };
      }

      const vaultInsert: PackVaultInsert = {
        id: assetId,
        challenge_id: challengeId,
        user_id: user.id,
        asset_type: assetType,
        title: trimmedTitle,
        caption: trimmedCaption,
        is_pinned: false,
        media_url: mediaUrl,
        media_thumbnail_url: thumbnailPath,
        media_type: mediaType,
        metadata: metadata as PackVaultInsert['metadata'],
      };

      try {
        const { error: assetError } = await supabase.from('pack_vault').insert(vaultInsert);

        if (assetError) {
          throw new Error(assetError.message);
        }
      } catch (error) {
        await bestEffortRemoveStorageObject(storagePath);
        throw error;
      }

      const resolvedTitle = trimmedTitle || metadata.file_name || 'Untitled asset';

      const { data: existingMessageData, error: existingMessageError } = await supabase
        .from('pack_messages')
        .select('id')
        .eq('challenge_id', challengeId)
        .eq('user_id', user.id)
        .eq('message_type', 'system')
        .contains('metadata', { vault_asset_id: assetId })
        .maybeSingle();

      if (existingMessageError) {
        throw new Error(existingMessageError.message);
      }

      if (!existingMessageData?.id) {
        const messageInsert: PackMessageInsert = {
          challenge_id: challengeId,
          user_id: user.id,
          content: `${actorLabel} added ${resolvedTitle} to the Vault.`,
          message_type: 'system',
          is_system_message: true,
          system_event_type: 'vault_asset_added',
          metadata: {
            vault_asset_id: assetId,
            asset_type: assetType,
            title: resolvedTitle,
          },
        };

        const { error: messageError } = await supabase.from('pack_messages').insert(messageInsert);

        if (messageError) {
          throw new Error(messageError.message);
        }
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.hubVault(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubVaultSignal(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hubChat(challengeId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.challengesList(user?.id) }),
      ]);
    },
  });
}
