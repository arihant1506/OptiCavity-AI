export type WavelengthKey = '405' | '532' | '632.8' | '1064' | '10600';

export interface WavelengthPreset {
  key: WavelengthKey;
  nm: number;
  label: string;
  medium: string;
  color: string;
  rgb: string;
  shortLabel: string;
}

export const WAVELENGTH_PRESETS: WavelengthPreset[] = [
  {
    key: '405',
    nm: 405,
    label: '405 nm',
    medium: 'Violet Diode',
    color: '#8B5CF6',
    rgb: '139, 92, 246',
    shortLabel: 'Violet GaN',
  },
  {
    key: '532',
    nm: 532,
    label: '532 nm',
    medium: 'Green Nd:YAG SHG',
    color: '#22C55E',
    rgb: '34, 197, 94',
    shortLabel: 'Green SHG',
  },
  {
    key: '632.8',
    nm: 632.8,
    label: '632.8 nm',
    medium: 'Red He-Ne',
    color: '#EF4444',
    rgb: '239, 68, 68',
    shortLabel: 'Red He-Ne',
  },
  {
    key: '1064',
    nm: 1064,
    label: '1064 nm',
    medium: 'IR Nd:YAG',
    color: '#F59E0B',
    rgb: '245, 158, 11',
    shortLabel: 'IR Nd:YAG',
  },
  {
    key: '10600',
    nm: 10600,
    label: '10600 nm',
    medium: 'CO₂ Laser',
    color: '#EC4899',
    rgb: '236, 72, 153',
    shortLabel: 'CO₂ Mid-IR',
  },
];

export interface CavityConfig {
  L: number; // cm (5 to 150)
  R1: number; // cm (10 to 300)
  R2: number; // cm (10 to 300)
  isR1Flat: boolean;
  isR2Flat: boolean;
  wavelengthKey: WavelengthKey;
}

export interface CavityPreset {
  id: string;
  name: string;
  subtitle: string;
  config: CavityConfig;
}

export const CAVITY_PRESETS: CavityPreset[] = [
  {
    id: 'hene-symmetric',
    name: 'He-Ne Symmetric',
    subtitle: '632.8 nm · L=30 · R₁=R₂=50 cm',
    config: {
      L: 30,
      R1: 50,
      R2: 50,
      isR1Flat: false,
      isR2Flat: false,
      wavelengthKey: '632.8',
    },
  },
  {
    id: 'confocal-ndyag',
    name: 'Confocal Nd:YAG',
    subtitle: '1064 nm · L=50 · R₁=R₂=50 cm',
    config: {
      L: 50,
      R1: 50,
      R2: 50,
      isR1Flat: false,
      isR2Flat: false,
      wavelengthKey: '1064',
    },
  },
  {
    id: 'hemispherical-green',
    name: 'Hemispherical Green',
    subtitle: '532 nm · L=40 · R₁=∞ · R₂=50 cm',
    config: {
      L: 40,
      R1: 50,
      R2: 50,
      isR1Flat: true,
      isR2Flat: false,
      wavelengthKey: '532',
    },
  },
  {
    id: 'unstable-breach',
    name: 'Unstable Breach Demo',
    subtitle: '632.8 nm · L=115 · R₁=R₂=50 cm',
    config: {
      L: 115,
      R1: 50,
      R2: 50,
      isR1Flat: false,
      isR2Flat: false,
      wavelengthKey: '632.8',
    },
  },
];

export type StabilityStatus = 'STABLE' | 'MARGINALLY STABLE' | 'UNSTABLE';

export interface CavityPhysics {
  L_cm: number;
  R1_cm: number | null; // null represents Flat (infinity)
  R2_cm: number | null;
  wavelength: WavelengthPreset;
  lambda_cm: number;
  g1: number;
  g2: number;
  S: number; // g1 * g2
  D: number; // g1 + g2 - 2 * g1 * g2
  status: StabilityStatus;
  geometry: string;
  isConfocalLimit: boolean;
  modeConfined: boolean;
  w0_cm: number | null;
  w0_mm: number | null;
  w1_mm: number | null;
  w2_mm: number | null;
  z0_cm: number | null;
  zR_cm: number | null;
  divergence_mrad: number | null;
  fsr_MHz: number;
  gouyPhase_deg: number | null;
  beamRadiusAt: (z_cm: number) => number | null; // returns radius in mm
}

export function getWavelengthPreset(key: WavelengthKey): WavelengthPreset {
  return WAVELENGTH_PRESETS.find((w) => w.key === key) ?? WAVELENGTH_PRESETS[2];
}

function classifyGeometry(
  config: CavityConfig,
  g1: number,
  g2: number,
  S: number,
  status: StabilityStatus
): string {
  if (status === 'UNSTABLE') {
    if (g1 < -1 && g2 < -1) return 'Unstable (Over-Concentric)';
    if (S < 0) return 'Unstable (Hyperbolic Breach)';
    return 'Unstable';
  }

  if (config.isR1Flat && config.isR2Flat) {
    return 'Plane-Parallel (Fabry-Pérot)';
  }

  if (Math.abs(g1) < 0.01 && Math.abs(g2) < 0.01) {
    return 'Confocal';
  }

  if (Math.abs(g1 + 1) <= 0.015 && Math.abs(g2 + 1) <= 0.015) {
    return 'Concentric (Spherical)';
  }

  if ((config.isR1Flat && !config.isR2Flat) || (!config.isR1Flat && config.isR2Flat)) {
    const curvedR = config.isR1Flat ? config.R2 : config.R1;
    if (Math.abs(S) <= 0.01) {
      return 'Hemispherical (Limit)';
    }
    if (Math.abs(curvedR - config.L) / config.L <= 0.35) {
      return 'Hemispherical';
    }
    return 'Plano-Concave';
  }

  if (Math.abs(config.R1 - config.R2) < 0.5) {
    return 'Symmetric';
  }

  return 'Asymmetric Stable';
}

export function calculateCavityPhysics(config: CavityConfig): CavityPhysics {
  const L = Math.max(1, config.L);
  const wavelength = getWavelengthPreset(config.wavelengthKey);
  const lambda_cm = wavelength.nm * 1e-7;

  const g1 = config.isR1Flat ? 1 : 1 - L / config.R1;
  const g2 = config.isR2Flat ? 1 : 1 - L / config.R2;
  const S = g1 * g2;
  const D = g1 + g2 - 2 * g1 * g2;

  let status: StabilityStatus;
  if (Math.abs(S) <= 0.005 || Math.abs(S - 1) <= 0.005) {
    status = 'MARGINALLY STABLE';
  } else if (S > 0 && S < 1) {
    status = 'STABLE';
  } else {
    status = 'UNSTABLE';
  }

  const isConfocalLimit = Math.abs(g1) < 0.01 && Math.abs(g2) < 0.01;
  const geometry = classifyGeometry(config, g1, g2, S, status);

  // Free Spectral Range: c / (2L) in MHz (c = 2.99792458e10 cm/s -> 29979.2458 MHz*cm)
  const fsr_MHz = 29979.2458 / (2 * L);

  let w0_cm: number | null = null;
  let z0_cm: number | null = null;
  let zR_cm: number | null = null;
  let modeConfined = false;

  // Compute Gaussian TEM00 mode strictly when confined (Confocal limit or strictly inside 0 < S < 1 away from singularities)
  if (isConfocalLimit) {
    w0_cm = Math.sqrt((L * lambda_cm) / (2 * Math.PI));
    z0_cm = L / 2;
    zR_cm = (Math.PI * w0_cm * w0_cm) / lambda_cm;
    modeConfined = Number.isFinite(w0_cm) && w0_cm > 0 && Number.isFinite(zR_cm) && zR_cm > 0;
  } else if (status !== 'UNSTABLE' && S > 1e-6 && S < 1 - 1e-6 && Math.abs(D) > 1e-6) {
    const insideTerm = ((L * lambda_cm) / Math.PI) * (Math.sqrt(S * (1 - S)) / Math.abs(D));
    if (Number.isFinite(insideTerm) && insideTerm > 0) {
      const candidateW0 = Math.sqrt(insideTerm);
      const candidateZ0 = (L * g2 * (1 - g1)) / D;
      const candidateZR = (Math.PI * candidateW0 * candidateW0) / lambda_cm;
      if (
        Number.isFinite(candidateW0) &&
        candidateW0 > 0 &&
        Number.isFinite(candidateZ0) &&
        Number.isFinite(candidateZR) &&
        candidateZR > 0
      ) {
        w0_cm = candidateW0;
        z0_cm = candidateZ0;
        zR_cm = candidateZR;
        modeConfined = true;
      }
    }
  }

  const beamRadiusAt = (z_cm: number): number | null => {
    if (!modeConfined || w0_cm === null || z0_cm === null || zR_cm === null) {
      return null;
    }
    const dz = (z_cm - z0_cm) / zR_cm;
    const w_cm = w0_cm * Math.sqrt(1 + dz * dz);
    return Number.isFinite(w_cm) ? w_cm * 10 : null; // mm
  };

  const w0_mm = modeConfined && w0_cm !== null ? w0_cm * 10 : null;
  const w1_mm = beamRadiusAt(0);
  const w2_mm = beamRadiusAt(L);
  const divergence_mrad =
    modeConfined && w0_cm !== null ? (lambda_cm / (Math.PI * w0_cm)) * 1000 : null;

  let gouyPhase_deg: number | null = null;
  if (modeConfined) {
    if (isConfocalLimit) {
      gouyPhase_deg = 90;
    } else {
      const sign = g1 < 0 && g2 < 0 ? -1 : 1;
      const clampedCos = Math.max(-1, Math.min(1, sign * Math.sqrt(Math.max(0, Math.min(1, S)))));
      gouyPhase_deg = (Math.acos(clampedCos) * 180) / Math.PI;
    }
  }

  return {
    L_cm: L,
    R1_cm: config.isR1Flat ? null : config.R1,
    R2_cm: config.isR2Flat ? null : config.R2,
    wavelength,
    lambda_cm,
    g1,
    g2,
    S,
    D,
    status,
    geometry,
    isConfocalLimit,
    modeConfined,
    w0_cm,
    w0_mm,
    w1_mm,
    w2_mm,
    z0_cm,
    zR_cm,
    divergence_mrad,
    fsr_MHz,
    gouyPhase_deg,
    beamRadiusAt,
  };
}

export interface RaySegment {
  zStart: number; // normalized [0..1] along L, or slightly outside on escape
  yStart: number; // normalized aperture units [-1..1]
  zEnd: number;
  yEnd: number;
  escaped: boolean;
}

/**
 * Paraxial ABCD ray trace used to animate diverging rays escaping an unstable
 * or unconfined boundary cavity.
 */
export function computeEscapingRayPath(
  L_cm: number,
  R1_cm: number | null,
  R2_cm: number | null,
  initialY: number, // normalized [-0.25..0.25]
  initialSlope: number, // dy/dz in aperture-fraction per cavity-length
  maxBounces = 7
): RaySegment[] {
  const segments: RaySegment[] = [];
  // Scale physical mirror curvature into normalized cavity coordinates (z in [0, 1])
  // Physical reflection: theta' = theta - (2 / R) * y
  // In normalized z' = z / L: d(y)/d(z') = L * theta, so delta(slope) = -(2 * L / R) * y
  const p1 = R1_cm === null ? 0 : (2 * L_cm) / R1_cm;
  const p2 = R2_cm === null ? 0 : (2 * L_cm) / R2_cm;

  let z = 0;
  let y = initialY;
  let slope = initialSlope; // positive means going right (z: 0 -> 1)
  let dir = 1; // +1 going right to M2, -1 going left to M1

  const apertureLimit = 1.0;

  for (let b = 0; b < maxBounces; b++) {
    const nextZ = dir === 1 ? 1 : 0;
    const nextY = y + slope; // over unit cavity length

    // Check if ray escapes vertically past mirror aperture before or at mirror plane
    if (Math.abs(nextY) > apertureLimit) {
      // Find z fraction where |y| hits escape border (1.45) to show dramatic exit
      const escapeYLimit = 1.55;
      const denom = nextY - y;
      let tEscape = 1.15;
      if (Math.abs(denom) > 1e-6) {
        const targetY = denom > 0 ? escapeYLimit : -escapeYLimit;
        tEscape = Math.min(1.45, Math.max(0.25, (targetY - y) / denom));
      }
      const endZ = z + dir * tEscape;
      const endY = y + denom * tEscape;
      segments.push({
        zStart: z,
        yStart: y,
        zEnd: endZ,
        yEnd: endY,
        escaped: true,
      });
      break;
    }

    segments.push({
      zStart: z,
      yStart: y,
      zEnd: nextZ,
      yEnd: nextY,
      escaped: false,
    });

    // Reflect off mirror
    const mirrorPower = dir === 1 ? p2 : p1;
    // Reflects back in opposite z direction; paraxial slope with respect to new forward direction:
    slope = slope - mirrorPower * nextY;
    z = nextZ;
    y = nextY;
    dir = -dir;
  }

  return segments;
}

export function formatMetric(value: number | null, decimals = 3, unit = ''): string {
  if (value === null || !Number.isFinite(value)) {
    return 'N/A (Mode Unconfined)';
  }
  return unit ? `${value.toFixed(decimals)} ${unit}` : value.toFixed(decimals);
}
