'use strict';

(function initPWA() {
  let deferredPrompt = null;
  let waitingWorker = null;
  let refreshing = false;

  const installBtn = document.getElementById('installBtn');
  const netBadge = document.getElementById('netBadge');
  const updateBar = document.getElementById('pwaUpdate');
  const updateNowBtn = document.getElementById('pwaUpdateBtn');
  const updateDismissBtn = document.getElementById('pwaDismissBtn');

  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  function updateNetStatus() {
    if (!netBadge) return;
    if (navigator.onLine) {
      netBadge.textContent = 'Online';
      netBadge.className = 'net-badge online';
      netBadge.title = 'Connected. All data is also saved locally on this device.';
    } else {
      netBadge.textContent = 'Offline (Local Save Active)';
      netBadge.className = 'net-badge offline';
      netBadge.title = 'Working offline. All marks and student records are saved locally.';
    }
  }

  function updateInstallUI() {
    if (!installBtn) return;
    if (isStandalone()) {
      installBtn.textContent = '✓ Installed';
      installBtn.disabled = true;
      installBtn.title = 'App is running in standalone installed mode';
      return;
    }
    installBtn.disabled = false;
    installBtn.textContent = deferredPrompt ? '📲 Install App' : '📲 Install Guide';
    installBtn.title = deferredPrompt
      ? 'Install Class X IA Folios on this device'
      : 'View instructions to install this app on Windows or Android';
  }

  function showInstallHelp() {
    const dlg = document.getElementById('sdlg');
    if (!dlg) return;
    const isFile = window.location.protocol === 'file:';
    dlg.innerHTML = `
      <h3>📲 Install Class X Internal Assessment Folios</h3>
      ${isFile ? `<p class="gerr">⚠ You opened this app directly from a local file (<code>file://</code>). Browsers require serving the folder over <b>HTTPS</b> or <b>http://localhost</b> to enable one-click PWA installation and offline Service Worker caching.</p>` : ''}
      <div class="fg" style="grid-template-columns:1fr;gap:10px">
        <div class="uni" style="margin:0">
          <b>Windows 10 / 11 (Microsoft Edge or Google Chrome)</b>
          <ol style="margin:6px 0 0;padding-left:18px;font-weight:500">
            <li>Open the app URL in Chrome or Edge.</li>
            <li>Click the <b>Install</b> icon (⊕ / computer icon) on the right side of the address bar, or open menu <b>⋮ / … → Apps → Install this site as an app</b>.</li>
            <li>Click <b>Install</b>. It will open in its own window and appear in the Start Menu.</li>
          </ol>
        </div>
        <div class="uni" style="margin:0;background:#fff8e1;border-color:#e0a800">
          <b>Android Smartphone / Tablet (Google Chrome)</b>
          <ol style="margin:6px 0 0;padding-left:18px;font-weight:500">
            <li>Open the app URL in Chrome on Android.</li>
            <li>Tap the <b>⋮</b> menu in the top-right corner.</li>
            <li>Tap <b>Install app</b> (or <b>Add to Home screen</b>) and confirm.</li>
          </ol>
        </div>
      </div>
      <p style="margin-top:12px"><button type="button" class="pri" onclick="document.getElementById('sdlg').close()">Close</button></p>
    `;
    if (!dlg.open) dlg.showModal();
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    updateInstallUI();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    updateInstallUI();
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (isStandalone()) return;
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          deferredPrompt = null;
        }
        updateInstallUI();
      } else {
        showInstallHelp();
      }
    });
  }

  function showUpdateBanner(worker) {
    waitingWorker = worker;
    if (updateBar) updateBar.style.display = 'flex';
  }

  if (updateNowBtn) {
    updateNowBtn.addEventListener('click', () => {
      if (waitingWorker) {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      }
    });
  }

  if (updateDismissBtn) {
    updateDismissBtn.addEventListener('click', () => {
      if (updateBar) updateBar.style.display = 'none';
    });
  }

  window.addEventListener('online', updateNetStatus);
  window.addEventListener('offline', updateNetStatus);
  updateNetStatus();
  updateInstallUI();

  // Request persistent storage so local student data is protected from eviction
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }

  // Register Service Worker (only on http/https origins; skip file:// cleanly)
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js', { scope: './' })
        .then(reg => {
          if (reg.waiting) {
            showUpdateBanner(reg.waiting);
          }

          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                showUpdateBanner(newWorker);
              }
            });
          });

          // Periodic update check when online
          setInterval(() => {
            if (navigator.onLine) reg.update().catch(() => {});
          }, 30 * 60 * 1000);
        })
        .catch(err => {
          console.warn('[PWA] Service Worker registration skipped:', err);
        });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    });
  }
})();
