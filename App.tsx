export type BreathingPhase = 'INHALE' | 'HOLD_FULL' | 'EXHALE' | 'HOLD_EMPTY';

export interface BreathingSettings {
  inhale: number;
  holdFull: number;
  exhale: number;
  holdEmpty: number;
  hapticFeedback: boolean;
  soundCues: boolean;
  currentTechnique: string;
}

export const TECHNIQUES = {
  BOX: { name: 'Box Breathing', inhale: 4, holdFull: 4, exhale: 4, holdEmpty: 4 },
  RELAX: { name: '4-7-8 Technique', inhale: 4, holdFull: 7, exhale: 8, holdEmpty: 0 },
  EQUAL: { name: 'Equal Breath', inhale: 5, holdFull: 0, exhale: 5, holdEmpty: 0 },
  POWER: { name: 'Power Breath', inhale: 1, holdFull: 0, exhale: 1, holdEmpty: 0 },
};

export const DEFAULT_SETTINGS: BreathingSettings = {
  ...TECHNIQUES.BOX,
  hapticFeedback: true,
  soundCues: true,
  currentTechnique: 'Box Breathing',
};

export type ViewTab = 'BREATH' | 'LIBRARY' | 'SETTINGS';
