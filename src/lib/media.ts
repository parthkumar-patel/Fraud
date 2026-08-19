export type ProofMediaKind = 'photo' | 'video' | 'unknown';
export type RenderMediaKind = 'image' | 'video' | 'gif' | 'unknown';

export interface ProofMediaDescriptor {
  proofKind: ProofMediaKind;
  renderKind: RenderMediaKind;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  durationSec: number | null;
  hasMedia: boolean;
}

export interface ProofShareMediaMetadata {
  proof_id?: string;
  caption?: string;
  local_log_id?: string;
  media_type?: string | null;
  media_kind?: string | null;
  render_media_kind?: string | null;
  media_duration_sec?: number | null;
  media_url?: string | null;
  thumbnail_url?: string | null;
  session_date?: string | null;
}

export function normalizeProofMediaKind(mediaType: string | null | undefined): ProofMediaKind {
  if (!mediaType) return 'unknown';

  const normalized = mediaType.toLowerCase();
  if (
    normalized === 'photo' ||
    normalized === 'image' ||
    normalized === 'gif' ||
    normalized.startsWith('image/')
  ) {
    return 'photo';
  }

  if (normalized === 'video' || normalized.startsWith('video/')) {
    return 'video';
  }

  return 'unknown';
}

export function normalizeRenderMediaKind(mediaType: string | null | undefined): RenderMediaKind {
  if (!mediaType) return 'unknown';

  const normalized = mediaType.toLowerCase();
  if (normalized === 'photo' || normalized === 'image' || normalized.startsWith('image/')) {
    return 'image';
  }

  if (normalized === 'gif' || normalized.endsWith('/gif')) {
    return 'gif';
  }

  if (normalized === 'video' || normalized.startsWith('video/')) {
    return 'video';
  }

  return 'unknown';
}

export function getProofMediaLabel(kind: ProofMediaKind) {
  if (kind === 'video') return 'Video proof';
  if (kind === 'photo') return 'Photo proof';
  return 'Proof media';
}

export function buildProofMediaDescriptor(input: {
  mediaType: string | null | undefined;
  mediaUrl?: string | null;
  thumbnailUrl?: string | null;
  durationSec?: number | null;
}): ProofMediaDescriptor {
  const mediaUrl = input.mediaUrl ?? null;
  const thumbnailUrl = input.thumbnailUrl ?? mediaUrl;

  return {
    proofKind: normalizeProofMediaKind(input.mediaType),
    renderKind: normalizeRenderMediaKind(input.mediaType),
    mediaUrl,
    thumbnailUrl,
    durationSec: input.durationSec ?? null,
    hasMedia: !!(thumbnailUrl ?? mediaUrl),
  };
}

export function readProofShareMediaMetadata(metadata: unknown): ProofShareMediaMetadata {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  return metadata as ProofShareMediaMetadata;
}
