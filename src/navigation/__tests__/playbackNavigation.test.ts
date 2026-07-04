import { startHomePreset } from '../playbackNavigation';

describe('startHomePreset', () => {
  it('starts the selected session without opening the modal player', () => {
    const startSession = jest.fn();
    const openPlayer = jest.fn();

    startHomePreset('sleep', { startSession, openPlayer });

    expect(startSession).toHaveBeenCalledWith('sleep');
    expect(openPlayer).not.toHaveBeenCalled();
  });
});
