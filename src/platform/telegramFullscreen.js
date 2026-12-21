// Opens the Mini App fullscreen on every Telegram client (Bot API 8.0+):
// the whole screen on phones and tablets, room for the wide layout on desktop.
// Marks <html> while fullscreen so CSS can pad around Telegram's overlaid
// buttons and the device cutouts (see App.css).
export function enableFullscreen(webApp) {
  if (!webApp?.isVersionAtLeast?.('8.0')) return;

  const sync = () => {
    document.documentElement.toggleAttribute('data-tg-fullscreen', !!webApp.isFullscreen);
  };
  webApp.onEvent('fullscreenChanged', sync);
  sync();

  if (!webApp.isFullscreen) webApp.requestFullscreen();
}
