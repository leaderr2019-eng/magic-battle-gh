/* VK Play rendering only. Never changes platform auth, game state or saves. */
(function (root) {
  'use strict';
  const doc = root.document, html = doc.documentElement;
  const BUILD = 'vkp-ui-2';
  const params = new URLSearchParams(root.location.search);
  const knownVkPlay = [root.location.hostname, doc.referrer, ...Array.from(root.location.ancestorOrigins || [])].some(value => {
    try {
      const host = new URL(value.includes('://') ? value : 'https://' + value).hostname;
      return /(^|\.)vkplay\.(ru|com)$/.test(host);
    } catch (e) { return false; }
  });
  function enable() {
    if (html.classList.contains('vkplay-ui-safe')) return;
    html.classList.add('vkplay-ui-safe');
    root.dispatchEvent(new Event('mb-vkp-ui-change'));
  }
  // Manual opt-in is visual only, useful for testing outside the launcher.
  if (params.get('mb-ui-safe') === '1' || (!root.__IS_VK && !root.__pkbExpected && knownVkPlay)) enable();

  function fitStage(st, v, w, h, k, panX, panY) {
    if (!html.classList.contains('vkplay-ui-safe')) return false;
    const x = v.ox + (v.w - w * k) / 2 + panX;
    const y = v.oy + (v.h - h * k) / 2 + panY;
    if (Number.isFinite(k) && k > 0 && root.CSS && root.CSS.supports('zoom', '1')) {
      // CSS zoom performs layout at the new size instead of transforming the whole
      // canvas + HUD into a single compositor surface.
      st.style.transform = 'none';
      st.style.transformOrigin = '0 0';
      st.style.zoom = String(k);
      st.style.left = x / k + 'px';
      st.style.top = y / k + 'px';
      const r = st.getBoundingClientRect();
      // Guard against engines implementing zoom/positioning differently.
      if (Math.abs(r.width - w * k) <= 2 && Math.abs(r.height - h * k) <= 2 &&
          Math.abs(r.left - x) <= 2 && Math.abs(r.top - y) <= 2) {
        st.dataset.mbScale = 'zoom';
        return true;
      }
    }
    st.style.zoom = '';
    st.dataset.mbScale = 'transform-fallback';
    return false;
  }

  function report() {
    const st = doc.getElementById('stage');
    if (!st) return BUILD + ' | no stage';
    const cs = root.getComputedStyle(st);
    const actions = doc.getElementById('actions');
    const levels = doc.querySelectorAll('#ui .lvln');
    const skills = doc.querySelectorAll('#actions .act');
    const mode = html.classList.contains('vkplay-ui-safe') ? 'safe' : 'normal';
    const lines = [
      BUILD + ' | ' + mode + ' | VKP=' + !!(root.VKP && root.VKP.active),
      'stage ' + (st.dataset.mbScale || 'transform') + ' | guide=' + (st.dataset.guide || '?') +
        ' | zoom=' + cs.zoom + ' | CSS=' + (cs.getPropertyValue('--mb-vkp-build').trim() || 'old'),
      'levels DOM=' + levels.length + (doc.querySelector('#ui .camphead') ? '/10' : '') +
        ' | skills DOM=' + skills.length + (actions ? '/' + (actions.dataset.expected || '0') : '') +
        ' | modal=' + !!doc.querySelector('#modal.on')
    ];
    for (const el of [...levels, ...skills]) {
      const s = root.getComputedStyle(el), r = el.getBoundingClientRect();
      const p = r.width && r.height ? doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      const hit = p && (p === el || el.contains(p)) ? 'hit' : p ? 'over:' + (p.id || p.tagName) : 'no-hit';
      const img = el.querySelector('img.act-ic');
      lines.push((el.dataset.st ? 'L' + el.dataset.st : 'S' + el.dataset.i) +
        ' ' + s.display + '/' + s.visibility + ' a=' + s.opacity + ' ' +
        Math.round(r.x) + ',' + Math.round(r.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) +
        ' ' + (s.pointerEvents === 'none' ? 'disabled' : hit) +
        (img ? ' img=' + (img.complete ? (img.naturalWidth ? 'ok' : 'failed') : 'loading') : ''));
    }
    return lines.join('\n');
  }
  let panel, timer;
  function toggleReport() {
    if (panel) {
      root.clearInterval(timer); panel.remove(); panel = null; return;
    }
    panel = doc.createElement('pre');
    panel.id = 'mb-vkp-ui-report';
    panel.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;background:#111e;color:#fff;padding:8px;max-width:95vw;font:12px/1.35 monospace;white-space:pre-wrap;pointer-events:none';
    doc.body.appendChild(panel);
    const update = () => { panel.textContent = report(); };
    update(); timer = root.setInterval(update, 500);
  }
  root.addEventListener('keydown', e => {
    if (!e.ctrlKey || !e.shiftKey || e.repeat) return;
    if (e.key === 'F8') { e.preventDefault(); toggleReport(); }
    if (e.key === 'F9') { e.preventDefault(); enable(); }
  });
  if (params.get('mb-ui-debug') === '1') {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', toggleReport, { once: true });
    else toggleReport();
  }
  root.MBVkUi = { enable, fitStage, report, build: BUILD };
})(window);
