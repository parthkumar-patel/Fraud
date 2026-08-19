import type { Json } from '@/types/database';

export const PACK_VAULT_BUCKET = 'pack-vault';
export const PROOF_MEDIA_BUCKET = 'proof-media';
export const PACK_VAULT_SIGNED_URL_TTL_SECONDS = 60 * 10;
export const PACK_VAULT_MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const PACK_VAULT_MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;

export type VaultAssetType = 'proof' | 'image' | 'pdf' | 'link' | 'strava' | 'text';
export type VaultSourceProvider = 'upload' | 'link' | 'strava' | 'proof' | 'wrapped';
export type VaultOpenKind = 'image' | 'document' | 'link';
export type VaultExternalProvider =
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'strava'
  | 'generic'
  | null;

export interface VaultAssetMetadata {
  source_provider?: VaultSourceProvider;
  file_name?: string;
  mime_type?: string;
  file_size_bytes?: number;
  storage_bucket?: string;
  external_host?: string;
}

export function readVaultAssetMetadata(value: Json | null | undefined): VaultAssetMetadata {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return value as unknown as VaultAssetMetadata;
}

export function normalizeVaultAssetType(value: string | null | undefined): VaultAssetType {
  switch (value) {
    case 'proof':
    case 'image':
    case 'pdf':
    case 'link':
    case 'strava':
    case 'text':
      return value;
    default:
      return 'image';
  }
}

export function isAbsoluteHttpUrl(value: string | null | undefined) {
  if (!value?.trim()) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function isVaultSourceProvider(value: string | undefined): value is VaultSourceProvider {
  return (
    value === 'upload' ||
    value === 'link' ||
    value === 'strava' ||
    value === 'proof' ||
    value === 'wrapped'
  );
}

export function resolveVaultSourceProvider(input: {
  assetType: VaultAssetType;
  proofId?: string | null;
  mediaUrl?: string | null;
  metadata?: VaultAssetMetadata;
}): VaultSourceProvider {
  const explicitProvider = input.metadata?.source_provider;
  if (isVaultSourceProvider(explicitProvider)) {
    return explicitProvider;
  }

  if (input.assetType === 'strava') return 'strava';
  if (input.assetType === 'proof' || input.proofId) return 'proof';
  if (input.assetType === 'link' || isAbsoluteHttpUrl(input.mediaUrl)) return 'link';

  return 'upload';
}

export function resolveVaultStorageBucket(input: {
  assetType: VaultAssetType;
  proofId?: string | null;
  mediaUrl?: string | null;
  metadata?: VaultAssetMetadata;
}) {
  if (input.metadata?.storage_bucket?.trim()) {
    return input.metadata.storage_bucket.trim();
  }

  const sourceProvider = resolveVaultSourceProvider(input);
  return sourceProvider === 'proof' ? PROOF_MEDIA_BUCKET : PACK_VAULT_BUCKET;
}

export function getVaultAssetOpenKind(assetType: VaultAssetType): VaultOpenKind {
  if (assetType === 'image' || assetType === 'proof') return 'image';
  if (assetType === 'pdf' || assetType === 'text') return 'document';
  return 'link';
}

export function getVaultAssetLabel(assetType: VaultAssetType) {
  switch (assetType) {
    case 'pdf':
      return 'PDF';
    case 'strava':
      return 'Strava';
    case 'link':
      return 'Link';
    case 'text':
      return 'Text';
    case 'proof':
      return 'Proof';
    case 'image':
    default:
      return 'Image';
  }
}

export function formatVaultRelativeTime(iso: string | null) {
  if (!iso) return 'Just now';

  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMinutes = Math.max(1, Math.round(diffMs / 60_000));

  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

export function sanitizeVaultFileName(name: string) {
  const trimmed = name.trim().toLowerCase();
  const collapsed = trimmed.replace(/[^a-z0-9._-]+/g, '-');
  return collapsed.replace(/-+/g, '-').replace(/^-|-$/g, '') || 'vault-asset';
}

export function normalizeHttpsUrl(rawUrl: string) {
  const candidate = rawUrl.trim();
  const withProtocol = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
  const url = new URL(withProtocol);

  if (url.protocol !== 'https:') {
    throw new Error('Vault links must use HTTPS.');
  }

  return url;
}

export function getExternalHost(rawUrl: string) {
  return normalizeHttpsUrl(rawUrl).hostname.toLowerCase();
}

export function isStravaHost(hostname: string) {
  return hostname === 'strava.com' || hostname.endsWith('.strava.com');
}

export function isInstagramHost(hostname: string) {
  return hostname === 'instagram.com' || hostname.endsWith('.instagram.com');
}

export function isTikTokHost(hostname: string) {
  return hostname === 'tiktok.com' || hostname.endsWith('.tiktok.com');
}

export function isYoutubeHost(hostname: string) {
  return hostname === 'youtu.be' || hostname === 'youtube.com' || hostname.endsWith('.youtube.com');
}

export function getVaultExternalProvider(
  hostname: string | null | undefined,
): VaultExternalProvider {
  if (!hostname?.trim()) return null;

  const normalizedHost = hostname.trim().toLowerCase();

  if (isStravaHost(normalizedHost)) return 'strava';
  if (isInstagramHost(normalizedHost)) return 'instagram';
  if (isTikTokHost(normalizedHost)) return 'tiktok';
  if (isYoutubeHost(normalizedHost)) return 'youtube';

  return 'generic';
}

export function getVaultExternalProviderLabel(
  provider: VaultExternalProvider,
  hostname: string | null | undefined,
) {
  switch (provider) {
    case 'instagram':
      return 'Instagram';
    case 'tiktok':
      return 'TikTok';
    case 'youtube':
      return 'YouTube';
    case 'strava':
      return 'Strava';
    case 'generic':
      return hostname?.replace(/^www\./i, '').toUpperCase() || 'Link';
    default:
      return 'Link';
  }
}

export function getVaultExternalPreviewSummary(provider: VaultExternalProvider) {
  switch (provider) {
    case 'instagram':
      return 'Reel or post link';
    case 'tiktok':
      return 'Short video link';
    case 'youtube':
      return 'Short or video link';
    case 'strava':
      return 'Route or activity link';
    case 'generic':
      return 'External reference link';
    default:
      return null;
  }
}

function extractYouTubeVideoId(rawUrl: string) {
  const url = normalizeHttpsUrl(rawUrl);
  const hostname = url.hostname.toLowerCase();

  if (hostname === 'youtu.be') {
    return url.pathname.split('/').filter(Boolean)[0] ?? null;
  }

  if (!isYoutubeHost(hostname)) {
    return null;
  }

  const directId = url.searchParams.get('v');
  if (directId) return directId;

  const pathSegments = url.pathname.split('/').filter(Boolean);
  const markerIndex = pathSegments.findIndex(
    (segment) => segment === 'shorts' || segment === 'embed',
  );
  if (markerIndex !== -1) {
    return pathSegments[markerIndex + 1] ?? null;
  }

  return pathSegments[0] ?? null;
}

export function getVaultExternalThumbnailUrl(
  rawUrl: string | null | undefined,
  provider: VaultExternalProvider,
) {
  if (!rawUrl || provider !== 'youtube') return null;

  try {
    const videoId = extractYouTubeVideoId(rawUrl);
    return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
  } catch {
    return null;
  }
}

export function buildVaultStoragePath(input: {
  challengeId: string;
  userId: string;
  assetId: string;
  fileName: string;
}) {
  return `${input.challengeId}/${input.userId}/${input.assetId}/${sanitizeVaultFileName(input.fileName)}`;
}

export function getVaultDisplayTitle(input: {
  title?: string | null;
  caption?: string | null;
  metadata?: VaultAssetMetadata;
}) {
  const explicitTitle = input.title?.trim();
  if (explicitTitle) return explicitTitle;

  const fileName = input.metadata?.file_name?.trim();
  if (fileName) return fileName;

  const caption = input.caption?.trim();
  if (caption) return caption;

  return 'Untitled asset';
}

export function validateVaultUpload(input: {
  fileName: string;
  fileSizeBytes: number | null | undefined;
  mimeType: string | null | undefined;
  assetType: Extract<VaultAssetType, 'image' | 'pdf'>;
}) {
  const resolvedMimeType = (input.mimeType ?? '').toLowerCase();
  const resolvedSize = input.fileSizeBytes ?? 0;

  if (input.assetType === 'image') {
    const allowedImageMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic']);

    if (!allowedImageMimeTypes.has(resolvedMimeType)) {
      throw new Error('Vault image uploads must be JPEG, PNG, WEBP, or HEIC.');
    }

    if (resolvedSize > PACK_VAULT_MAX_IMAGE_BYTES) {
      throw new Error('Vault image uploads must be 10 MB or smaller.');
    }

    return;
  }

  if (resolvedMimeType !== 'application/pdf') {
    throw new Error('Vault document uploads are limited to PDF files.');
  }

  if (resolvedSize > PACK_VAULT_MAX_DOCUMENT_BYTES) {
    throw new Error('Vault PDF uploads must be 25 MB or smaller.');
  }
}
