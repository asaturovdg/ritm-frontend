import { describe, it, expect, vi, afterEach } from 'vitest';
import { enableDesktopFullscreen } from '../telegramFullscreen';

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

describe('enableDesktopFullscreen', () => {
  afterEach(() => document.documentElement.removeAttribute('data-tg-fullscreen'));

  it.each(['tdesktop', 'macos', 'weba', 'webk'])('requests fullscreen on %s', (platform) => {
    const webApp = makeWebApp({ platform });
    enableDesktopFullscreen(webApp);
    expect(webApp.requestFullscreen).toHaveBeenCalledOnce();
  });

  it.each(['ios', 'android', 'unknown'])('does not request fullscreen on %s', (platform) => {
    const webApp = makeWebApp({ platform });
    enableDesktopFullscreen(webApp);
    expect(webApp.requestFullscreen).not.toHaveBeenCalled();
  });

  it('does nothing on clients older than Bot API 8.0', () => {
    const webApp = makeWebApp({ version: false });
    enableDesktopFullscreen(webApp);
    expect(webApp.requestFullscreen).not.toHaveBeenCalled();
    expect(webApp.onEvent).not.toHaveBeenCalled();
  });

  it('tracks fullscreen state on <html>', () => {
    const webApp = makeWebApp();
    enableDesktopFullscreen(webApp);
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
    enableDesktopFullscreen(webApp);
    expect(webApp.requestFullscreen).not.toHaveBeenCalled();
    expect(document.documentElement.hasAttribute('data-tg-fullscreen')).toBe(true);
  });
});
