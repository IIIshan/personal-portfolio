// Applies the stored theme before first paint (a classic, render-blocking
// script: allowed by CSP script-src 'self'). main.tsx applies it again.
try {
  var t = localStorage.getItem('portfolio-theme')
  if (t === 'light' || t === 'dark') {
    var d = document.documentElement
    d.setAttribute('data-theme', t)
    d.style.colorScheme = t
    var m = document.querySelector('meta[name="theme-color"]')
    if (m && t === 'light') m.setAttribute('content', '#f6f6f6')
  }
} catch (e) {}
