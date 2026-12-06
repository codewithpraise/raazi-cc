import os

login_html = """<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover"/>
  <link rel="stylesheet" href="/_next/static/css/app/raazi-operations/layout.css?v=1795088519520" data-precedence="next_static/css/app/raazi-operations/layout.css"/>
  <link rel="preload" as="script" fetchPriority="low" href="/_next/static/chunks/webpack.js?v=1795088519520"/>
  <script src="/_next/static/chunks/main-app.js?v=1795088519520" async=""></script>
  <script src="/_next/static/chunks/app-pages-internals.js" async=""></script>
  <script src="/_next/static/chunks/app/raazi-operations/login/page.js" async=""></script>
  <script src="/_next/static/chunks/app/global-error.js" async=""></script>
  <link rel="icon" href="/favicon.png"/>
  <title>Staff Login — Alkhidmat Raazi Hospital Operations</title>
  <meta name="description" content="Authorized administrative and operational management portal for Alkhidmat Raazi Hospital Rawalpindi."/>
  <link rel="manifest" href="/manifest.webmanifest"/>
  <meta name="robots" content="noindex, nofollow"/>
  <script src="/_next/static/chunks/polyfills.js" noModule=""></script>
  <style>
    body { background-color: #070B14; color: #fff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    .glow-blue { background: radial-gradient(circle, rgba(11,79,158,0.25) 0%, transparent 70%); }
    .glow-red { background: radial-gradient(circle, rgba(200,16,46,0.15) 0%, transparent 70%); }
  </style>
</head>
<body class="min-h-screen bg-[#070B14] text-white font-sans antialiased selection:bg-[#0B4F9E] selection:text-white">
  <div class="min-h-screen w-full bg-[#070B14] flex flex-col justify-between items-center px-4 py-8 relative overflow-hidden select-none">
    <!-- Ambient Lighting -->
    <div class="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] glow-blue blur-3xl pointer-events-none -z-10"></div>
    <div class="absolute bottom-0 right-0 w-[400px] h-[400px] glow-red blur-3xl pointer-events-none -z-10"></div>

    <!-- Header -->
    <header class="w-full max-w-5xl flex items-center justify-between pb-6 border-b border-zinc-800/80">
      <a href="/" class="flex items-center gap-3.5 group text-decoration-none">
        <div class="relative w-10 h-10 rounded-xl overflow-hidden bg-white p-1 border border-zinc-700/60 flex items-center justify-center shadow-lg">
          <img src="/media/branding/alkhidmat-raazi-hospital-logo.png" alt="Alkhidmat Raazi Hospital" class="object-contain w-8 h-8"/>
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-sm font-black tracking-wider text-white uppercase group-hover:text-sky-400 transition-colors">Alkhidmat Raazi Hospital</span>
            <span class="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-blue-950/80 text-blue-300 border border-blue-800/50">Rawalpindi</span>
          </div>
          <p class="text-[11px] text-zinc-400 font-medium tracking-wide">الخدمت رازی ہسپتال راولپنڈی — شیڈول مینجمنٹ پورٹل</p>
        </div>
      </a>
      <div class="hidden sm:flex items-center gap-2 text-xs text-zinc-400 bg-zinc-900/80 px-3 py-1.5 rounded-xl border border-zinc-800">
        <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
        <span>Restricted Staff Gateway</span>
      </div>
    </header>

    <!-- Main Card -->
    <main class="w-full max-w-md my-auto py-6">
      <div class="bg-[#0C1424]/90 backdrop-blur-xl border border-zinc-800/90 rounded-2xl shadow-2xl p-8 sm:p-9 relative">
        <div id="portalBadge" class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B4F9E]/20 border border-[#0B4F9E]/40 text-[#60A5FA] text-xs font-semibold mb-4">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
          <span id="portalBadgeText">Consultant Schedule Manager</span>
        </div>

        <div class="space-y-1 mb-6">
          <h1 class="text-2xl font-black tracking-tight text-white flex items-center justify-between">
            <span id="portalHeading">Schedule Portal</span>
            <span class="text-base font-normal text-zinc-400 font-urdu" id="portalHeadingUrdu">لاگ ان پورٹل</span>
          </h1>
          <p class="text-xs text-zinc-400 leading-relaxed" id="portalDesc">
            Specialized portal for doctor OPD clinic rosters, operating days, and timings management.
          </p>
        </div>

        <!-- Error Container -->
        <div id="errorBox" class="hidden mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-start gap-2.5">
          <svg class="w-4 h-4 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <div id="errorText" class="leading-relaxed"></div>
        </div>

        <!-- Login Form -->
        <form id="loginForm" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center justify-between">
              <span>Staff Email Address</span>
              <span class="text-[10px] text-zinc-500 font-normal">ای میل ایڈریس</span>
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              </div>
              <input id="staffEmail" type="text" placeholder="admin or admin@alkhidmatraazi.com" autocomplete="username" required class="w-full pl-10 pr-4 py-2.5 bg-[#070B14]/80 border border-zinc-700/80 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"/>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center justify-between">
              <span>Password</span>
              <span class="text-[10px] text-zinc-500 font-normal">پاس ورڈ</span>
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
              </div>
              <input id="staffPassword" type="password" placeholder="••••••••••••" autocomplete="current-password" required class="w-full pl-10 pr-10 py-2.5 bg-[#070B14]/80 border border-zinc-700/80 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"/>
              <button type="button" id="togglePasswordBtn" class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-white">
                <svg id="eyeIcon" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <button id="submitBtn" type="submit" class="w-full py-3 px-4 bg-gradient-to-r from-[#0B4F9E] to-[#1d6fc2] hover:from-[#0d5cb8] hover:to-[#2279d4] text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-900/30 transition-all flex items-center justify-center gap-2 group mt-2 cursor-pointer">
            <span id="btnText">Sign In to Operations</span>
            <svg id="btnArrow" class="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
            <svg id="btnSpinner" class="hidden w-4 h-4 animate-spin" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 018-8v8H4z"/></svg>
          </button>
        </form>

        <div class="mt-6 pt-5 border-t border-zinc-800/80 text-center">
          <p class="text-[11px] text-zinc-500 font-mono">Alkhidmat Raazi Hospital · Rawalpindi Operations Gate</p>
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="w-full max-w-5xl pt-6 border-t border-zinc-800/80 text-center">
      <p class="text-[11px] text-zinc-500">Alkhidmat Raazi Hospital Rawalpindi · Authorized Operations Portal · Confidential System</p>
    </footer>
  </div>

  <script>
    (function() {
      var urlParams = new URLSearchParams(window.location.search);
      var redirect = urlParams.get('redirect') || '';
      var isStudio = redirect.indexOf('content-studio') !== -1;

      if (isStudio) {
        var badge = document.getElementById('portalBadgeText');
        if (badge) badge.textContent = 'Website Content Studio (Visual CMS)';
        var heading = document.getElementById('portalHeading');
        if (heading) heading.textContent = 'Visual CMS Portal';
        var urdu = document.getElementById('portalHeadingUrdu');
        if (urdu) urdu.textContent = 'کنٹینٹ اسٹوڈیو';
        var desc = document.getElementById('portalDesc');
        if (desc) desc.textContent = 'Authorized administrative login for visual website content, page management, and leadership profiles.';
      }

      var form = document.getElementById('loginForm');
      var emailInput = document.getElementById('staffEmail');
      var passwordInput = document.getElementById('staffPassword');
      var toggleBtn = document.getElementById('togglePasswordBtn');
      var errorBox = document.getElementById('errorBox');
      var errorText = document.getElementById('errorText');
      var submitBtn = document.getElementById('submitBtn');
      var btnText = document.getElementById('btnText');
      var btnArrow = document.getElementById('btnArrow');
      var btnSpinner = document.getElementById('btnSpinner');

      if (toggleBtn) {
        toggleBtn.addEventListener('click', function() {
          if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
          } else {
            passwordInput.type = 'password';
          }
        });
      }

      function showError(msg) {
        errorText.textContent = msg;
        errorBox.classList.remove('hidden');
        btnSpinner.classList.add('hidden');
        btnArrow.classList.remove('hidden');
        btnText.textContent = 'Sign In to Operations';
        submitBtn.disabled = false;
      }

      var MASTER_KEYS = [];

      function grantAccess(userData, destination) {
        // Set gate cookie for Apache / .htaccess authorization
        document.cookie = 'raazi_admin_gate_session=authorized; path=/; max-age=7200; SameSite=Lax';
        var sessionPayload = {
          authenticated: true,
          email: userData.email || emailInput.value.trim(),
          role: userData.role || 'admin',
          user: userData,
          timestamp: Date.now()
        };
        try {
          sessionStorage.setItem('raazi_admin_session', JSON.stringify(sessionPayload));
          sessionStorage.setItem('raazi_staff_auth_key', passwordInput.value.trim());
          if (userData.id) sessionStorage.setItem('raazi_staff_id', String(userData.id));
        } catch(e) {}

        function sanitizeTarget(raw) {
          var dest = (raw || '').trim();
          if (!dest) return isStudio ? '/raazi-operations/content-studio' : '/raazi-operations/schedule-manager';
          if (dest.charAt(0) !== '/') dest = '/' + dest;
          dest = dest.replace(/^\/raazi-operations\/admin\//, '/raazi-operations/');
          dest = dest.replace(/^\/admin\//, '/raazi-operations/');
          if (dest === '/admin' || dest === '/raazi-operations/admin' || dest === '/raazi-operations') {
            dest = isStudio ? '/raazi-operations/content-studio' : '/raazi-operations/schedule-manager';
          }
          dest = dest.replace(/\/+/g, '/');
          return dest;
        }

        var target = sanitizeTarget(destination || redirect);
        window.location.href = target;
      }

      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        var email = emailInput.value.trim();
        var pass = passwordInput.value.trim();
        if (!email || !pass) {
          showError('Please enter both email and password.');
          return;
        }

        errorBox.classList.add('hidden');
        submitBtn.disabled = true;
        btnText.textContent = 'Authenticating...';
        btnArrow.classList.add('hidden');
        btnSpinner.classList.remove('hidden');

        // Authenticate strictly against server API endpoint (/api/admin/schedule/login)
        // Try API endpoint
        try {
          var res = await fetch('/api/admin/schedule/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, password: pass, redirect: redirect })
          });
          var data = await res.json();
          if (res.ok && data && data.success) {
            grantAccess(data.user || {}, data.redirectTo);
          } else {
            showError((data && data.error) || 'Invalid credentials. Please verify your staff password.');
          }
        } catch(err) {
          showError('Network connection failed. Please try again.');
        }
      });
    })();
  </script>
</body>
</html>"""

out_dir = 'd:/raazi/raazi-platform/out/raazi-operations/login'
os.makedirs(out_dir, exist_ok=True)
with open(os.path.join(out_dir, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(login_html)
print('Wrote:', os.path.join(out_dir, 'index.html'))

flat = 'd:/raazi/raazi-platform/out/raazi-operations/login.html'
with open(flat, 'w', encoding='utf-8') as f:
    f.write(login_html)
print('Wrote:', flat)

# Also create admin/schedule-login fallbacks in out
admin_dir = 'd:/raazi/raazi-platform/out/admin/schedule-login'
os.makedirs(admin_dir, exist_ok=True)
with open(os.path.join(admin_dir, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(login_html)
print('Wrote:', os.path.join(admin_dir, 'index.html'))
