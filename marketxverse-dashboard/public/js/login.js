const form = document.getElementById('login-form');
const errorEl = document.getElementById('login-error');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.hidden = true;

  const password = document.getElementById('password').value;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });

    const data = await res.json();

    if (res.ok && data.success) {
      window.location.href = '/dashboard';
    } else {
      errorEl.textContent = data.error || 'Incorrect password, try again.';
      errorEl.hidden = false;
    }
  } catch (err) {
    errorEl.textContent = 'Could not reach the server. Please try again.';
    errorEl.hidden = false;
  }
});
