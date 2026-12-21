import { describe, it, expect, vi, afterEach } from 'vitest';
import { enableFullscreen } from '../telegramFullscreen';

const makeWebApp = ({ platform = 'tdesktop', version = true, isFullscreen = false } = {}) => {
  const handlers = {};
  return {
    platform,
    isFullscreen,
    isVersionAtLeast: vi.fn(() => version),
    onEvent: vi.fn((name, fn) => { handlers[name] = fn; }),
    requestFullscreen: vi.fn(),
    fire: (name) => handlers[name]?.(),
  };
};

describe('enableFullscreen', () => {
  afterEach(() => document.documentElement.removeAttribute('data-tg-fullscreen'));

  it.each(['tdesktop', 'macos', 'weba', 'webk', 'ios', 'android'])('requests fullscreen on %s', (platform) => {
    const webApp = makeWebApp({ platform });
    enableFullscreen(webApp);
    expect(webApp.requestFullscreen).toHaveBeenCalledOnce();
  });

  it('does nothing on clients older than Bot API 8.0', () => {
    const webApp = makeWebApp({ version: false });
    enableFullscreen(webApp);
    expect(webApp.requestFullscreen).not.toHaveBeenCalled();
    expect(webApp.onEvent).not.toHaveBeenCalled();
  });

  it('does nothing without the Telegram SDK', () => {
    expect(() => enableFullscreen(undefined)).not.toThrow();
  });

  it('tracks fullscreen state on <html>', () => {
    const webApp = makeWebApp();
    enableFullscreen(webApp);
    expect(document.documentElement.hasAttribute('data-tg-fullscreen')).toBe(false);

    webApp.isFullscreen = true;
    webApp.fire('fullscreenChanged');
    expect(document.documentElement.hasAttribute('data-tg-fullscreen')).toBe(true);

    webApp.isFullscreen = false;
    webApp.fire('fullscreenChanged');
    expect(document.documentElement.hasAttribute('data-tg-fullscreen')).toBe(false);
  });

  it('does not request again when already fullscreen', () => {
    const webApp = makeWebApp({ isFullscreen: true });
    enableFullscreen(webApp);
    expect(webApp.requestFullscreen).not.toHaveBeenCalled();
    expect(document.documentElement.hasAttribute('data-tg-fullscreen')).toBe(true);
  });
});
