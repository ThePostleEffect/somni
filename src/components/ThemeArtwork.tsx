import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ImageBackground, StyleSheet, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { useSomniTheme } from '../theme/ThemeProvider';
import { themeHeroAssets } from '../theme/themeAssets';

export function ThemeArtwork({ children, style, imageStyle, overlay = true }: { children?: ReactNode; style?: StyleProp<ViewStyle>; imageStyle?: StyleProp<ImageStyle>; overlay?: boolean }) {
  const theme = useSomniTheme();
  return <ImageBackground source={themeHeroAssets[theme.id]} resizeMode="cover" style={style} imageStyle={[styles.fill, imageStyle]}>
    {overlay ? <LinearGradient colors={theme.gradients.hero} style={{ flex: 1 }}>{children}</LinearGradient> : children}
  </ImageBackground>;
}

const styles = StyleSheet.create({ fill: { width: '100%', height: '100%' } });
