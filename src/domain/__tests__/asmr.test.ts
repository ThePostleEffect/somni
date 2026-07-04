import { generateAsmrPlan } from '../asmr';

describe('generateAsmrPlan', () => {
  it('creates a complete plan matching the requested duration', () => {
    const plan = generateAsmrPlan({ prompt: 'A cozy library with rain and page turning', durationMinutes: 30, voice: 'soft-whisper', triggers: ['rain-on-window', 'page-turning', 'tapping'], comfortFilters: [] });
    expect(plan.stages.reduce((sum, stage) => sum + stage.durationMinutes, 0)).toBe(30);
    expect(plan.stages.some((stage) => stage.triggers.includes('page-turning'))).toBe(true);
  });

  it('removes speech and mouth sounds when comfort filters require it', () => {
    const plan = generateAsmrPlan({ prompt: 'Whisper and mouth sounds', durationMinutes: 20, voice: 'soft-whisper', triggers: ['whispering', 'mouth-sounds', 'rain-on-window'], comfortFilters: ['no-talking', 'no-mouth-sounds'] });
    expect(plan.voice).toBe('none');
    expect(plan.stages.flatMap((stage) => stage.triggers)).not.toEqual(expect.arrayContaining(['whispering', 'mouth-sounds']));
  });
});
