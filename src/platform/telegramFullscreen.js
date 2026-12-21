// Telegram opens Mini Apps on desktop in a phone-sized window. Fullscreen gives
// the wide layout room; on phones it would hide Telegram's header, so skip it.
const DESKTOP_PLATFORMS = ['tdesktop', 'macos', 'weba', 'webk'];

// Marks <html> while fullscreen so CSS can pad around Telegram's overlaid
// buttons (see App.css), and requests fullscreen on desktop clients.
export function enableDesktopFullscreen(webApp) {
  if (!webApp?.isVersionAtLeast?.('8.0')) return;

  const sync = () => {
    document.documentElement.toggleAttribute('data-tg-fullscreen', !!webApp.isFullscreen);
  };
  webApp.onEvent('fullscreenChanged', sync);
  sync();

  if (DESKTOP_PLATFORMS.includes(webApp.platform) && !webApp.isFullscreen) {
    webApp.requestFullscreen();
  }
}
