// Incoming links. Widget buttons open nomwheel://spin (optionally ?preset=<id>): build that wheel
// and spin it, instead of routing to a screen.
import { parseLaunchUrl } from '@/domain/launch';
import { requestLaunch, showSpinTab } from '@/lib/launch';

export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  const req = parseLaunchUrl(path);
  if (!req) return path;
  if (initial) {
    // Cold start: the app opens on the Spin tab; arm the spin once stores are ready.
    setTimeout(() => requestLaunch(req), 0);
    return '/';
  }
  // Already running: handle it here and don't navigate to a /spin route (there isn't one).
  setTimeout(() => {
    if (requestLaunch(req)) showSpinTab();
  }, 0);
  return null;
}
