import type { InteractionGates, InteractionType } from './types';

export const INTERACTION_DEFS: {
  type: InteractionType;
  panel: number;
  label: string;
  gateLabel: string;
}[] = [
  { type: 'ask', panel: 0, label: '想一想', gateLabel: '開放「想一想」（關卡 1）' },
  { type: 'quiz', panel: 3, label: '字詞答題', gateLabel: '開放「字詞答題」（關卡 4）' },
  { type: 'match', panel: 4, label: '看圖配詩', gateLabel: '開放「看圖配詩」（關卡 5）' },
  { type: 'gift_card', panel: 6, label: '贈言提交', gateLabel: '開放「贈言貼牆」（關卡 7）' },
];

export function defaultInteractionGates(): InteractionGates {
  return { ask: false, quiz: false, match: false, gift_card: false };
}