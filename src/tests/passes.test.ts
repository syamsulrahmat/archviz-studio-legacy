import { describe, expect, it } from 'vitest';
import {
  deriveProjectName,
  detectPassType,
  exceedsTextureLimit,
  hasDimensionMismatch,
  isSupportedImageFile,
} from '../engine/passes';

describe('D5 Render Multi-Pass Auto-Detection', () => {
  it('detects standard D5 Render channel suffixes accurately', () => {
    expect(detectPassType('A-A3✭_1.png')).toBe('beauty');
    expect(detectPassType('A-A3✭_1_MaterialID.png')).toBe('materialId');
    expect(detectPassType('A-A3✭_1_Material_ID.png')).toBe('materialId');
    expect(detectPassType('View02-MatID.png')).toBe('materialId');
    expect(detectPassType('A-A3✭_1_AO.png')).toBe('ao');
    expect(detectPassType('A-A3✭_1_AmbientOcclusion.png')).toBe('ao');
    expect(detectPassType('A-A3✭_1_SkyMask.png')).toBe('skyMask');
    expect(detectPassType('A-A3✭_1_Sky_Mask.png')).toBe('skyMask');
    expect(detectPassType('A-A3✭_1_Trans.png')).toBe('transparent');
    expect(detectPassType('A-A3✭_1_Transparent.png')).toBe('transparent');
    expect(detectPassType('A-A3✭_1_Normal.png')).toBe('normal');
    expect(detectPassType('A-A3✭_1_ZDepth.png')).toBe('depth');
    expect(detectPassType('A-A3✭_1_Z-Depth.png')).toBe('depth');
    expect(detectPassType('A-A3✭_1_Depth.png')).toBe('depth');
  });

  it('does not false-match channel substrings inside project names', () => {
    expect(detectPassType('Baoshan_Residence.png')).toBe('beauty');
    expect(detectPassType('Chaos_Villa_01.jpg')).toBe('beauty');
    expect(detectPassType('Transportation_Hub.png')).toBe('beauty');
    expect(detectPassType('Normal_House_Front.png')).toBe('beauty');
  });

  it('derives clean project names even when auxiliary passes are dropped first', () => {
    expect(deriveProjectName('A-A3✭_1_AO.png')).toBe('A-A3✭_1');
    expect(deriveProjectName('A-A3✭_1_MaterialID.png')).toBe('A-A3✭_1');
    expect(deriveProjectName('Joyhome_ViewB-SkyMask.png')).toBe('Joyhome_ViewB');
    expect(deriveProjectName('A-A3✭_1.png')).toBe('A-A3✭_1');
  });

  it('flags resolution mismatches between Beauty and auxiliary passes', () => {
    expect(hasDimensionMismatch({ width: 7680, height: 5760 }, 7680, 5760)).toBe(false);
    expect(hasDimensionMismatch({ width: 3840, height: 2880 }, 7680, 5760)).toBe(true);
    expect(hasDimensionMismatch(undefined, 7680, 5760)).toBe(false);
  });

  it('validates supported image files by MIME type or extension fallback', () => {
    expect(isSupportedImageFile({ name: 'render.png', type: 'image/png' })).toBe(true);
    expect(isSupportedImageFile({ name: 'render_AO.PNG', type: '' })).toBe(true);
    expect(isSupportedImageFile({ name: 'notes.pdf', type: 'application/pdf' })).toBe(false);
  });
});

describe('GPU texture limit guard', () => {
  it('flags passes larger than MAX_TEXTURE_SIZE on either axis', () => {
    expect(exceedsTextureLimit({ width: 7680, height: 5760 }, 16384)).toBe(false);
    expect(exceedsTextureLimit({ width: 7680, height: 5760 }, 8192)).toBe(false);
    expect(exceedsTextureLimit({ width: 7680, height: 5760 }, 4096)).toBe(true);
    expect(exceedsTextureLimit({ width: 4000, height: 9000 }, 8192)).toBe(true);
  });

  it('does not flag when the limit or pass is unknown', () => {
    expect(exceedsTextureLimit(undefined, 4096)).toBe(false);
    expect(exceedsTextureLimit({ width: 7680, height: 5760 }, null)).toBe(false);
  });
});
