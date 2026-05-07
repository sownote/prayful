import { Image } from 'react-native';

export const FEELING_STRIP_SOURCE = require('../../assets/feelings/feeling-strip.png');

const meta = Image.resolveAssetSource(FEELING_STRIP_SOURCE);

export const FEELING_STRIP_NATIVE_WIDTH = meta?.width ?? 7840;
export const FEELING_STRIP_NATIVE_HEIGHT = meta?.height ?? 448;
