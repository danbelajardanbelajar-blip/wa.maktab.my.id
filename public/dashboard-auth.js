function createDashboardAuth(el, { onExpired, onSignedIn }) {
  try { localStorage.removeItem('wa_app_password'); } catch { /* Storage can be unavailable. */ }

  async function apiFetch(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: { ...(options.body && { 'Content-Type': 'application/json' }), ...options.headers },
    });
    if (response.status === 401) {
      onExpired();
      if (el.authModal.classList.contains('hidden')) {
        el.authModal.classList.remove('hidden');
        el.authPasswordInput.focus();
      }
      throw new Error('Unauthorized');
    }
    return response;
  }

  async function login() {
    if (el.authSubmitBtn.disabled) return;
    el.authSubmitBtn.disabled = true;
    el.authError.classList.add('hidden');
    try {
      const response = await fetch('/api/auth/session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: el.authPasswordInput.value,
          remember: Boolean(document.getElementById('authRemember')?.checked),
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Belum bisa masuk. Coba lagi.');
      }
      el.authPasswordInput.value = '';
      await onSignedIn();
      el.authModal.classList.add('hidden');
    } catch (error) {
      el.authError.textContent = error.message === 'Unauthorized'
        ? 'Sesi tidak dapat dibuka. Coba lagi.'
        : error instanceof TypeError ? 'Koneksi bermasalah. Coba lagi.' : error.message;
      el.authError.classList.remove('hidden');
    } finally {
      el.authSubmitBtn.disabled = false;
    }
  }

  el.authSubmitBtn.addEventListener('click', login);
  el.authPasswordInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    void login();
  });

  async function logout() {
    const response = await apiFetch('/api/auth/session', { method: 'DELETE' });
    if (!response.ok) throw new Error('Gagal keluar dari dashboard.');
    location.reload();
  }

  return { apiFetch, logout };
}
