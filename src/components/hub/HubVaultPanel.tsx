import { useMemo, useState } from 'react';
import { Alert, Modal, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  ExternalLink,
  FileText,
  LayoutPanelTop,
  Link2,
  MapPinned,
  Pin,
  Upload,
  X,
} from 'lucide-react-native';
import { HubPlaceholderCard } from '@/components/hub/HubPackScaffold';
import { HapticPressable } from '@/components/ui/HapticPressable';
import { useHubPackContext } from '@/components/hub/HubPackContext';
import { useCreateVaultAsset } from '@/hooks/useCreateVaultAsset';
import { type VaultAsset, useHubVault } from '@/hooks/useHubVault';
import { useToggleVaultPin } from '@/hooks/useToggleVaultPin';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/tokens';

type VaultComposerMode = 'image' | 'pdf' | 'link' | 'strava';
type ComposerNoticeTone = 'muted' | 'error' | 'success';
type DocumentPickerModule = {
  getDocumentAsync: (options: {
    type?: string | string[];
    copyToCacheDirectory?: boolean;
    multiple?: boolean;
  }) => Promise<
    | { canceled: true; assets: null }
    | {
        canceled: false;
        assets: {
          uri: string;
          name: string;
          size?: number;
          mimeType?: string;
        }[];
      }
  >;
};

const VAULT_PREVIEW_BLURHASH = 'L23I?w00~qRjM{IUWBj[00%M{';

function escapePdfText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function buildSampleVaultPdfDocument() {
  const stream = [
    'BT',
    '/F1 24 Tf',
    '56 720 Td',
    `(${escapePdfText('FRAUD Vault Sample')}) Tj`,
    '0 -34 Td',
    '/F1 15 Tf',
    `(${escapePdfText('Pack doc preview for Hub Vault testing.')}) Tj`,
    '0 -24 Td',
    `(${escapePdfText('This sample is generated locally, uploaded privately, and opened with a signed URL.')}) Tj`,
    '0 -24 Td',
    `(${escapePdfText('Use it to verify PDF cards, recent activity, and document open flows.')}) Tj`,
    '0 -36 Td',
    '/F1 13 Tf',
    `(${escapePdfText('Next: try Instagram, TikTok, or YouTube Shorts links in the Vault too.')}) Tj`,
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];

  for (const object of objects) {
    offsets.push(pdf.length);
    pdf += object;
  }

  const xrefOffset = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';

  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}

async function createSampleVaultPdfFile() {
  const sampleFile = new File(Paths.cache, `fraud-vault-sample-${Date.now()}.pdf`);
  sampleFile.create({ overwrite: true, intermediates: true });
  sampleFile.write(buildSampleVaultPdfDocument(), { encoding: 'utf8' });
  return sampleFile.uri;
}

async function loadDocumentPickerModule(): Promise<DocumentPickerModule> {
  try {
    return await import('expo-document-picker');
  } catch {
    throw new Error(
      'PDF uploads need a rebuilt dev client because ExpoDocumentPicker is not available in the current native build yet.',
    );
  }
}

function inferMimeType(fileName: string, mode: Extract<VaultComposerMode, 'image' | 'pdf'>) {
  const normalizedName = fileName.toLowerCase();

  if (mode === 'pdf' || normalizedName.endsWith('.pdf')) {
    return 'application/pdf';
  }

  if (normalizedName.endsWith('.png')) return 'image/png';
  if (normalizedName.endsWith('.webp')) return 'image/webp';
  if (normalizedName.endsWith('.heic') || normalizedName.endsWith('.heif')) return 'image/heic';

  return 'image/jpeg';
}

function formatFileSize(value: number | undefined) {
  if (!value || value <= 0) return null;
  if (value >= 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(value / 1024))} KB`;
}

function getComposerModeLabel(mode: VaultComposerMode) {
  switch (mode) {
    case 'pdf':
      return 'PDF';
    case 'link':
      return 'Link';
    case 'strava':
      return 'Strava';
    case 'image':
    default:
      return 'Photo';
  }
}

function getAssetAccent(asset: VaultAsset) {
  if (asset.externalProvider === 'youtube') {
    return {
      backgroundColor: COLORS.ui.overlayGold20,
      borderColor: COLORS.border.highlight,
      textColor: COLORS.brand.gold,
    };
  }

  if (asset.externalProvider === 'instagram' || asset.externalProvider === 'tiktok') {
    return {
      backgroundColor: COLORS.ui.overlayBlue30,
      borderColor: COLORS.border.highlight,
      textColor: COLORS.brand.gold,
    };
  }

  switch (asset.assetType) {
    case 'pdf':
      return {
        backgroundColor: COLORS.ui.overlayGold20,
        borderColor: COLORS.border.highlight,
        textColor: COLORS.brand.gold,
      };
    case 'strava':
      return {
        backgroundColor: COLORS.ui.overlayBlue30,
        borderColor: COLORS.border.highlight,
        textColor: COLORS.brand.gold,
      };
    case 'link':
      return {
        backgroundColor: COLORS.ui.overlayGreen10,
        borderColor: COLORS.border.verified,
        textColor: COLORS.brand.green,
      };
    case 'proof':
    case 'image':
    default:
      return {
        backgroundColor: COLORS.ui.overlayBlue30,
        borderColor: COLORS.border.default,
        textColor: COLORS.text.secondary,
      };
  }
}

function getAssetSubtitle(asset: VaultAsset) {
  const providerHost =
    asset.externalProviderLabel?.toUpperCase() ?? asset.metadata.external_host?.toUpperCase();
  const fileSizeLabel = formatFileSize(asset.metadata.file_size_bytes);

  if ((asset.assetType === 'strava' || asset.assetType === 'link') && providerHost) {
    return `${providerHost} · ${asset.relativeTime}`;
  }

  if (asset.assetType === 'pdf') {
    return fileSizeLabel ? `${fileSizeLabel} · ${asset.relativeTime}` : asset.relativeTime;
  }

  return `${asset.uploaderLabel} · ${asset.relativeTime}`;
}

function renderAssetIcon(asset: VaultAsset, color: string, size: number) {
  switch (asset.assetType) {
    case 'pdf':
      return <FileText color={color} size={size} strokeWidth={1.8} />;
    case 'strava':
      return <MapPinned color={color} size={size} strokeWidth={1.8} />;
    case 'link':
      return <Link2 color={color} size={size} strokeWidth={1.8} />;
    case 'proof':
    case 'image':
    default:
      return <Camera color={color} size={size} strokeWidth={1.8} />;
  }
}

function getActivityBody(asset: VaultAsset) {
  const providerHost =
    asset.externalProviderLabel?.toUpperCase() ?? asset.metadata.external_host?.toUpperCase();

  if (asset.assetType === 'strava' && providerHost) {
    return `shared a ${providerHost} route`;
  }

  if (asset.assetType === 'link' && providerHost) {
    return `shared a ${providerHost} link`;
  }

  if (asset.assetType === 'pdf') {
    return 'uploaded a PDF reference';
  }

  return 'shared a new asset';
}

function VaultDocumentPreview({ asset, featured }: { asset: VaultAsset; featured: boolean }) {
  return (
    <View style={[styles.documentPreview, featured && styles.documentPreviewFeatured]}>
      <View style={styles.documentSheet}>
        <View style={styles.documentSheetHeader}>
          <FileText color={COLORS.brand.gold} size={featured ? 26 : 22} strokeWidth={1.8} />
          <Text style={styles.documentSheetLabel}>PDF</Text>
        </View>
        <Text style={styles.documentSheetTitle} numberOfLines={2}>
          {asset.title}
        </Text>
        <Text style={styles.documentSheetBody} numberOfLines={3}>
          {asset.caption?.trim() || 'Private pack reference document'}
        </Text>
      </View>
    </View>
  );
}

function VaultSocialPreview({ asset, featured }: { asset: VaultAsset; featured: boolean }) {
  return (
    <View style={[styles.socialPreview, featured && styles.socialPreviewFeatured]}>
      <View style={styles.socialPreviewHeader}>
        <Text style={styles.socialPreviewProvider}>
          {asset.externalProviderLabel ?? asset.assetLabel}
        </Text>
        <ExternalLink color={COLORS.brand.gold} size={14} strokeWidth={1.8} />
      </View>
      <Text style={styles.socialPreviewTitle}>
        {asset.previewSummary ?? 'Short-form video or reference link'}
      </Text>
      <Text style={styles.socialPreviewHost}>
        {asset.metadata.external_host?.replace(/^www\./i, '') ?? 'external link'}
      </Text>
      <Text style={styles.socialPreviewBody} numberOfLines={featured ? 3 : 2}>
        {asset.caption?.trim() || asset.title}
      </Text>
    </View>
  );
}

function VaultModeChip({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <HapticPressable
      feedbackType="light"
      style={[styles.modeChip, active && styles.modeChipActive]}
      onPress={onPress}
    >
      <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>{label}</Text>
    </HapticPressable>
  );
}

function VaultAssetCard({
  asset,
  featured = false,
  canPin,
  isPinning,
  onOpen,
  onTogglePin,
}: {
  asset: VaultAsset;
  featured?: boolean;
  canPin: boolean;
  isPinning: boolean;
  onOpen: (asset: VaultAsset) => void;
  onTogglePin: (asset: VaultAsset) => void;
}) {
  const accent = getAssetAccent(asset);
  const hasVisualThumbnail =
    !!asset.displayThumbnailUrl &&
    ((asset.openKind === 'image' && asset.assetType !== 'pdf') ||
      asset.externalProvider === 'youtube');

  return (
    <HapticPressable
      feedbackType="light"
      style={[styles.assetCard, featured && styles.assetCardFeatured]}
      onPress={() => onOpen(asset)}
    >
      {hasVisualThumbnail ? (
        <Image
          source={{ uri: asset.displayThumbnailUrl ?? undefined }}
          style={[styles.assetPreviewImage, featured && styles.assetPreviewImageFeatured]}
          contentFit="cover"
          placeholder={{ blurhash: VAULT_PREVIEW_BLURHASH }}
        />
      ) : asset.assetType === 'pdf' ? (
        <VaultDocumentPreview asset={asset} featured={featured} />
      ) : asset.externalProvider &&
        (asset.externalProvider === 'instagram' ||
          asset.externalProvider === 'tiktok' ||
          asset.externalProvider === 'youtube') ? (
        <VaultSocialPreview asset={asset} featured={featured} />
      ) : (
        <View
          style={[
            styles.assetPreviewFallback,
            featured && styles.assetPreviewFallbackFeatured,
            { backgroundColor: accent.backgroundColor, borderColor: accent.borderColor },
          ]}
        >
          {renderAssetIcon(asset, accent.textColor, featured ? 24 : 20)}
          <Text style={[styles.assetPreviewFallbackText, { color: accent.textColor }]}>
            {asset.assetLabel}
          </Text>
        </View>
      )}

      <View style={styles.assetHeaderRow}>
        <View
          style={[
            styles.assetTypeChip,
            { backgroundColor: accent.backgroundColor, borderColor: accent.borderColor },
          ]}
        >
          <Text style={[styles.assetTypeChipText, { color: accent.textColor }]}>
            {asset.assetLabel}
          </Text>
        </View>
        <View style={styles.assetHeaderActions}>
          {asset.isPinned ? (
            <View style={styles.pinnedBadge}>
              <Pin color={COLORS.brand.gold} size={11} strokeWidth={2} />
              <Text style={styles.pinnedBadgeText}>Pinned</Text>
            </View>
          ) : null}
          <ExternalLink color={COLORS.text.muted} size={14} strokeWidth={1.8} />
        </View>
      </View>

      <Text style={[styles.assetTitle, featured && styles.assetTitleFeatured]} numberOfLines={2}>
        {asset.title}
      </Text>
      <Text style={styles.assetSubtitle} numberOfLines={2}>
        {getAssetSubtitle(asset)}
      </Text>
      {asset.caption ? (
        <Text style={styles.assetCaption} numberOfLines={featured ? 3 : 2}>
          {asset.caption}
        </Text>
      ) : null}
      {!asset.caption && asset.previewSummary ? (
        <Text style={styles.assetCaption} numberOfLines={featured ? 3 : 2}>
          {asset.previewSummary}
        </Text>
      ) : null}
      {asset.hydrationError ? (
        <Text style={styles.assetWarning} numberOfLines={2}>
          Preview fallback active. {asset.hydrationError}
        </Text>
      ) : null}

      {canPin ? (
        <HapticPressable
          feedbackType="medium"
          disabled={isPinning}
          style={[styles.pinAction, asset.isPinned && styles.pinActionActive]}
          onPress={(event) => {
            event.stopPropagation();
            onTogglePin(asset);
          }}
        >
          <Pin color={COLORS.brand.gold} size={12} strokeWidth={2} />
          <Text style={styles.pinActionText}>
            {isPinning ? 'Updating…' : asset.isPinned ? 'Unpin asset' : 'Pin to top'}
          </Text>
        </HapticPressable>
      ) : null}
    </HapticPressable>
  );
}

export function HubVaultPanel() {
  const {
    pack,
    packId,
    capabilities,
    isLoading: isPackLoading,
    isError: isPackError,
    errorMessage,
  } = useHubPackContext();
  const vaultQuery = useHubVault(packId);
  const createVaultAsset = useCreateVaultAsset(packId);
  const toggleVaultPin = useToggleVaultPin(packId);
  const [composerMode, setComposerMode] = useState<VaultComposerMode>('image');
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCaption, setDraftCaption] = useState('');
  const [composerNotice, setComposerNotice] = useState<string | null>(null);
  const [composerNoticeTone, setComposerNoticeTone] = useState<ComposerNoticeTone>('muted');
  const [previewAsset, setPreviewAsset] = useState<VaultAsset | null>(null);

  const pinnedCount = useMemo(
    () => vaultQuery.assets.filter((asset) => asset.isPinned).length,
    [vaultQuery.assets],
  );

  function setNotice(tone: ComposerNoticeTone, message: string | null) {
    setComposerNoticeTone(tone);
    setComposerNotice(message);
  }

  function resetComposer(closeComposer = false) {
    setDraftUrl('');
    setDraftTitle('');
    setDraftCaption('');
    setNotice('muted', null);
    if (closeComposer) {
      setIsComposerOpen(false);
    }
  }

  async function handleCreateFromPicker(mode: Extract<VaultComposerMode, 'image' | 'pdf'>) {
    try {
      setNotice('muted', null);

      if (mode === 'image') {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false,
          quality: 0.92,
          selectionLimit: 1,
        });

        if (result.canceled) {
          setNotice('muted', 'Image picker cancelled. No asset was uploaded.');
          return;
        }

        const imageAsset = result.assets[0];
        if (!imageAsset) {
          setNotice('error', 'The selected photo could not be read.');
          return;
        }
        const fileName = imageAsset.fileName ?? `vault-image-${Date.now()}.jpg`;

        await createVaultAsset.mutateAsync({
          mode: 'image',
          localUri: imageAsset.uri,
          fileName,
          fileSizeBytes: imageAsset.fileSize ?? null,
          mimeType: imageAsset.mimeType ?? inferMimeType(fileName, 'image'),
          title: draftTitle,
          caption: draftCaption,
        });

        resetComposer(true);
        setNotice('success', 'Photo uploaded to the Vault.');
        return;
      }

      const documentPicker = await loadDocumentPickerModule();
      const result = await documentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) {
        setNotice('muted', 'Document picker cancelled. No asset was uploaded.');
        return;
      }

      const documentAsset = result.assets[0];
      if (!documentAsset) {
        setNotice('error', 'The selected PDF could not be read.');
        return;
      }
      const fileName = documentAsset.name || `vault-reference-${Date.now()}.pdf`;

      await createVaultAsset.mutateAsync({
        mode: 'pdf',
        localUri: documentAsset.uri,
        fileName,
        fileSizeBytes: documentAsset.size ?? null,
        mimeType: documentAsset.mimeType ?? inferMimeType(fileName, 'pdf'),
        title: draftTitle,
        caption: draftCaption,
      });

      resetComposer(true);
      setNotice('success', 'PDF uploaded to the Vault.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'The Vault asset could not be uploaded.';
      setNotice('error', message);
      Alert.alert('Vault upload failed', message);
    }
  }

  async function handleCreateLink() {
    if (!draftUrl.trim()) {
      setNotice('error', 'Add a valid HTTPS URL before saving this asset.');
      return;
    }

    try {
      setNotice('muted', null);
      await createVaultAsset.mutateAsync({
        mode: composerMode === 'strava' ? 'strava' : 'link',
        url: draftUrl,
        title: draftTitle,
        caption: draftCaption,
      });

      resetComposer(true);
      setNotice(
        'success',
        composerMode === 'strava' ? 'Strava link saved to the Vault.' : 'Link saved to the Vault.',
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The Vault link could not be saved.';
      setNotice('error', message);
      Alert.alert('Vault link failed', message);
    }
  }

  async function handleCreateSamplePdf() {
    try {
      setNotice('muted', null);
      const localUri = await createSampleVaultPdfFile();

      await createVaultAsset.mutateAsync({
        mode: 'pdf',
        localUri,
        fileName: 'fraud-vault-sample.pdf',
        fileSizeBytes: null,
        mimeType: 'application/pdf',
        title: draftTitle || 'FRAUD Vault sample doc',
        caption: draftCaption || 'Bundled sample PDF for Vault preview testing.',
      });

      resetComposer(true);
      setNotice('success', 'Sample PDF uploaded to the Vault.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'The sample PDF could not be uploaded.';
      setNotice('error', message);
      Alert.alert('Sample PDF failed', message);
    }
  }

  async function handleOpenAsset(asset: VaultAsset) {
    try {
      if (asset.openKind === 'image' && asset.displayUrl) {
        setPreviewAsset(asset);
        return;
      }

      if (asset.openKind === 'image' && asset.hydrationError) {
        throw new Error(asset.hydrationError);
      }

      await vaultQuery.openAsset(asset);
    } catch (error) {
      Alert.alert(
        'Asset failed to open',
        error instanceof Error ? error.message : 'This asset could not be opened right now.',
      );
    }
  }

  async function handleTogglePin(asset: VaultAsset) {
    try {
      await toggleVaultPin.mutateAsync({
        assetId: asset.id,
        isPinned: !asset.isPinned,
      });
    } catch (error) {
      Alert.alert(
        asset.isPinned ? 'Unpin failed' : 'Pin failed',
        error instanceof Error ? error.message : 'The Vault asset could not be updated.',
      );
    }
  }

  if (isPackLoading || vaultQuery.isLoading) {
    return (
      <HubPlaceholderCard
        title="Syncing the Vault"
        body="Pulling private shared assets, signed access, and the latest Vault activity for this pack."
        cta="Vault cache warming up"
      />
    );
  }

  if (isPackError || !pack) {
    return (
      <HubPlaceholderCard
        icon="shield"
        title="Vault access unavailable"
        body={errorMessage ?? 'You no longer have access to this pack or its private Vault assets.'}
        cta="Return to challenges"
      />
    );
  }

  if (vaultQuery.isError) {
    const errorText =
      vaultQuery.error instanceof Error ? vaultQuery.error.message : 'The Vault failed to load.';
    const errorTitle = errorText.toLowerCase().includes('signed')
      ? 'Vault media failed to hydrate'
      : 'Vault failed to load';

    return (
      <HubPlaceholderCard
        icon="shield"
        title={errorTitle}
        body={errorText}
        cta="Pull to retry on the next refresh"
      />
    );
  }

  return (
    <View style={styles.panel}>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>Shared Assets</Text>
            <Text style={styles.heroTitle}>
              {vaultQuery.assetCount === 0
                ? 'This Vault is empty for now'
                : `${vaultQuery.assetCount} asset${
                    vaultQuery.assetCount === 1 ? '' : 's'
                  } locked to this pack`}
            </Text>
            <Text style={styles.heroBody}>
              Images, PDFs, and reference links stay private to the pack with signed access only.
              {vaultQuery.featuredAsset
                ? ` Pinned now: ${vaultQuery.featuredAsset.title}.`
                : ' Drop the first asset to give this pack a shared home base.'}
            </Text>
          </View>

          {capabilities.canUploadVault ? (
            <HapticPressable
              feedbackType="medium"
              style={[styles.uploadBtn, isComposerOpen && styles.uploadBtnActive]}
              onPress={() => {
                setIsComposerOpen((current) => !current);
                setNotice('muted', null);
              }}
            >
              <Upload color={COLORS.text.inverse} size={14} strokeWidth={2} />
              <Text style={styles.uploadBtnText}>{isComposerOpen ? 'Close' : 'Upload'}</Text>
            </HapticPressable>
          ) : null}
        </View>

        <View style={styles.heroSignalRow}>
          <View style={styles.heroSignalChip}>
            <LayoutPanelTop color={COLORS.brand.gold} size={13} strokeWidth={1.8} />
            <Text style={styles.heroSignalText}>
              {vaultQuery.assetCount} asset{vaultQuery.assetCount === 1 ? '' : 's'} shared
            </Text>
          </View>
          <View style={styles.heroSignalChip}>
            <Pin color={COLORS.brand.gold} size={13} strokeWidth={1.8} />
            <Text style={styles.heroSignalText}>
              {pinnedCount > 0 ? `${pinnedCount} pinned live` : 'No pinned reference yet'}
            </Text>
          </View>
        </View>
      </View>

      {isComposerOpen ? (
        <View style={styles.composerCard}>
          <View style={styles.composerHeader}>
            <Text style={styles.composerTitle}>Add to Vault</Text>
            <HapticPressable
              feedbackType="light"
              style={styles.composerCloseBtn}
              onPress={() => resetComposer(true)}
            >
              <X color={COLORS.text.muted} size={16} strokeWidth={2} />
            </HapticPressable>
          </View>

          <View style={styles.modeRow}>
            {(['image', 'pdf', 'link', 'strava'] as VaultComposerMode[]).map((mode) => (
              <VaultModeChip
                key={mode}
                active={composerMode === mode}
                label={getComposerModeLabel(mode)}
                onPress={() => {
                  setComposerMode(mode);
                  setNotice('muted', null);
                }}
              />
            ))}
          </View>

          <Text style={styles.composerHint}>
            {composerMode === 'image'
              ? 'Choose a photo from the library. JPEG, PNG, WEBP, and HEIC are supported up to 10 MB.'
              : composerMode === 'pdf'
                ? 'Choose a PDF from the device or use the built-in sample doc. Documents stay private and open with a signed URL.'
                : composerMode === 'strava'
                  ? 'Paste a Strava HTTPS link. OAuth import is intentionally out of scope for this sprint.'
                  : 'Paste any HTTPS link you want the pack to keep close at hand, including Instagram, TikTok, or YouTube Shorts.'}
          </Text>

          {(composerMode === 'link' || composerMode === 'strava') && (
            <TextInput
              style={styles.input}
              placeholder={
                composerMode === 'strava' ? 'https://www.strava.com/...' : 'https://example.com/...'
              }
              placeholderTextColor={COLORS.text.muted}
              value={draftUrl}
              onChangeText={setDraftUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType={Platform.OS === 'ios' ? 'url' : 'default'}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Title (optional)"
            placeholderTextColor={COLORS.text.muted}
            value={draftTitle}
            onChangeText={setDraftTitle}
          />

          <TextInput
            style={[styles.input, styles.captionInput]}
            placeholder="Caption or context (optional)"
            placeholderTextColor={COLORS.text.muted}
            value={draftCaption}
            onChangeText={setDraftCaption}
            multiline
            textAlignVertical="top"
          />

          {composerNotice ? (
            <Text
              style={[
                styles.composerNotice,
                composerNoticeTone === 'error' && styles.composerNoticeError,
                composerNoticeTone === 'success' && styles.composerNoticeSuccess,
              ]}
            >
              {composerNotice}
            </Text>
          ) : null}

          {composerMode === 'pdf' ? (
            <HapticPressable
              feedbackType="light"
              disabled={createVaultAsset.isPending}
              style={[styles.sampleAssetBtn, createVaultAsset.isPending && styles.actionDisabled]}
              onPress={handleCreateSamplePdf}
            >
              <FileText color={COLORS.brand.gold} size={14} strokeWidth={1.8} />
              <Text style={styles.sampleAssetBtnText}>Use sample PDF</Text>
            </HapticPressable>
          ) : null}

          <View style={styles.composerActionRow}>
            <HapticPressable
              feedbackType="light"
              style={styles.secondaryActionBtn}
              onPress={() => resetComposer(true)}
            >
              <Text style={styles.secondaryActionText}>Cancel</Text>
            </HapticPressable>

            <HapticPressable
              feedbackType="medium"
              disabled={createVaultAsset.isPending}
              style={[styles.primaryActionBtn, createVaultAsset.isPending && styles.actionDisabled]}
              onPress={() => {
                if (composerMode === 'image' || composerMode === 'pdf') {
                  handleCreateFromPicker(composerMode);
                  return;
                }

                handleCreateLink();
              }}
            >
              <Text style={styles.primaryActionText}>
                {createVaultAsset.isPending
                  ? 'Saving…'
                  : composerMode === 'image'
                    ? 'Choose photo'
                    : composerMode === 'pdf'
                      ? 'Choose PDF'
                      : composerMode === 'strava'
                        ? 'Save Strava link'
                        : 'Save link'}
              </Text>
            </HapticPressable>
          </View>
        </View>
      ) : null}

      {vaultQuery.assetCount === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No shared assets yet</Text>
          <Text style={styles.emptyBody}>
            This pack is live, but no one has shared images, PDFs, or reference links yet. Start the
            Vault so future proofs, protocols, and Wrapped drops have somewhere to land.
          </Text>
          {capabilities.canUploadVault ? (
            <HapticPressable
              feedbackType="medium"
              style={styles.emptyCta}
              onPress={() => setIsComposerOpen(true)}
            >
              <Text style={styles.emptyCtaText}>Upload first asset</Text>
            </HapticPressable>
          ) : null}
        </View>
      ) : (
        <>
          {vaultQuery.featuredAsset ? (
            <VaultAssetCard
              asset={vaultQuery.featuredAsset}
              featured
              canPin={capabilities.canPinVault}
              isPinning={toggleVaultPin.isPending}
              onOpen={handleOpenAsset}
              onTogglePin={handleTogglePin}
            />
          ) : null}

          {vaultQuery.gridAssets.length > 0 ? (
            <View style={styles.grid}>
              {vaultQuery.gridAssets.map((asset) => (
                <View key={asset.id} style={styles.gridCell}>
                  <VaultAssetCard
                    asset={asset}
                    canPin={capabilities.canPinVault}
                    isPinning={toggleVaultPin.isPending}
                    onOpen={handleOpenAsset}
                    onTogglePin={handleTogglePin}
                  />
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}

      {vaultQuery.recentActivity.length > 0 ? (
        <View style={styles.activityCard}>
          <Text style={styles.activityEyebrow}>Recent activity</Text>
          <Text style={styles.activityTitle}>What just moved through the Vault</Text>
          <View style={styles.activityList}>
            {vaultQuery.recentActivity.map((asset) => (
              <View key={`activity:${asset.id}`} style={styles.activityRow}>
                <View style={styles.activityIconWrap}>
                  <Upload color={COLORS.brand.gold} size={13} strokeWidth={2} />
                </View>
                <View style={styles.activityCopy}>
                  <Text style={styles.activityBody}>
                    <Text style={styles.activityActor}>{asset.uploaderLabel}</Text>{' '}
                    {getActivityBody(asset)}
                  </Text>
                  <Text style={styles.activityMeta}>
                    {asset.title} · {asset.relativeTime}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Modal
        animationType="fade"
        presentationStyle="overFullScreen"
        transparent
        visible={!!previewAsset}
        onRequestClose={() => setPreviewAsset(null)}
      >
        <View style={styles.previewOverlay}>
          <View style={styles.previewShell}>
            <View style={styles.previewHeader}>
              <View style={styles.previewCopy}>
                <Text style={styles.previewEyebrow}>Vault preview</Text>
                <Text style={styles.previewTitle}>{previewAsset?.title ?? 'Shared asset'}</Text>
                <Text style={styles.previewMeta}>
                  {previewAsset?.uploaderLabel ?? 'Pack member'} ·{' '}
                  {previewAsset?.relativeTime ?? ''}
                </Text>
              </View>
              <HapticPressable
                feedbackType="light"
                style={styles.previewCloseBtn}
                onPress={() => setPreviewAsset(null)}
              >
                <X color={COLORS.text.primary} size={18} strokeWidth={2} />
              </HapticPressable>
            </View>

            {previewAsset?.displayUrl ? (
              <Image
                source={{ uri: previewAsset.displayUrl }}
                style={styles.previewImage}
                contentFit="contain"
                placeholder={{ blurhash: VAULT_PREVIEW_BLURHASH }}
              />
            ) : (
              <View style={styles.previewFallback}>
                <Text style={styles.previewFallbackText}>
                  Signed preview unavailable. Close and retry opening this asset.
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: SPACING.lg,
  },
  heroCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  heroCopy: {
    flex: 1,
    gap: 6,
  },
  heroEyebrow: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    lineHeight: 24,
    textTransform: 'uppercase',
  },
  heroBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  uploadBtn: {
    minHeight: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  uploadBtnActive: {
    backgroundColor: COLORS.brand.goldLight,
  },
  uploadBtnText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroSignalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  heroSignalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroSignalText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  composerCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  composerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  composerTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  composerCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  modeChip: {
    minHeight: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeChipActive: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  modeChipText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  modeChipTextActive: {
    color: COLORS.brand.gold,
  },
  composerHint: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  input: {
    minHeight: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    color: COLORS.text.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    fontSize: TYPOGRAPHY.sizes.body,
  },
  captionInput: {
    minHeight: 96,
  },
  composerNotice: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '700',
  },
  composerNoticeError: {
    color: COLORS.brand.red,
  },
  composerNoticeSuccess: {
    color: COLORS.brand.green,
  },
  sampleAssetBtn: {
    minHeight: 44,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: SPACING.md,
  },
  sampleAssetBtnText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  composerActionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  secondaryActionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  primaryActionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  actionDisabled: {
    opacity: 0.6,
  },
  emptyCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.xl,
    gap: SPACING.md,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  emptyBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 22,
  },
  emptyCta: {
    minHeight: 46,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brand.gold,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaText: {
    color: COLORS.text.inverse,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  gridCell: {
    width: '48%',
  },
  assetCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    overflow: 'hidden',
  },
  assetCardFeatured: {
    borderColor: COLORS.border.highlight,
  },
  assetPreviewImage: {
    width: '100%',
    height: 148,
    backgroundColor: COLORS.bg.secondary,
  },
  assetPreviewImageFeatured: {
    height: 196,
  },
  assetPreviewFallback: {
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderBottomWidth: 1,
  },
  assetPreviewFallbackFeatured: {
    height: 184,
  },
  documentPreview: {
    height: 148,
    backgroundColor: COLORS.ui.overlayGold20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border.highlight,
    padding: SPACING.md,
    justifyContent: 'center',
  },
  documentPreviewFeatured: {
    height: 184,
  },
  documentSheet: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.bg.secondary,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  documentSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  documentSheetLabel: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  documentSheetTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    lineHeight: 20,
    textTransform: 'uppercase',
  },
  documentSheetBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  socialPreview: {
    height: 148,
    padding: SPACING.md,
    backgroundColor: COLORS.ui.overlayBlue30,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border.highlight,
    justifyContent: 'space-between',
  },
  socialPreviewFeatured: {
    height: 184,
  },
  socialPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  socialPreviewProvider: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  socialPreviewTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    lineHeight: 24,
    textTransform: 'uppercase',
  },
  socialPreviewHost: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  socialPreviewBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
  },
  assetPreviewFallbackText: {
    fontSize: TYPOGRAPHY.sizes.small,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  assetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  assetHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  assetTypeChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  assetTypeChipText: {
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  pinnedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pinnedBadgeText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  assetTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.body,
    fontWeight: '900',
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  assetTitleFeatured: {
    fontSize: TYPOGRAPHY.sizes.h3,
    lineHeight: 24,
  },
  assetSubtitle: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
    paddingHorizontal: SPACING.md,
    paddingTop: 6,
  },
  assetCaption: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 18,
    paddingHorizontal: SPACING.md,
    paddingTop: 6,
  },
  assetWarning: {
    color: COLORS.brand.red,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 16,
    paddingHorizontal: SPACING.md,
    paddingTop: 6,
  },
  pinAction: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
    minHeight: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
  },
  pinActionActive: {
    borderColor: COLORS.border.highlight,
    backgroundColor: COLORS.ui.overlayBlue30,
  },
  pinActionText: {
    color: COLORS.brand.gold,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  activityCard: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.elevated,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  activityEyebrow: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  activityTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  activityList: {
    gap: SPACING.md,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  activityIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.ui.overlayBlue30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  activityCopy: {
    flex: 1,
    gap: 4,
  },
  activityBody: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
    lineHeight: 20,
  },
  activityActor: {
    color: COLORS.brand.gold,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  activityMeta: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: COLORS.ui.overlayBlack65,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xl,
    justifyContent: 'center',
  },
  previewShell: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.primary,
    overflow: 'hidden',
    maxHeight: '88%',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border.default,
  },
  previewCopy: {
    flex: 1,
    gap: 4,
  },
  previewEyebrow: {
    color: COLORS.text.muted,
    fontSize: TYPOGRAPHY.sizes.micro,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  previewTitle: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.h3,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  previewMeta: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.small,
  },
  previewCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border.default,
    backgroundColor: COLORS.bg.secondary,
  },
  previewImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: COLORS.bg.secondary,
  },
  previewFallback: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  previewFallbackText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.body,
    lineHeight: 24,
    textAlign: 'center',
  },
});
