function waitForState(target: EventTarget, event: string, isReady: () => boolean, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    function finish() {
      target.removeEventListener(event, checkState);
      signal.removeEventListener('abort', finish);
      resolve();
    }

    function checkState() {
      if (isReady()) finish();
    }

    if (signal.aborted || isReady()) {
      resolve();
      return;
    }

    target.addEventListener(event, checkState);
    signal.addEventListener('abort', finish, { once: true });
  });
}

async function activateUpdate(workers: ServiceWorkerContainer, signal: AbortSignal) {
  const registration = await workers.getRegistration();
  if (!registration || signal.aborted) return;

  if (navigator.onLine) {
    // An update check can fail while a previously downloaded version is still ready.
    await registration.update().catch(() => undefined);
  }
  if (signal.aborted) return;

  const installing = registration.installing;
  if (installing) {
    await waitForState(installing, 'statechange', () => installing.state !== 'parsed' && installing.state !== 'installing', signal);
  }

  const waiting = registration.waiting;
  if (!waiting || signal.aborted) return;
  const previous = workers.controller;
  const controllerChanged = waitForState(workers, 'controllerchange', () => workers.controller !== previous, signal);
  waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
  await controllerChanged;
}

export async function reloadApp(saveForReload: () => void) {
  const deadline = new AbortController();
  const signal = deadline.signal;
  const timeout = window.setTimeout(() => deadline.abort(), 5000);

  try {
    if ('serviceWorker' in navigator) {
      const timedOut = new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }));
      await Promise.race([activateUpdate(navigator.serviceWorker, signal), timedOut]);
    }
  } catch {
    // Reload with the available version if the update check fails.
  } finally {
    window.clearTimeout(timeout);
    deadline.abort();
  }

  saveForReload();
  window.location.reload();
}
