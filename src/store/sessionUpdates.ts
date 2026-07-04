import type { BinauralSettings, FadeSettings, SomniSession } from '../domain/types';

export type SessionPatch = Partial<Omit<SomniSession, 'binaural' | 'fade'>> & {
  binaural?: Partial<BinauralSettings>;
  fade?: Partial<FadeSettings>;
};

export function patchSession(session: SomniSession, patch: SessionPatch): SomniSession {
  return {
    ...session,
    ...patch,
    binaural: { ...session.binaural, ...patch.binaural },
    fade: { ...session.fade, ...patch.fade },
  };
}
