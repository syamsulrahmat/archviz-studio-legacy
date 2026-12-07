export type PassType =
  | 'beauty'
  | 'materialId'
  | 'ao'
  | 'skyMask'
  | 'transparent'
  | 'normal'
  | 'depth';

export interface PassDefinition {
  type: PassType;
  label: string;
  shortLabel: string;
  badge: string;
  suffixHint: string;
  description: string;
}

export interface LoadedPass {
  /** Unique per decode; used as the GPU texture cache key. */
  id: number;
  type: PassType;
  name: string;
  /** Raw decoded pixels (no ICC conversion, no premultiply). Owned by the store: close() on removal. */
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

export interface DecodeResult {
  passes: LoadedPass[];
  errors: string[];
}

/**
 * Decode options that keep pixel values exactly as stored in the file, so swatch sampling,
 * viewport and export all see the same sRGB numbers Photoshop shows.
 */
export const RAW_BITMAP_OPTIONS: ImageBitmapOptions = {
  colorSpaceConversion: 'none',
  premultiplyAlpha: 'none',
};

// Monotonic counter instead of crypto.randomUUID(): the app is also served over plain HTTP on the LAN,
// where randomUUID is unavailable (secure-context only).
let nextPassId = 1;

export const PASS_ORDER: PassType[] = [
  'beauty',
  'materialId',
  'ao',
  'skyMask',
  'transparent',
  'normal',
  'depth',
];

export const PASS_DEFINITIONS: Record<PassType, PassDefinition> = {
  beauty: {
    type: 'beauty',
    label: 'Beauty (Base Render)',
    shortLabel: 'Beauty',
    badge: 'Required',
    suffixHint: 'Base image (.png / .jpg)',
    description: 'Primary 8K D5 Render beauty pass.',
  },
  materialId: {
    type: 'materialId',
    label: 'Material ID',
    shortLabel: 'MaterialID',
    badge: 'Color Match',
    suffixHint: '_MaterialID',
    description: 'Flat color-coded facade segmentation pass.',
  },
  ao: {
    type: 'ao',
    label: 'Ambient Occlusion',
    shortLabel: 'AO',
    badge: 'Live GPU',
    suffixHint: '_AO',
    description: 'Crevice & contact occlusion multiplied over facade.',
  },
  skyMask: {
    type: 'skyMask',
    label: 'Sky Mask',
    shortLabel: 'SkyMask',
    badge: 'Mask',
    suffixHint: '_SkyMask',
    description: 'Binary/alpha sky isolation mask for sky & defringe.',
  },
  transparent: {
    type: 'transparent',
    label: 'Transparent / Glass',
    shortLabel: 'Transparent',
    badge: 'Glass',
    suffixHint: '_Trans / _Transparent',
    description: 'Window & glass pass for reflection studio.',
  },
  normal: {
    type: 'normal',
    label: 'Surface Normal',
    shortLabel: 'Normal',
    badge: 'Optional',
    suffixHint: '_Normal',
    description: '3D surface orientation vectors for planar clustering.',
  },
  depth: {
    type: 'depth',
    label: 'Z-Depth',
    shortLabel: 'Depth',
    badge: 'Optional',
    suffixHint: '_Depth / _ZDepth',
    description: 'Scene depth map for atmosphere & distance fall-off.',
  },
};

const PASS_SUFFIX_PATTERNS: Array<{ type: Exclude<PassType, 'beauty'>; regex: RegExp }> = [
  { type: 'materialId', regex: /(?:^|[_\-\s.])(material[_\-\s]?id|mat[_\-\s]?id)$/i },
  { type: 'skyMask', regex: /(?:^|[_\-\s.])(sky[_\-\s]?mask)$/i },
  { type: 'ao', regex: /(?:^|[_\-\s.])(ao|ambient[_\-\s]?occlusion)$/i },
  { type: 'transparent', regex: /(?:^|[_\-\s.])(trans|transparent|transparency)$/i },
  { type: 'normal', regex: /(?:^|[_\-\s.])(normal|normals|world[_\-\s]?normal)$/i },
  { type: 'depth', regex: /(?:^|[_\-\s.])(z?[_\-\s]?depth)$/i },
];

const SUPPORTED_IMAGE_EXT = /\.(png|jpe?g|webp|bmp)$/i;

export function isSupportedImageFile(file: Pick<File, 'name' | 'type'>): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return SUPPORTED_IMAGE_EXT.test(file.name);
}

function stripExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? filename;
  return base.replace(/\.[^.]+$/, '');
}

/**
 * Classifies a D5 Render file into its corresponding PassType based on trailing channel suffix.
 * Files without a channel suffix default to 'beauty'.
 */
export function detectPassType(filename: string): PassType {
  const stem = stripExtension(filename).trim();
  for (const { type, regex } of PASS_SUFFIX_PATTERNS) {
    if (regex.test(stem)) {
      return type;
    }
  }
  return 'beauty';
}

/**
 * Extracts a clean project/view name from any D5 Render pass filename
 * (e.g. "A-A3✭_1_MaterialID.png" -> "A-A3✭_1").
 */
export function deriveProjectName(filename: string): string {
  const stem = stripExtension(filename).trim();
  for (const { regex } of PASS_SUFFIX_PATTERNS) {
    if (regex.test(stem)) {
      const cleaned = stem.replace(regex, '').trim();
      return cleaned.length > 0 ? cleaned : stem;
    }
  }
  return stem || 'Untitled ArchViz Project';
}

/**
 * Checks whether a loaded pass matches the active reference resolution.
 */
export function hasDimensionMismatch(
  pass: Pick<LoadedPass, 'width' | 'height'> | undefined,
  refWidth: number | null,
  refHeight: number | null
): boolean {
  if (!pass || !refWidth || !refHeight) return false;
  return pass.width !== refWidth || pass.height !== refHeight;
}

/**
 * True when a pass is larger than the GPU can hold in a single texture.
 */
export function exceedsTextureLimit(
  pass: Pick<LoadedPass, 'width' | 'height'> | undefined,
  maxTextureSize: number | null
): boolean {
  if (!pass || !maxTextureSize) return false;
  return pass.width > maxTextureSize || pass.height > maxTextureSize;
}

/**
 * Decodes local image files in parallel (no network upload) into raw ImageBitmaps.
 * Each file is decoded exactly once; failures are reported instead of silently dropped.
 */
export async function decodePassFiles(
  fileList: FileList | File[],
  forcedType?: PassType
): Promise<DecodeResult> {
  const all = Array.from(fileList);
  const files = all.filter(isSupportedImageFile);
  const errors = all
    .filter((f) => !isSupportedImageFile(f))
    .map((f) => `${f.name}: not a supported image (PNG, JPG, WebP, BMP)`);

  const settled = await Promise.allSettled(
    files.map(async (file): Promise<LoadedPass> => {
      const bitmap = await createImageBitmap(file, RAW_BITMAP_OPTIONS);
      return {
        id: nextPassId++,
        type: forcedType ?? detectPassType(file.name),
        name: file.name,
        bitmap,
        width: bitmap.width,
        height: bitmap.height,
      };
    })
  );

  const passes: LoadedPass[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') passes.push(r.value);
    else errors.push(`${files[i].name}: failed to decode (${String(r.reason)})`);
  });
  return { passes, errors };
}
