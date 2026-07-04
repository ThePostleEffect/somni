export function startHomePreset(id: string, actions: { startSession: (id: string) => void | Promise<void>; openPlayer?: () => void }) {
  void actions.startSession(id);
}
