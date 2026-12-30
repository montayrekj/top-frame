import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Regenerate icons with `npm run icons` after changing public/favicon.svg.
// Lossless PNGs: the default palette compression bands the logo's gradient.
const png = { compressionLevel: 9, palette: false };
const background = '#0B0B0C';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    png,
    // The SVG carries its own dark tile, so only a thin safe-zone margin is needed.
    maskable: { ...minimal2023Preset.maskable, padding: 0.12, resizeOptions: { background } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background } },
  },
  images: ['public/favicon.svg'],
});
