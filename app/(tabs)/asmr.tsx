import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Body, H1, Screen, Surface } from '../../src/components/ui';
import { asmrPlaceholderContent } from '../../src/components/asmrPlaceholderContent';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import { radii, spacing } from '../../src/theme/tokens';

const heroImage = require('../../assets/themes/asmr-page-placeholder.png');
const HERO_FRAME_PADDING = 7;
const MAX_SCREEN_CONTENT_WIDTH = 430;

export default function AsmrScreen() {
  const theme = useSomniTheme();
  const { width } = useWindowDimensions();
  const heroImageWidth = Math.max(0, Math.min(width, MAX_SCREEN_CONTENT_WIDTH) - spacing.lg * 2 - HERO_FRAME_PADDING * 2 - 2);
  const heroImageHeight = heroImageWidth / asmrPlaceholderContent.heroAspectRatio;

  return (
    <Screen>
      <Surface style={styles.heroFrame}>
        <Image
          source={heroImage}
          accessibilityLabel="Coming soon preview artwork for the Somni ASMR Generator"
          resizeMode={asmrPlaceholderContent.heroResizeMode}
          style={[styles.heroImage, { height: heroImageHeight }]}
        />
      </Surface>

      <View style={styles.copy}>
        <H1>{asmrPlaceholderContent.heading}</H1>
        <Body muted>{asmrPlaceholderContent.description}</Body>
        <Text style={[styles.supporting, { color: theme.colors.primary }]}>{asmrPlaceholderContent.supportingLine}</Text>
      </View>

    </Screen>
  );
}

const styles = StyleSheet.create({
  heroFrame: {
    padding: HERO_FRAME_PADDING,
    borderRadius: radii.lg,
  },
  heroImage: {
    width: '100%',
    borderRadius: radii.md,
  },
  copy: {
    gap: spacing.sm,
  },
  supporting: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
});
