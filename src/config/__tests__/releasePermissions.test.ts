declare function require(moduleName: string): any;
declare const __dirname: string;

const { readFileSync } = require('fs') as any;
const { resolve } = require('path') as any;

describe('release permissions', () => {
  it('does not request microphone access for the current release app', () => {
    const configPath = resolve(__dirname, '../../../app.json');
    const appJson = JSON.parse(readFileSync(configPath, 'utf8'));
    const configText = JSON.stringify(appJson);

    expect(configText).not.toMatch(/microphonePermission/i);
    expect(configText).not.toContain('Allow Somni to record custom relaxation sounds.');
  });
});
