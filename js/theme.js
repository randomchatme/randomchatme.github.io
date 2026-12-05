// Runs early (before CSS paints) so there's no light/dark flash.
// Exposes window.rcToggleTheme() for any page's toggle button.
(function () {
  const saved = localStorage.getItem('rc_theme');
  const theme = saved === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', theme);

  window.rcToggleTheme = function () {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('rc_theme', next);
    document.querySelectorAll('.theme-toggle').forEach((btn) => {
      btn.textContent = next === 'light' ? '🌙' : '☀️';
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    const theme = document.documentElement.getAttribute('data-theme');
    document.querySelectorAll('.theme-toggle').forEach((btn) => {
      btn.textContent = theme === 'light' ? '🌙' : '☀️';
      btn.addEventListener('click', window.rcToggleTheme);
    });
  });
})();
