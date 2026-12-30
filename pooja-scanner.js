(() => {
  const dialog = document.getElementById('scanner');
  const video = document.getElementById('scanVideo');
  const result = document.getElementById('scanResult');
  const next = document.getElementById('scanNext');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  let session = 0;
  let timer;

  function stopCamera() {
    clearTimeout(timer);
    video.srcObject?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    video.hidden = true;
  }

  function finish(message, valid = false) {
    stopCamera();
    result.textContent = message;
    result.classList.toggle('valid', valid);
    next.hidden = false;
  }

  async function verify(data, id) {
    stopCamera();
    const match = /^GN2027:([a-f0-9]{32,64})$/.exec(data);
    if (!match) return finish('Unrecognized QR. Scan the dinner coupon issued by the Cultural Team.');
    result.textContent = 'Checking approval...';
    try {
      const response = await fetch('/api/pooja-coupon?token=' + match[1], { cache: 'no-store' });
      if (id !== session) return;
      if (response.status === 404) return finish('Coupon not found or no longer approved.');
      if (!response.ok) throw new Error();
      const { coupon } = await response.json();
      if (id !== session) return;
      finish(`Approved coupon · ${coupon.couponCode}\n${coupon.fullName} · ${coupon.familyMemberCount} people\nWing ${coupon.wing} · Flat ${coupon.flatNumber}\nThis check does not record meal collection.`, true);
    } catch {
      if (id === session) finish('Unable to verify. Check your connection and scan again.');
    }
  }

  function readFrame(id) {
    if (id !== session) return;
    try {
      if (video.readyState >= 2 && video.videoWidth) {
        const ratio = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.round(video.videoWidth * ratio);
        canvas.height = Math.round(video.videoHeight * ratio);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'dontInvert' });
        if (code) return verify(code.data, id);
      }
      timer = setTimeout(() => readFrame(id), 200);
    } catch {
      finish('Could not read the camera. Search the dashboard by coupon serial instead.');
    }
  }

  async function start() {
    const id = ++session;
    if (!dialog.open) dialog.showModal();
    next.hidden = true;
    result.classList.remove('valid');
    result.textContent = 'Allow camera access to scan a dinner coupon.';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (id !== session || !dialog.open) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      if (id !== session) return;
      result.textContent = 'Center the coupon QR code in the camera view.';
      readFrame(id);
    } catch {
      if (id === session) finish('Camera unavailable. Use HTTPS and allow camera access, or search the dashboard by coupon serial.');
    }
  }

  function closeScanner() {
    session++;
    stopCamera();
    result.textContent = '';
    dialog.close();
  }
  document.getElementById('scanCoupon').addEventListener('click', start);
  next.addEventListener('click', start);
  document.getElementById('closeScan').addEventListener('click', closeScanner);
  dialog.addEventListener('cancel', closeScanner);
  window.addEventListener('pagehide', closeScanner);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) closeScanner();
  });
})();
