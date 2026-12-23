// iPhone/iPad açılış ekranı boyutları: [genişlik, yükseklik, piksel oranı]. Görseller tools/panel-app/simgeler.mjs ile üretilir.
export const SPLASH_SIZES = [
  [375, 667, 2],
  [375, 812, 3],
  [390, 844, 3],
  [393, 852, 3],
  [402, 874, 3],
  [414, 896, 2],
  [414, 896, 3],
  [428, 926, 3],
  [430, 932, 3],
  [440, 956, 3],
  [820, 1180, 2],
  [1024, 1366, 2],
];

export const SPLASH_IMAGES = SPLASH_SIZES.map(([w, h, ratio]) => ({
  url: `/images/panel/acilis-${w * ratio}x${h * ratio}.png`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
}));
