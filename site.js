'use strict';

// Each direct language entry has its own canonical URL. Manual language
// changes remove the URL override and return to the automatic entry.
if (location.hostname === 'peterkuo.github.io') {
  const canonical = document.createElement('link');
  canonical.rel = 'canonical';
  function syncCanonical() {
    const lang = matchLanguage(new URLSearchParams(location.search).get('lang')) || 'x-default';
    canonical.href = document.querySelector('link[hreflang="' + lang + '"]').href;
  }
  syncCanonical();
  document.head.append(canonical);
  document.getElementById('language').addEventListener('change', syncCanonical);
}

function canApplyUpdate() {
  return round.end === null;
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  button.hidden = false;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
        // Only reload while the person who requested the update is still here.
        if (document.visibilityState === 'visible' && document.querySelector('dialog').open &&
            canApplyUpdate()) location.reload();
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}
