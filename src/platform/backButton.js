// Visibility belongs to App, so an outgoing animated screen cannot hide the
// back button already configured by the next route.
export function subscribeBackButton(sdk, callback) {
  if (sdk?.BackButton?.onClick && sdk.BackButton.offClick) {
    sdk.BackButton.onClick(callback);
    return () => sdk.BackButton.offClick(callback);
  }
  sdk?.onEvent?.('backButtonClicked', callback);
  return () => sdk?.offEvent?.('backButtonClicked', callback);
}
