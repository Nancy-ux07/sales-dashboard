/**
 * VOYX SALES DASHBOARD - EXECUTIVE CONTROLLER
 * Background Mode Choice: Dark Black (#0B0E14) vs Light White (#F4F6F9)
 * Multi-Accent Colors: Voyx Orange, Crimson Red, Cyberpunk Emerald
 */

(function () {
  let currentData = VoyxDataService.getDefaultData();

  const regionalPayloads = {
    asia: {
      title: "Asia-Pacific (APAC) Telemetry",
      revenue: "₹580.40K",
      orders: "682 eSIM Passes",
      topDest: "Thailand (485 Bookings)",
      latency: "14ms Global Direct"
    },
    europe: {
      title: "Europe (EU) Telemetry",
      revenue: "₹340.20K",
      orders: "395 eSIM Passes",
      topDest: "United Kingdom (280 Bookings)",
      latency: "18ms Global Direct"
    },
    americas: {
      title: "Americas (AMER) Telemetry",
      revenue: "₹220.80K",
      orders: "240 eSIM Passes",
      topDest: "United States (195 Bookings)",
      latency: "22ms Global Direct"
    },
    middleeast: {
      title: "Middle East (MEA) Telemetry",
      revenue: "₹139.00K",
      orders: "165 eSIM Passes",
      topDest: "Dubai (140 Bookings)",
      latency: "12ms Global Direct"
    },
    africa: {
      title: "Africa (AFR) Telemetry",
      revenue: "₹98.50K",
      orders: "115 eSIM Passes",
      topDest: "Egypt (85 Bookings)",
      latency: "28ms Direct Link"
    }
  };

  // Chart Instances
  let dailyChart = null;
  let monthlyChart = null;
  let hourlyChart = null;
  let techSplitChart = null;
  let repDetailChart = null;
  let fullViewChartInstance = null;
  let tvMonthlyChart = null;

  // Large 3D Globe State
  let globeRotX = 0.2;
  let globeRotY = 0;
  let isDraggingGlobe = false;
  let previousMousePos = { x: 0, y: 0 };
  let hotspotScreenPositions = [];

  let currentSortColumn = 'rank';
  let sortDirection = 'asc';
  let userRole = new URLSearchParams(window.location.search).get('role') || localStorage.getItem('voyx_role') || 'admin';

  document.addEventListener('DOMContentLoaded', async () => {
    initUI();
    applyRolePermissions();

    // Auto-sync with live Supabase database
    currentData = await VoyxDataService.syncLiveSupabase();

    initLarge3DGlobe();
    initCharts();
    renderAll();
    setupEventListeners();
  });

  function initUI() {
    // Restore saved mode (dark vs light) & accent theme (orange, red, emerald)
    const savedMode = localStorage.getItem('voyx_mode') || 'dark';
    const savedTheme = localStorage.getItem('voyx_theme') || 'orange';

    setMode(savedMode);
    setTheme(savedTheme);

    if (window.lucide) lucide.createIcons();
  }

  function setMode(modeName) {
    document.documentElement.setAttribute('data-mode', modeName);
    localStorage.setItem('voyx_mode', modeName);

    const iconEl = document.getElementById('modeIcon');
    if (iconEl) {
      if (modeName === 'light') {
        iconEl.setAttribute('data-lucide', 'moon');
      } else {
        iconEl.setAttribute('data-lucide', 'sun');
      }
      if (window.lucide) lucide.createIcons();
    }
  }

  function setTheme(themeName) {
    document.documentElement.setAttribute('data-theme', themeName);
    localStorage.setItem('voyx_theme', themeName);

    document.querySelectorAll('.theme-dot-btn').forEach(btn => {
      if (btn.getAttribute('data-theme-set') === themeName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function applyRolePermissions() {
    const syncBtn = document.getElementById('connectDataBtn');
    const roleBadge = document.getElementById('roleBadgeDisplay');

    if (userRole === 'viewer') {
      if (syncBtn) syncBtn.style.display = 'none';
      if (roleBadge) roleBadge.innerHTML = `<i data-lucide="eye" style="width:10px;height:10px;color:#3B82F6"></i> Public View`;
    } else {
      if (syncBtn) syncBtn.style.display = 'inline-flex';
      if (roleBadge) roleBadge.innerHTML = `<i data-lucide="shield-check" style="width:10px;height:10px;color:#10B981"></i> Admin Master`;
    }
    if (window.lucide) lucide.createIcons();
  }

  /**
   * LARGE INTERACTIVE 3D ORBIT GLOBE WITH CURSOR DRAG & SURFACE HOTSPOTS
   */
  function initLarge3DGlobe() {
    const canvas = document.getElementById('hero3DGlobeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const radius = 130;
    const hotspots3D = [
      { id: 'asia', label: 'Asia (APAC)', lat: 20, lon: 80, color: '#FF5722' },
      { id: 'europe', label: 'Europe (EU)', lat: 50, lon: 10, color: '#3B82F6' },
      { id: 'americas', label: 'Americas (AMER)', lat: 35, lon: -100, color: '#10B981' },
      { id: 'middleeast', label: 'Middle East (MEA)', lat: 25, lon: 55, color: '#8B5CF6' },
      { id: 'africa', label: 'Africa (AFR)', lat: 0, lon: 20, color: '#F59E0B' }
    ];

    function renderGlobe() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const isLightMode = document.documentElement.getAttribute('data-mode') === 'light';

      // Atmosphere Glow Ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 20, 0, Math.PI * 2);
      ctx.fillStyle = isLightMode ? 'rgba(255, 87, 34, 0.08)' : 'rgba(255, 87, 34, 0.04)';
      ctx.fill();

      // Base Globe Sphere
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = isLightMode ? '#E2E8F0' : '#0E131F';
      ctx.strokeStyle = isLightMode ? '#CBD5E1' : '#1F2A40';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      if (!isDraggingGlobe) {
        globeRotY += 0.005;
      }

      // 3D Latitude Parallel Rings
      for (let lat = -60; lat <= 60; lat += 30) {
        const radLat = (lat * Math.PI) / 180;
        const y = cy + Math.sin(radLat) * radius * Math.cos(globeRotX);
        const rLat = Math.cos(radLat) * radius;

        ctx.beginPath();
        ctx.ellipse(cx, y, rLat, rLat * 0.35 * Math.sin(globeRotX + 0.5), 0, 0, Math.PI * 2);
        ctx.strokeStyle = isLightMode ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.08)';
        ctx.stroke();
      }

      // 3D Longitude Meridian Lines
      for (let lon = 0; lon < 360; lon += 30) {
        const radLon = ((lon + (globeRotY * 180 / Math.PI)) * Math.PI) / 180;
        const xOffset = Math.sin(radLon) * radius;

        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(xOffset), radius, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 87, 34, 0.2)';
        ctx.stroke();
      }

      // Project & Render Surface Hotspots
      hotspotScreenPositions = [];

      hotspots3D.forEach(hp => {
        const latRad = (hp.lat * Math.PI) / 180;
        const lonRad = ((hp.lon + (globeRotY * 180 / Math.PI)) * Math.PI) / 180;

        const x = radius * Math.cos(latRad) * Math.sin(lonRad);
        const y = radius * Math.sin(latRad);
        const z = radius * Math.cos(latRad) * Math.cos(lonRad);

        if (z > -20) {
          const screenX = cx + x;
          const screenY = cy - y * Math.cos(globeRotX);

          hotspotScreenPositions.push({ id: hp.id, label: hp.label, x: screenX, y: screenY, color: hp.color });

          ctx.beginPath();
          ctx.arc(screenX, screenY, 12, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 87, 34, 0.25)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(screenX, screenY, 6, 0, Math.PI * 2);
          ctx.fillStyle = hp.color;
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = isLightMode ? '#0F172A' : '#F8FAFC';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.fillText(hp.label, screenX + 10, screenY + 4);
        }
      });

      requestAnimationFrame(renderGlobe);
    }

    renderGlobe();

    canvas.addEventListener('mousedown', (e) => {
      isDraggingGlobe = true;
      previousMousePos = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDraggingGlobe) return;
      const deltaX = e.clientX - previousMousePos.x;
      const deltaY = e.clientY - previousMousePos.y;

      globeRotY += deltaX * 0.008;
      globeRotX += deltaY * 0.008;
      globeRotX = Math.max(-0.8, Math.min(0.8, globeRotX));

      previousMousePos = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => { isDraggingGlobe = false; });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      hotspotScreenPositions.forEach(hp => {
        const dist = Math.hypot(clickX - hp.x, clickY - hp.y);
        if (dist < 20) {
          openRegionDetailModal(hp.id);
        }
      });
    });
  }

  window.openRegionDetailModal = function(regionKey) {
    const payload = regionalPayloads[regionKey] || regionalPayloads.asia;
    const modal = document.getElementById('regionDetailModal');

    document.getElementById('regionModalTitle').textContent = payload.title;
    document.getElementById('regionModalRevenue').textContent = payload.revenue;
    document.getElementById('regionModalOrders').textContent = payload.orders;
    document.getElementById('regionModalTopDest').textContent = payload.topDest;
    document.getElementById('regionModalLatency').textContent = payload.latency;

    modal.classList.add('active');

    if (typeof confetti === 'function') {
      confetti({ particleCount: 30, spread: 50 });
    }
  };

  function renderAll() {
    renderKPIs();
    renderLeaderboard();
    renderDestinations();
    renderKioskTelemetry();
    renderWalletSummary();
    renderSlideshowData();
    updateCharts();
  }

  function renderKPIs() {
    const tp = currentData.today_performance;
    document.getElementById('todayOrders').textContent = tp.orders;
    document.getElementById('todayRevenue').textContent = formatK(tp.revenue);

    const mtd = currentData.june_mtd;
    document.getElementById('mtdOrders').textContent = formatNumber(mtd.orders);
    document.getElementById('mtdRevenue').textContent = formatK(mtd.revenue);

    const prevSame = currentData.prev_month_same_day;
    document.getElementById('prevSameDayOrders').textContent = formatNumber(prevSame.orders);
    document.getElementById('prevSameDayRevenue').textContent = formatK(prevSame.revenue);

    const prevMonth = currentData.prev_month_total;
    document.getElementById('prevMonthOrders').textContent = formatNumber(prevMonth.orders);
    document.getElementById('prevMonthRevenue').textContent = formatK(prevMonth.revenue);
  }

  function renderLeaderboard() {
    const tbody = document.getElementById('leaderboardTbody');
    const searchVal = document.getElementById('leaderboardSearch').value.toLowerCase().trim();
    const filterVal = document.getElementById('targetFilter').value;

    let reps = [...currentData.leaderboard];

    if (searchVal) reps = reps.filter(r => r.name.toLowerCase().includes(searchVal));
    if (filterVal === 'achieved') reps = reps.filter(r => (r.mtdOrders / (r.target || 250)) >= 1.0);
    else if (filterVal === 'pending') reps = reps.filter(r => (r.mtdOrders / (r.target || 250)) < 1.0);

    reps.sort((a, b) => {
      let valA, valB;
      if (currentSortColumn === 'rank') { valA = a.rank; valB = b.rank; }
      else if (currentSortColumn === 'name') { valA = a.name.toLowerCase(); valB = b.name.toLowerCase(); }
      else if (currentSortColumn === 'dayOrders') { valA = a.dayOrders; valB = b.dayOrders; }
      else if (currentSortColumn === 'mtdOrders') { valA = a.mtdOrders; valB = b.mtdOrders; }
      else if (currentSortColumn === 'mtdRevenue') { valA = a.mtdRevenue; valB = b.mtdRevenue; }
      else if (currentSortColumn === 'arpu') { valA = a.arpu; valB = b.arpu; }
      else if (currentSortColumn === 'targetPct') { valA = (a.mtdOrders / (a.target || 250)); valB = (b.mtdOrders / (b.target || 250)); }
      else if (currentSortColumn === 'prevMonth') { valA = a.prevMonth; valB = b.prevMonth; }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    document.getElementById('repCountBadge').textContent = `${reps.length} Reps`;

    tbody.innerHTML = reps.map(rep => {
      const targetGoal = rep.target || 250;
      const targetPct = Math.round((rep.mtdOrders / targetGoal) * 100);
      let progressClass = 'orange';
      if (targetPct >= 100) progressClass = 'green';

      let rankBadgeClass = 'other';
      if (rep.rank === 1) rankBadgeClass = 'top-1';
      else if (rep.rank === 2) rankBadgeClass = 'top-2';
      else if (rep.rank === 3) rankBadgeClass = 'top-3';

      return `
        <tr onclick="openRepDrawer(${rep.id})">
          <td><span class="rank-badge ${rankBadgeClass}">${rep.rank}</span></td>
          <td>
            <div class="rep-cell">
              <div class="rep-avatar">${rep.name.charAt(0).toUpperCase()}</div>
              <span>${rep.name}</span>
            </div>
          </td>
          <td>
            <div style="display:flex;flex-direction:column">
              <span class="bold">${rep.dayOrders}</span>
              <span style="font-size:11px;color:var(--text-muted)">₹${rep.dayRev}K</span>
            </div>
          </td>
          <td><span class="bold">${rep.mtdOrders}</span></td>
          <td><span class="bold text-orange">₹${rep.mtdRevenue}K</span></td>
          <td>₹${rep.arpu}</td>
          <td class="target-progress-cell">
            <div class="target-flex">
              <span>${targetPct}%</span>
              <span class="text-muted">${targetGoal}</span>
            </div>
            <div class="progress-bar-bg">
              <div class="progress-bar-fill ${progressClass}" style="width: ${Math.min(targetPct, 100)}%"></div>
            </div>
          </td>
          <td>${rep.prevMonth}</td>
        </tr>
      `;
    }).join('');
  }

  function renderDestinations() {
    const listEl = document.getElementById('destinationsList');
    const dests = currentData.top_destinations || [];

    document.getElementById('totalDestinationsBadge').textContent = `${dests.length} Active`;

    listEl.innerHTML = dests.map(item => `
      <div class="destination-item">
        <span class="dest-name"><i data-lucide="plane" style="width:14px;height:14px;color:var(--brand-primary)"></i> ${item.destination}</span>
        <span class="dest-count-pill">${item.count}</span>
      </div>
    `).join('');

    if (window.lucide) lucide.createIcons();
  }

  function renderKioskTelemetry() {
    const container = document.getElementById('kioskStatusContainer');
    if (!container) return;
    const kiosks = currentData.kiosk_telemetry || [];

    container.innerHTML = kiosks.map(k => `
      <div class="kiosk-status-card">
        <div>
          <div class="bold" style="font-size:13px">${k.name}</div>
          <div style="font-size:11px;color:var(--text-muted)">Inventory: ${k.inventory}</div>
        </div>
        <div style="text-align:right">
          <span class="count-pill" style="color:#10B981;background:rgba(16,185,129,0.15)">${k.status}</span>
          <div style="font-size:10px;color:var(--text-muted);margin-top:2px">Signal: ${k.signal}</div>
        </div>
      </div>
    `).join('');
  }

  function renderWalletSummary() {
    const tbody = document.getElementById('walletTbody');
    const reps = currentData.leaderboard || [];

    tbody.innerHTML = reps.map(rep => {
      const grossRev = rep.mtdRevenue * 1000;
      const commission = Math.round(grossRev * 0.08);
      const walletBalance = Math.round(commission * 1.15);

      const actionBtn = userRole === 'admin' 
        ? `<button class="btn btn-outline btn-sm" onclick="alert('Initiating Payout for ${rep.name}')">Pay Out</button>`
        : `<span class="text-muted" style="font-size:11px">Admin Only</span>`;

      return `
        <tr>
          <td>
            <div class="rep-cell">
              <div class="rep-avatar">${rep.name.charAt(0)}</div>
              <span class="bold">${rep.name}</span>
            </div>
          </td>
          <td>${rep.mtdOrders}</td>
          <td>₹${formatNumber(grossRev)}</td>
          <td class="text-green bold">₹${formatNumber(commission)}</td>
          <td class="text-orange bold">₹${formatNumber(walletBalance)}</td>
          <td><span class="count-pill" style="color:#10B981;background:rgba(16,185,129,0.15)">Settled</span></td>
          <td>${actionBtn}</td>
        </tr>
      `;
    }).join('');
  }

  function renderSlideshowData() {
    const tp = currentData.today_performance;
    document.getElementById('tvTodayOrders').textContent = tp.orders;
    document.getElementById('tvTodayRev').textContent = formatK(tp.revenue);

    const mtd = currentData.june_mtd;
    document.getElementById('tvMtdOrders').textContent = formatNumber(mtd.orders);
    document.getElementById('tvMtdRev').textContent = formatK(mtd.revenue);

    const prevSame = currentData.prev_month_same_day;
    document.getElementById('tvPrevSameOrders').textContent = formatNumber(prevSame.orders);
    document.getElementById('tvPrevSameRev').textContent = formatK(prevSame.revenue);

    const topRep = [...currentData.leaderboard].sort((a,b) => b.mtdRevenue - a.mtdRevenue)[0] || currentData.leaderboard[0];
    if (topRep) {
      document.getElementById('spotlightAvatar').textContent = topRep.name.charAt(0);
      document.getElementById('spotlightName').textContent = topRep.name;
      document.getElementById('spotlightMtdOrders').textContent = topRep.mtdOrders;
      document.getElementById('spotlightMtdRev').textContent = `${topRep.mtdRevenue}K`;
      document.getElementById('spotlightTarget').textContent = `${Math.round((topRep.mtdOrders / (topRep.target || 250))*100)}%`;
    }

    const tvDestGrid = document.getElementById('tvDestinationsGrid');
    if (tvDestGrid) {
      tvDestGrid.innerHTML = (currentData.top_destinations || []).slice(0,6).map(item => `
        <div class="slide-stat-card">
          <span class="slide-lbl">${item.destination}</span>
          <span class="slide-val text-orange" style="font-size:42px">${item.count}</span>
          <span class="slide-sub">Bookings</span>
        </div>
      `).join('');
    }

    const ticker = document.getElementById('tickerText');
    if (ticker && topRep) {
      const topDest = currentData.top_destinations[0];
      ticker.textContent = `🚀 VOYX AIRPORT DASHBOARD • SUPABASE CONNECTED • TODAY ORDERS: ${tp.orders} (₹${formatK(tp.revenue)}) • TOP REP: ${topRep.name.toUpperCase()} (${topRep.mtdOrders} MTD ORDERS) • TOP DESTINATION: ${topDest ? topDest.destination.toUpperCase() : 'THAILAND'} (${topDest ? topDest.count : 485} BOOKINGS)`;
    }
  }

  function initCharts() {
    const dailyCtx = document.getElementById('dailySummaryChart').getContext('2d');
    dailyChart = new Chart(dailyCtx, {
      type: 'line',
      data: {
        labels: currentData.daily_summary.map(d => d.date),
        datasets: [
          {
            label: 'Daily Revenue (₹K)',
            data: currentData.daily_summary.map(d => d.revenue),
            borderColor: '#FF5722',
            backgroundColor: 'rgba(255, 87, 34, 0.12)',
            borderWidth: 3,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: '#FF5722'
          },
          {
            label: 'Orders',
            data: currentData.daily_summary.map(d => d.orders),
            borderColor: '#3B82F6',
            borderWidth: 2,
            borderDash: [5, 5],
            tension: 0.4,
            pointRadius: 0
          }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });

    const monthlyCtx = document.getElementById('monthlySummaryChart').getContext('2d');
    monthlyChart = new Chart(monthlyCtx, {
      type: 'line',
      data: {
        labels: currentData.monthly_summary.map(m => m.month),
        datasets: [{
          label: 'Revenue Trend (₹K)',
          data: currentData.monthly_summary.map(m => m.revenue),
          borderColor: '#F97316',
          backgroundColor: (context) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(249, 115, 22, 0.4)');
            gradient.addColorStop(1, 'rgba(249, 115, 22, 0)');
            return gradient;
          },
          borderWidth: 3,
          tension: 0.3,
          fill: true,
          pointBackgroundColor: '#F97316'
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });

    const hourlyCtx = document.getElementById('hourlyChart').getContext('2d');
    hourlyChart = new Chart(hourlyCtx, {
      type: 'bar',
      data: {
        labels: currentData.hourly_peaks.map(h => h.hour),
        datasets: [{
          label: 'Sales Revenue (₹K)',
          data: currentData.hourly_peaks.map(h => h.rev),
          backgroundColor: '#FF5722',
          borderRadius: 6
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });

    const techCtx = document.getElementById('techSplitChart').getContext('2d');
    techSplitChart = new Chart(techCtx, {
      type: 'doughnut',
      data: {
        labels: ['Virtual eSIM', 'Physical SIM Pack'],
        datasets: [{
          data: [currentData.tech_split.esim_pct, currentData.tech_split.physical_sim_pct],
          backgroundColor: ['#FF5722', '#1E2638'],
          borderWidth: 0
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: '#94A3B8' } } } }
    });

    const tvCtx = document.getElementById('tvMonthlyChart').getContext('2d');
    tvMonthlyChart = new Chart(tvCtx, {
      type: 'line',
      data: {
        labels: currentData.monthly_summary.map(m => m.month),
        datasets: [{
          label: 'Monthly Revenue (₹K)',
          data: currentData.monthly_summary.map(m => m.revenue),
          borderColor: '#FF5722',
          borderWidth: 4,
          tension: 0.3,
          pointRadius: 6
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });
  }

  function updateCharts() {
    if (!dailyChart || !monthlyChart) return;
    dailyChart.data.labels = currentData.daily_summary.map(d => d.date);
    dailyChart.data.datasets[0].data = currentData.daily_summary.map(d => d.revenue);
    dailyChart.data.datasets[1].data = currentData.daily_summary.map(d => d.orders);
    dailyChart.update();

    monthlyChart.data.labels = currentData.monthly_summary.map(m => m.month);
    monthlyChart.data.datasets[0].data = currentData.monthly_summary.map(m => m.revenue);
    monthlyChart.update();
  }

  window.openFullViewChart = function(chartType, title) {
    const modal = document.getElementById('fullviewModal');
    document.getElementById('fullviewTitle').textContent = `Fullview Workspace: ${title}`;
    document.getElementById('fullviewSubTitle').textContent = `Standalone Analytics View`;
    document.getElementById('fullviewDesc').textContent = `Expanded full-screen view for ${title}. Interactive canvas analysis and raw data logs.`;

    const specs = [
      { key: "Total Volume", val: "1,482 Orders" },
      { key: "Gross MTD Revenue", val: "₹1,280,400.00" },
      { key: "Peak Hour Volume", val: "20:00 PM (85 Orders/hr)" },
      { key: "Data Source", val: "Supabase Live REST v1" }
    ];

    document.getElementById('fullviewSpecList').innerHTML = specs.map(s => `
      <div style="display:flex;justify-content:space-between;padding:8px 12px;background:var(--bg-main);border-radius:6px;font-size:12px">
        <span class="text-muted">${s.key}</span>
        <span class="bold" style="color:var(--brand-primary)">${s.val}</span>
      </div>
    `).join('');

    modal.classList.add('active');

    setTimeout(() => {
      const fullCanvas = document.getElementById('fullViewCanvas');
      if (fullViewChartInstance) fullViewChartInstance.destroy();

      const ctx = fullCanvas.getContext('2d');
      fullViewChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: currentData.daily_summary.map(d => d.date),
          datasets: [{
            label: 'Daily Revenue (₹K)',
            data: currentData.daily_summary.map(d => d.revenue),
            borderColor: '#FF5722',
            backgroundColor: 'rgba(255, 87, 34, 0.2)',
            borderWidth: 4,
            tension: 0.3,
            fill: true
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }, 100);
  };

  window.openRepDrawer = function(repId) {
    const rep = currentData.leaderboard.find(r => r.id === repId);
    if (!rep) return;

    document.getElementById('repDrawerAvatar').textContent = rep.name.charAt(0);
    document.getElementById('repDrawerName').textContent = rep.name;
    document.getElementById('repDrawerRank').textContent = `Rank #${rep.rank} Sales Rep`;
    document.getElementById('repDrawerDay').textContent = `${rep.dayOrders} Orders (₹${rep.dayRev}K)`;
    document.getElementById('repDrawerMtd').textContent = rep.mtdOrders;
    document.getElementById('repDrawerRev').textContent = `₹${rep.mtdRevenue}K`;
    document.getElementById('repDrawerArpu').textContent = `₹${rep.arpu}`;

    const targetPct = Math.round((rep.mtdOrders / (rep.target || 250)) * 100);
    document.getElementById('repDrawerTargetPct').textContent = `${targetPct}%`;
    document.getElementById('repDrawerTargetBar').style.width = `${Math.min(targetPct, 100)}%`;

    const drawerModal = document.getElementById('repDrawerModal');
    drawerModal.classList.add('active');

    const repChartCtx = document.getElementById('repDetailChart').getContext('2d');
    if (repDetailChart) repDetailChart.destroy();

    repDetailChart = new Chart(repChartCtx, {
      type: 'bar',
      data: {
        labels: ['Prev Month', 'MTD Orders', 'Target Goal'],
        datasets: [{
          label: 'Orders',
          data: [rep.prevMonth * 25, rep.mtdOrders, rep.target || 250],
          backgroundColor: ['#3B82F6', '#FF5722', '#10B981'],
          borderRadius: 6
        }]
      },
      options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });

    if (rep.rank === 1 && typeof confetti === 'function') {
      confetti({ particleCount: 50, spread: 60 });
    }
  };

  function setupEventListeners() {
    // Mode Choice Toggle Button (Dark Black vs Light White)
    document.getElementById('modeToggleBtn').addEventListener('click', () => {
      const currentMode = document.documentElement.getAttribute('data-mode') || 'dark';
      const newMode = currentMode === 'dark' ? 'light' : 'dark';
      setMode(newMode);
    });

    // Theme Accent Dot Selectors (Orange, Red, Emerald)
    document.querySelectorAll('.theme-dot-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-theme-set');
        setTheme(theme);
      });
    });

    // Navigation Tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        const targetTab = tab.getAttribute('data-tab');
        tab.classList.add('active');
        document.getElementById(`${targetTab}Tab`).classList.add('active');
      });
    });

    // Leaderboard Search & Target Filter
    document.getElementById('leaderboardSearch').addEventListener('input', renderLeaderboard);
    document.getElementById('targetFilter').addEventListener('change', renderLeaderboard);

    // Regional Inspection Modal Close Buttons
    const regionModal = document.getElementById('regionDetailModal');
    document.getElementById('closeRegionModalBtn').addEventListener('click', () => {
      regionModal.classList.remove('active');
    });
    document.getElementById('backToDashboardBtn').addEventListener('click', () => {
      regionModal.classList.remove('active');
    });

    // Calendar Modal
    const calendarModal = document.getElementById('calendarModal');
    document.getElementById('openCalendarBtn').addEventListener('click', () => calendarModal.classList.add('active'));
    document.getElementById('closeCalendarModal').addEventListener('click', () => calendarModal.classList.remove('active'));

    document.querySelectorAll('.date-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.date-preset-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const range = btn.getAttribute('data-range');
        const displaySpan = document.getElementById('currentDateDisplay');

        if (range === 'today') {
          displaySpan.textContent = '18 Aug 2026';
          currentData.today_performance = { orders: 28, revenue: 24.85, trend_pct: 18.4 };
        } else if (range === 'yesterday') {
          displaySpan.textContent = '17 Aug 2026';
          currentData.today_performance = { orders: 22, revenue: 19.50, trend_pct: -4.2 };
        } else if (range === 'mtd') {
          displaySpan.textContent = '01 Aug - 18 Aug';
          currentData.today_performance = { orders: 1482, revenue: 1280.40, trend_pct: 12.8 };
        } else if (range === 'prev_month') {
          displaySpan.textContent = '01 Jul - 31 Jul';
          currentData.today_performance = { orders: 1240, revenue: 1105.20, trend_pct: 6.5 };
        }
      });
    });

    document.getElementById('applyDateBtn').addEventListener('click', () => {
      const activePreset = document.querySelector('.date-preset-btn.active');
      if (!activePreset) {
        const start = document.getElementById('customStartDate').value;
        const end = document.getElementById('customEndDate').value;
        document.getElementById('currentDateDisplay').textContent = `${start} to ${end}`;
      }
      renderAll();
      calendarModal.classList.remove('active');
      if (typeof confetti === 'function') confetti({ particleCount: 35 });
    });

    // Close Modals
    document.getElementById('closeRepDrawer').addEventListener('click', () => {
      document.getElementById('repDrawerModal').classList.remove('active');
    });

    const fullviewModal = document.getElementById('fullviewModal');
    document.getElementById('closeFullviewModal').addEventListener('click', () => {
      fullviewModal.classList.remove('active');
    });

    const adminProfileModal = document.getElementById('adminProfileModal');
    document.getElementById('openAdminProfileBtn').addEventListener('click', () => adminProfileModal.classList.add('active'));
    document.getElementById('closeAdminProfileModal').addEventListener('click', () => adminProfileModal.classList.remove('active'));

    const dataModal = document.getElementById('dataModal');
    document.getElementById('connectDataBtn').addEventListener('click', () => dataModal.classList.add('active'));
    document.getElementById('closeDataModal').addEventListener('click', () => dataModal.classList.remove('active'));

    document.getElementById('fetchSupabaseBtn').addEventListener('click', async () => {
      const url = document.getElementById('supabaseUrlInput').value.trim();
      const apiKey = document.getElementById('supabaseKeyInput').value.trim();
      const btn = document.getElementById('fetchSupabaseBtn');

      try {
        btn.disabled = true;
        btn.innerHTML = `<i data-lucide="loader-2" class="spin"></i> Querying Supabase...`;
        currentData = await VoyxDataService.fetchSupabaseData(url, apiKey, 'orders');
        renderAll();
        dataModal.classList.remove('active');
        alert("Successfully synced live data from Supabase Project!");
      } catch (err) {
        alert(`Supabase Error: ${err.message}`);
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="zap"></i> Query & Sync Live Supabase Database`;
        if (window.lucide) lucide.createIcons();
      }
    });

    document.getElementById('downloadCsvBtn').addEventListener('click', exportCSV);
  }

  function exportCSV() {
    const reps = currentData.leaderboard || [];
    let csv = "Rank,Sales_Rep,Day_Orders,Day_Revenue_K,MTD_Orders,MTD_Revenue_K,ARPU,Target_Orders,Prev_Month_Orders\n";
    reps.forEach(r => {
      csv += `${r.rank},"${r.name}",${r.dayOrders},${r.dayRev},${r.mtdOrders},${r.mtdRevenue},${r.arpu},${r.target || 250},${r.prevMonth}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', `Voyx_Sales_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function formatNumber(num) { return Number(num).toLocaleString('en-IN'); }
  function formatK(num) {
    if (typeof num === 'string') return num;
    if (num >= 1000) return (num / 1000).toFixed(2) + 'K';
    return num.toString();
  }

})();
