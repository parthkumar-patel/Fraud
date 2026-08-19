import { useCallback, useEffect, useMemo } from 'react';
import { Linking } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { PACK_VAULT_WITH_USER_SELECT, type PackVaultWithUser } from '@/lib/challengeData';
import { queryKeys } from '@/lib/queryKeys';
import {
  formatVaultRelativeTime,
  getVaultAssetLabel,
  getVaultAssetOpenKind,
  getVaultDisplayTitle,
  getVaultExternalPreviewSummary,
  getVaultExternalProvider,
  getVaultExternalProviderLabel,
  getVaultExternalThumbnailUrl,
  isAbsoluteHttpUrl,
  normalizeVaultAssetType,
  PACK_VAULT_BUCKET,
  PACK_VAULT_SIGNED_URL_TTL_SECONDS,
  readVaultAssetMetadata,
  resolveVaultSourceProvider,
  resolveVaultStorageBucket,
  type VaultExternalProvider,
  type VaultSourceProvider,
  type VaultAssetType,
} from '@/lib/vault';

export interface VaultAsset {
  id: string;
  challengeId: string;
  userId: string;
  proofId: string | null;
  assetType: VaultAssetType;
  title: string;
  caption: string | null;
  isPinned: boolean;
  uploaderLabel: string;
  relativeTime: string;
  createdAt: string | null;
  openKind: 'image' | 'document' | 'link';
  assetLabel: string;
  mediaPath: string;
  thumbnailPath: string | null;
  displayUrl: string | null;
  displayThumbnailUrl: string | null;
  externalUrl: string | null;
  sourceProvider: VaultSourceProvider;
  storageBucket: string | null;
  externalProvider: VaultExternalProvider;
  externalProviderLabel: string | null;
  previewSummary: string | null;
  hydrationError: string | null;
  metadata: ReturnType<typeof readVaultAssetMetadata>;
}

function isMissingColumnError(error: unknown, columnName: string) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === '42703' && candidate.message?.includes(columnName) === true;
}

function getUploaderLabel(asset: PackVaultWithUser) {
  return asset.users?.display_name?.trim() || asset.users?.username?.trim() || 'Pack member';
}

async function signVaultPath(path: string | null | undefined, bucket: string) {
  if (!path) return null;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, PACK_VAULT_SIGNED_URL_TTL_SECONDS);

  if (error) {
    throw new Error(error.message);
  }

  return data.signedUrl;
}

async function resolveSignedAssetUrl(
  path: string | null | undefined,
  bucket: string | null,
): Promise<{ url: string | null; error: string | null }> {
  if (!path) {
    return { url: null, error: null };
  }

  if (!bucket) {
    return { url: null, error: 'This asset is missing its storage bucket.' };
  }

  try {
    return {
      url: await signVaultPath(path, bucket),
      error: null,
    };
  } catch (error) {
    return {
      url: null,
      error: error instanceof Error ? error.message : 'Signed Vault access could not be created.',
    };
  }
}

async function normalizeVaultAsset(asset: PackVaultWithUser): Promise<VaultAsset> {
  const metadata = readVaultAssetMetadata(asset.metadata);
  const legacyAssetType =
    asset.proof_id || asset.media_type === 'video'
      ? 'proof'
      : asset.media_type === 'photo'
        ? 'image'
        : 'image';
  const assetType = normalizeVaultAssetType(asset.asset_type ?? legacyAssetType);
  const sourceProvider = resolveVaultSourceProvider({
    assetType,
    proofId: asset.proof_id,
    mediaUrl: asset.media_url,
    metadata,
  });
  const storageBucket = resolveVaultStorageBucket({
    assetType,
    proofId: asset.proof_id,
    mediaUrl: asset.media_url,
    metadata,
  });
  const mediaPath = asset.media_url;
  const mediaLooksExternal = isAbsoluteHttpUrl(mediaPath);
  const isStoredAsset =
    !mediaLooksExternal &&
    (sourceProvider === 'upload' || sourceProvider === 'proof' || sourceProvider === 'wrapped');
  const externalHost =
    metadata.external_host ??
    (mediaLooksExternal ? new URL(mediaPath).hostname.toLowerCase() : undefined);
  const externalProvider = getVaultExternalProvider(externalHost);
  const externalProviderLabel = externalProvider
    ? getVaultExternalProviderLabel(externalProvider, externalHost)
    : null;
  const thumbnailPath =
    asset.media_thumbnail_url ??
    (assetType === 'image' || assetType === 'proof' ? mediaPath : null);
  const { url: displayUrl, error: mediaHydrationError } = isStoredAsset
    ? await resolveSignedAssetUrl(mediaPath, storageBucket)
    : { url: mediaPath, error: null };
  const { url: signedThumbnailUrl, error: thumbnailHydrationError } = isStoredAsset
    ? await resolveSignedAssetUrl(thumbnailPath, storageBucket)
    : { url: null, error: null };
  const displayThumbnailUrl =
    signedThumbnailUrl ??
    asset.media_thumbnail_url ??
    getVaultExternalThumbnailUrl(mediaPath, externalProvider);
  const hydrationError = mediaHydrationError ?? thumbnailHydrationError ?? null;

  return {
    id: asset.id,
    challengeId: asset.challenge_id,
    userId: asset.user_id,
    proofId: asset.proof_id,
    assetType,
    title: getVaultDisplayTitle({
      title: asset.title,
      caption: asset.caption,
      metadata,
    }),
    caption: asset.caption,
    isPinned: !!asset.is_pinned,
    uploaderLabel: getUploaderLabel(asset),
    relativeTime: formatVaultRelativeTime(asset.created_at),
    createdAt: asset.created_at,
    openKind: getVaultAssetOpenKind(assetType),
    assetLabel:
      assetType === 'link' &&
      externalProvider &&
      externalProvider !== 'generic' &&
      externalProviderLabel
        ? externalProviderLabel
        : getVaultAssetLabel(assetType),
    mediaPath,
    thumbnailPath,
    displayUrl,
    displayThumbnailUrl,
    externalUrl: isStoredAsset ? null : asset.media_url,
    sourceProvider,
    storageBucket: isStoredAsset ? storageBucket : null,
    externalProvider,
    externalProviderLabel,
    previewSummary: getVaultExternalPreviewSummary(externalProvider),
    hydrationError,
    metadata,
  };
}

export function useHubVault(challengeId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery<VaultAsset[]>({
    queryKey: queryKeys.hubVault(challengeId),
    enabled: !!challengeId,
    staleTime: 0,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!challengeId) return [];

      const primaryRes = await supabase
        .from('pack_vault')
        .select(PACK_VAULT_WITH_USER_SELECT)
        .eq('challenge_id', challengeId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      let rows: PackVaultWithUser[] = [];

      if (primaryRes.error) {
        const missingNewVaultColumns =
          isMissingColumnError(primaryRes.error, 'asset_type') ||
          isMissingColumnError(primaryRes.error, 'is_pinned') ||
          isMissingColumnError(primaryRes.error, 'metadata') ||
          isMissingColumnError(primaryRes.error, 'title');

        if (!missingNewVaultColumns) {
          throw primaryRes.error;
        }

        const legacyRes = await supabase
          .from('pack_vault')
          .select(
            'id, challenge_id, user_id, proof_id, media_url, media_thumbnail_url, media_type, caption, created_at, users(id, username, display_name, avatar_url)',
          )
          .eq('challenge_id', challengeId)
          .order('created_at', { ascending: false });

        if (legacyRes.error) {
          throw legacyRes.error;
        }

        rows = (legacyRes.data ?? []) as unknown as PackVaultWithUser[];
      } else {
        rows = (primaryRes.data ?? []) as unknown as PackVaultWithUser[];
      }

      return Promise.all(rows.map((asset) => normalizeVaultAsset(asset)));
    },
  });

  useEffect(() => {
    if (!challengeId) return;

    const channel = supabase
      .channel(`hubVault:${challengeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pack_vault',
          filter: `challenge_id=eq.${challengeId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.hubVault(challengeId) });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [challengeId, queryClient]);

  const openAsset = useCallback(async (asset: VaultAsset) => {
    const isStoredAsset =
      asset.sourceProvider === 'upload' ||
      asset.sourceProvider === 'proof' ||
      asset.sourceProvider === 'wrapped';

    const resolvedUrl = isStoredAsset
      ? await signVaultPath(asset.mediaPath, asset.storageBucket ?? PACK_VAULT_BUCKET)
      : (asset.externalUrl ?? asset.displayUrl);

    if (!resolvedUrl) {
      throw new Error('This vault asset is missing an openable URL.');
    }

    const supported = await Linking.canOpenURL(resolvedUrl);
    if (!supported) {
      throw new Error('This asset cannot be opened on this device.');
    }

    await Linking.openURL(resolvedUrl);
  }, []);

  const featuredAsset = useMemo(
    () => (query.data ?? []).find((asset) => asset.isPinned) ?? null,
    [query.data],
  );
  const gridAssets = useMemo(
    () => (query.data ?? []).filter((asset) => !asset.isPinned),
    [query.data],
  );
  const recentActivity = useMemo(() => (query.data ?? []).slice(0, 3), [query.data]);

  return {
    ...query,
    assets: query.data ?? [],
    featuredAsset,
    gridAssets,
    recentActivity,
    assetCount: query.data?.length ?? 0,
    openAsset,
  };
}
