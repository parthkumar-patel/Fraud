import { View, Text, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '@/constants/tokens';

interface WatermarkOverlayProps {
  challengeName: string;
  latitude: number;
  longitude: number;
}

/**
 * GPS watermark burned into the bottom-left of the camera view.
 * Format: "Rec North • 4:22 PM • Lat 49.2608, Long -123.2490"
 * Font: JetBrains Mono, 11pt, white
 * The EXIF embedding happens server-side — this is the visual burn-in.
 */
export function WatermarkOverlay({ challengeName, latitude, longitude }: WatermarkOverlayProps) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const watermarkText = `${challengeName} • ${timeStr} • Lat ${latitude.toFixed(4)}, Long ${longitude.toFixed(4)}`;

  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.pill}>
        <Text style={styles.text}>{watermarkText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 140,
    left: 12,
    zIndex: 10,
  },
  pill: {
    backgroundColor: COLORS.ui.overlayBlack65,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  text: {
    fontFamily: TYPOGRAPHY.fonts.mono,
    fontSize: 11,
    color: COLORS.ui.white,
    lineHeight: 16,
    letterSpacing: 0.3,
  },
});
