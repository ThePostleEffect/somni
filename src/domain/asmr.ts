export type AsmrVoice = 'none' | 'soft-whisper' | 'breathy-whisper' | 'calm-spoken' | 'personal-attention';
export type ComfortFilter = 'no-mouth-sounds' | 'no-sudden-sounds' | 'no-intense-whispering' | 'no-close-ear' | 'no-talking';

export interface AsmrRequest {
  prompt: string;
  durationMinutes: number;
  voice: AsmrVoice;
  triggers: string[];
  comfortFilters: ComfortFilter[];
}

export interface AsmrPlanStage {
  id: string;
  name: string;
  durationMinutes: number;
  triggers: string[];
  stereo: 'left' | 'center' | 'right' | 'alternating';
}

export interface AsmrPlan extends AsmrRequest { id: string; title: string; stages: AsmrPlanStage[] }

const SPEECH = new Set(['whispering', 'ear-to-ear-whisper', 'sleep-story', 'counting-down', 'repeated-phrases', 'personal-attention']);

export function generateAsmrPlan(request: AsmrRequest): AsmrPlan {
  const durationMinutes = Math.max(5, Math.round(request.durationMinutes));
  let triggers = [...new Set(request.triggers)];
  if (request.comfortFilters.includes('no-mouth-sounds')) triggers = triggers.filter((item) => item !== 'mouth-sounds');
  if (request.comfortFilters.includes('no-talking')) triggers = triggers.filter((item) => !SPEECH.has(item));
  if (request.comfortFilters.includes('no-close-ear')) triggers = triggers.filter((item) => item !== 'ear-to-ear-whisper');
  if (request.comfortFilters.includes('no-sudden-sounds')) triggers = triggers.filter((item) => item !== 'crinkle-sounds' && item !== 'scissors');
  if (/rain/i.test(request.prompt) && !triggers.includes('rain-on-window')) triggers.push('rain-on-window');
  if (/page|library|book/i.test(request.prompt) && !triggers.includes('page-turning')) triggers.push('page-turning');
  if (triggers.length === 0) triggers = ['rain-on-window'];
  const voice = request.comfortFilters.includes('no-talking') ? 'none' : request.voice;
  const weights = [0.12, 0.22, 0.26, 0.24];
  const durations = weights.map((weight) => Math.max(1, Math.round(durationMinutes * weight)));
  durations.push(durationMinutes - durations.reduce((sum, value) => sum + value, 0));
  const names = ['Settle in', 'Gentle attention', 'Rhythmic comfort', 'Quiet drift', 'Sleep landing'];
  const stages = names.map((name, index) => ({
    id: `asmr-stage-${index + 1}`,
    name,
    durationMinutes: durations[index],
    triggers: index === names.length - 1 ? [...triggers.slice(0, 1), 'rain-on-window'] : [triggers[index % triggers.length]],
    stereo: (index % 3 === 1 ? 'left' : index % 3 === 2 ? 'right' : index === 3 ? 'alternating' : 'center') as AsmrPlanStage['stereo'],
  }));
  return { ...request, id: `asmr-${Date.now()}`, title: request.prompt.trim() || 'My ASMR session', durationMinutes, voice, triggers, stages };
}
