'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const icon = (id, css = '') => `<svg aria-hidden="true" class="${css}"><use href="#${id}"/></svg>`;
const label = (el, value) => {
  el.setAttribute('aria-label', value);
  el.title = value;
};
const fmt = (n) => String(n).padStart(2, '0');
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const dialog = $('#details');
const start = ['bitif', 'bimassflow', 'scope', 'ecg', 'sidon', 'pilltrack'];
const indexOf = (id) => start.indexOf(id);
const values = { bitif: 22, bimassflow: 48, sidon: 10, scope: 3, ecg: 0, pilltrack: 11 };
const initial = () => ({ yaw: 0, pitch: 0, zoom: 1, spread: 0, pin: 10 });
let library;

function loadViewer() {
  if (!library)
    library = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'assets/three-view.js';
      script.onload = () => resolve(window.mountPortfolio);
      script.onerror = () => {
        library = null;
        reject(new Error('Viewer unavailable'));
      };
      document.head.append(script);
    });
  return library;
}

// Both the cover and the detail page leave the Cycles render in place until first input.
function modelControls(root, key, cover = false) {
  const surface = $('.surface', root);
  const status = $('.model-status', root);
  const spin = $(cover ? '.spin-hint' : '.spin', root);
  const zoom = $('.zoom', root),
    explode = $('.explode', root),
    resetButton = $('.reset', root);
  const controller = new AbortController();
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal: controller.signal });
  let renderer,
    loading,
    failed = false,
    awake = false,
    playing = false,
    visible = true;
  let raf,
    last,
    activePointer,
    moved,
    x,
    y,
    speed = 0,
    lastMove = 0;
  const current = initial(),
    goal = initial();
  const updateButtons = () => {
    const copy = words();
    label(spin, playing ? copy.pause : cover ? copy.drag + ' · ' + copy.spin : copy.spin);
    spin.setAttribute('aria-pressed', String(playing));
    spin.innerHTML =
      icon(playing ? 'pause' : 'turn') + (cover ? `<span>${playing ? copy.pause : copy.drag}</span>` : '');
    label(resetButton, copy.reset);
    if (!cover) {
      label(explode, goal.spread ? copy.join : copy.split);
      explode.setAttribute('aria-pressed', String(!!goal.spread));
      $('span', explode).textContent = goal.spread ? t('Join', '组合') : t('Parts', '拆分');
      label(zoom, goal.zoom > 1 ? copy.unzoom : copy.zoom);
      zoom.innerHTML = icon(goal.zoom > 1 ? 'unzoom' : 'zoom');
    }
    surface.setAttribute('aria-label', folio().find((p) => p.mesh === key).object + '. ' + copy.rotateHelp);
    if (status) status.textContent = failed ? copy.still : awake && !renderer ? copy.loading : '';
    if (failed && cover) {
      spin.disabled = true;
      spin.innerHTML = copy.model;
      label(spin, copy.model);
      resetButton.hidden = true;
    }
  };
  const unavailable = () => {
    if (controller.signal.aborted) return;
    failed = true;
    playing = false;
    awake = false;
    root.classList.remove('live', 'busy');
    surface.tabIndex = -1;
    root.classList.add('fallback');
    updateButtons();
  };
  const request = () => {
    if (!raf && renderer && awake && visible && !document.hidden && !(cover && dialog.open)) {
      raf = requestAnimationFrame(tick);
    }
  };
  const tick = (time) => {
    raf = 0;
    const dt = Math.min(50, time - (last || time - 16));
    last = time;
    if (playing) goal.yaw += dt * 0.00063;
    if (!activePointer && !playing && Math.abs(speed) > 0.00004) {
      goal.yaw += speed * dt;
      speed *= Math.exp(-dt / 185);
    }
    let unsettled = false;
    for (const k of Object.keys(current)) {
      const amount = goal[k] - current[k];
      const step = reduced.matches
        ? 1
        : 1 - Math.exp(-dt / (activePointer ? 38 : k === 'spread' ? 148 : 100));
      if (Math.abs(amount) > 0.0005) {
        current[k] += amount * step;
        unsettled = true;
      } else current[k] = goal[k];
    }
    renderer.draw(current);
    root.classList.add('live');
    if (unsettled || playing || Math.abs(speed) > 0.00004) request();
    else if (!goal.yaw && !goal.pitch && !goal.spread && goal.zoom === 1 && goal.pin === 10) {
      root.classList.remove('live');
      awake = false;
      if (cover) resetButton.hidden = true;
    }
  };
  function prepare() {
    if (failed || loading) return;
    loading = loadViewer()
      .then((mount) => !controller.signal.aborted && mount(surface, key, unavailable))
      .then((view) => {
        if (!view) return;
        if (controller.signal.aborted) {
          view.destroy();
          return;
        }
        renderer = view;
        root.classList.remove('busy');
        if (status) status.textContent = '';
        request();
      })
      .catch(unavailable);
  }
  const wake = () => {
    if (failed) return;
    awake = true;
    if (cover) resetButton.hidden = false;
    prepare();
    if (!renderer) {
      root.classList.add('busy');
      if (status) status.textContent = words().loading;
    }
    request();
  };
  const stop = () => {
    playing = false;
    speed = 0;
  };
  const reset = () => {
    stop();
    current.yaw = Math.atan2(Math.sin(current.yaw), Math.cos(current.yaw));
    Object.assign(goal, initial(), { pin: goal.pin });
    updateButtons();
    if (awake) request();
  };
  const spinOnce = () => {
    speed = 0;
    playing = !playing;
    updateButtons();
    wake();
  };
  on(spin, 'click', spinOnce);
  on(resetButton, 'click', reset);
  if (!cover) {
    on(explode, 'click', () => {
      goal.spread = 1 - goal.spread;
      if (goal.spread && Math.abs(goal.yaw) < 0.12)
        goal.yaw = {
          brain: 0.91,
          scanner: -0.39,
          sidon: 0.24,
          ecg: -0.62,
          scope: -0.39,
          pill: -0.57,
        }[key];
      updateButtons();
      wake();
    });
    on(zoom, 'click', () => {
      goal.zoom = goal.zoom > 1 ? 1 : 1.36;
      updateButtons();
      wake();
    });
  }
  on(surface, 'pointerenter', (e) => {
    if (e.pointerType === 'mouse') prepare();
  });
  on(surface, 'focus', prepare);
  on(surface, 'pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || failed) return;
    activePointer = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    moved = false;
    lastMove = e.timeStamp;
    surface.setPointerCapture(activePointer);
    stop();
    updateButtons();
    prepare();
  });
  on(surface, 'pointermove', (e) => {
    if (e.pointerId !== activePointer) return;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    const rate = 5 / surface.clientWidth;
    goal.yaw += dx * rate;
    goal.pitch = Math.max(-1.52, Math.min(1.52, goal.pitch + dy * rate));
    speed = reduced.matches
      ? 0
      : Math.max(-0.006, Math.min(0.006, (dx * rate) / Math.max(12, e.timeStamp - lastMove)));
    x = e.clientX;
    y = e.clientY;
    lastMove = e.timeStamp;
    wake();
  });
  on(surface, 'lostpointercapture', (e) => {
    if (activePointer !== e.pointerId) return;
    activePointer = null;
    if (e.timeStamp - lastMove > 65) speed = 0;
    request();
  });
  on(surface, 'pointerup', (e) => {
    if (e.pointerId === activePointer && !moved) {
      goal.yaw += 0.54;
      wake();
    }
  });
  on(surface, 'keydown', (e) => {
    const step = { ArrowLeft: [-0.33, 0], ArrowRight: [0.33, 0], ArrowDown: [0, 0.24], ArrowUp: [0, -0.24] }[
      e.key
    ];
    if (step || e.key === 'Home' || e.key === ' ' || e.key === 'Enter') e.preventDefault();
    else return;
    if (e.key === 'Home') return reset();
    if (!step) return spinOnce();
    stop();
    updateButtons();
    goal.yaw += step[0];
    goal.pitch = Math.max(-1.52, Math.min(1.52, goal.pitch + step[1]));
    wake();
  });
  const inView = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) request();
  });
  inView.observe(surface);
  const sizing = new ResizeObserver(request);
  sizing.observe(surface);
  on(document, 'visibilitychange', request);
  on(reduced, 'change', () => {
    if (reduced.matches) {
      stop();
      updateButtons();
      request();
    }
  });
  if (key === 'sidon') {
    const movePin = () => {
      goal.pin = values.sidon;
      wake();
    };
    on(dialog, 'input', movePin);
    if (values.sidon !== 10) movePin();
  }
  if (cover) on(dialog, 'close', request);
  if (!cover) prepare();
  updateButtons();
  return {
    updateButtons,
    destroy() {
      controller.abort();
      cancelAnimationFrame(raf);
      sizing.disconnect();
      inView.disconnect();
      renderer?.destroy();
    },
  };
}

const cover = modelControls($('.collage'), 'brain', true);
const collage = $('.collage');
collage.addEventListener('pointermove', (e) => {
  if (reduced.matches || e.pointerType !== 'mouse' || e.buttons) return;
  const r = collage.getBoundingClientRect();
  collage.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5) * 18 + 'px');
  collage.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5) * 14 + 'px');
});
collage.addEventListener('pointerleave', () => {
  collage.style.removeProperty('--px');
  collage.style.removeProperty('--py');
});

// Four small figures, drawn to the values printed beside them.
const figure = (content) => `<svg class="glyph" viewBox="0 0 64 64" aria-hidden="true">${content}</svg>`;
const glyphs = [
  // Two discs offset by 9.3% of their diameter overlap with a Dice score of 88.2%.
  figure('<circle class="fill-leaf" cx="34.4" cy="32" r="26"/><circle class="fill-clay" cx="29.6" cy="32" r="26"/>'),
  // FBCCA, TRCA and the two TDCA runs, in bits per minute.
  figure(
    [10.6, 25.6, 33, 34.2]
      .map((v, i) => {
        const tall = (v / 34.2) * 54;
        return `<path class="${i === 3 ? 'fill-clay' : 'fill-ochre'}" d="M${3 + i * 15.4} ${59 - tall}l11.6 ${i % 2 ? 1 : -1}v${tall + (i % 2 ? -1 : 1)}h-11.6z"/>`;
      })
      .join(''),
  ),
  figure(
    '<circle class="ring" cx="32" cy="32" r="24"/><circle class="ring full" cx="32" cy="32" r="24" pathLength="100" stroke-dasharray="96.7 100" transform="rotate(-90 32 32)"/><path class="wire" d="M17 33h7l2.5-3 3 3 3.5-13 4.5 22 3-9h6.5"/>',
  ),
  figure(
    '<path class="wire" d="M12 47 23 16l20 27L54 13"/>' +
      [
        [12, 47],
        [23, 16],
        [43, 43],
        [54, 13],
      ]
        .map(([x, y], i) => `<circle class="${i === 3 ? 'fill-clay' : 'fill-leaf'}" cx="${x}" cy="${y}" r="7.5"/>`)
        .join(''),
  ),
];
const unbroken = (text) => text.replace(/(\S[^·]*?) · /g, '<span>$1&nbsp;·</span> ');
// One line enters and leaves every scene at the same height, so neighbours join up.
const scene = (content) =>
  `<svg viewBox="0 0 250 170" aria-hidden="true">${content}</svg>`;
const wire = (d) => `<path class="wire" pathLength="1" d="${d}"/>`;
const node = (x, y, r = 7, css = '') => `<circle class="node ${css}" cx="${x}" cy="${y}" r="${r}"/>`;
// An axial slice: an ellipse pinched where the two hemispheres meet.
const outline = (cx, cy, size) =>
  'M' +
  Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2;
    const r = size * (1 - 0.13 * Math.exp(-((Math.abs(Math.sin(a)) - 1) ** 2) / 0.0016));
    return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * 0.86 * Math.sin(a)).toFixed(1);
  }).join('L') +
  'Z';
const scenes = {
  hardware: scene(
    wire('M52 92c30 0 24 -34 48 -34 18 0 12 34 34 34') +
      wire('M196 92H250') +
      '<path class="fine" d="M147 54v-9m12 9v-9m12 9v-9m12 9v-9M147 139v-9m12 9v-9m12 9v-9m12 9v-9"/>' +
      '<rect class="chip" x="133" y="55" width="64" height="74" rx="4"/>' +
      '<path class="etch" d="M144 78v-12h8v12h8v-12h8v12h8v-12h9"/><circle class="etch" cx="146" cy="116" r="2.5"/>' +
      node(46, 92, 25, 'pale') +
      node(46, 92, 9),
  ),
  signals: scene(wire('M0 92L5 80L12 77L18 87L22 92L26 90L31 78L36 103L41 83L47 107L54 88L62 77L69 85L74 79L79 103L84 95L90 88L96 92c9 0 8 -8 14 -8 5 0 5 8 12 8l6 0 4 6 7 -56 8 74 5 -24h8c9 0 8 -13 16 -13 7 0 7 13 14 13H250')),
  imaging: scene(
    wire('M0 92H56') +
      wire('M196 92H250') +
      [68, 55, 42, 29, 16].map((size) => `<path class="slice" d="${outline(126, 92, size)}"/>`).join('') +
      '<path class="lesion" d="M150 66l13 3 7 11-3 13-12 6-13-5-5-13 4-11z"/>',
  ),
  code: scene(
    wire('M0 92H46') +
      wire('M206 92H250') +
      '<path class="fine" d="' +
      [48, 92, 136]
        .map((y) => `M48 92L100 ${y}M204 92L152 ${y}` + [48, 92, 136].map((z) => `M100 ${y}L152 ${z}`).join(''))
        .join('') +
      '"/>' +
      node(48, 92) +
      [48, 92, 136].map((y) => node(100, y, 8, 'pale') + node(152, y, 8, 'pale')).join('') +
      node(152, 48, 8, 'hot') +
      node(204, 92),
  ),
  agents: scene(
    wire('M0 92H26C52 92 48 48 78 48H92C124 48 122 92 150 92') +
      wire('M26 92H150') +
      wire('M26 92C52 92 48 136 78 136H92C124 136 122 92 150 92') +
      [48, 92, 136].map((y) => `<rect class="node pale" x="74" y="${y - 11}" width="22" height="22" rx="5"/>`).join('') +
      node(178, 92, 31, 'hot') +
      '<path class="tick" pathLength="1" d="m163 93 11 11 20-23"/>',
  ),
};

let detailModel;
let opener;
let items = folio();
const image = (p, alt = '', lazy = true) =>
  `<img src="assets/prints/${p.mesh}.webp" width="1280" height="1280" ${lazy ? 'loading="lazy"' : ''} alt="${alt}" draggable="false">`;
// Cut shapes that sit between the coloured sheet and the object.
const backing = (p) =>
  `<span class="set ${p.mesh}"><span class="scrap back"><i></i></span><span class="scrap bit"><i></i></span></span>`;
const detailsList = (rows) =>
  '<dl>' + rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>';
function localize() {
  items = folio();
  html.lang = t('en', 'zh-Hans');
  const w = words();
  document.title = 'Zongze Li — ' + w.role;
  $$('[data-t]').forEach((el) => (el.textContent = w[el.dataset.t]));
  $$('[data-lang]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.lang === lang)));
  $$('[data-view]').forEach((el) => label(el, w[el.dataset.view]));
  label($('#toggle'), w.menu);
  label($('.copy'), w.copy);
  label($('.enlarge'), w.expand);
  label($('#dismiss'), w.close);
  $('#intro').innerHTML = t(
    'I build computer vision and generative models for <em>medical imaging.</em>',
    '我用计算机视觉与生成模型研究<em>医学影像。</em>',
  );
  $('.hero-model img').alt = items[0].object;
  cover.updateButtons();
  $('#results').innerHTML = highlights()
    .map(
      ([id, num, a, b], i) =>
        `<a class="result" href="#${id}">${glyphs[i]}<strong>${num}</strong><span>${a}<br>${b}</span></a>`,
    )
    .join('');
  $('#projects').innerHTML = items
    .slice(0, start.length)
    .map(
      (p, i) =>
        `<a href="#${p.id}" class="card" style="--tint:${p.tint};--size:${p.size}">
       <span class="visual"><i class="swatch">${backing(p)}</i><span class="folio">${fmt(i + 1)}</span>${image(p)}</span>
       <span class="description"><span><strong>${p.name}</strong><small>${p.subtitle}</small></span><q>${p.title}</q>${icon('out')}</span>
     </a>`,
    )
    .join('');
  $('#timeline').innerHTML = career()
    .map(([id, time, name, role]) => {
      const p = items.find((item) => item.id === id);
      return `<a class="entry" href="#${id}" style="--tint:${p.tint}"><span><small>${time}</small><b>${name}</b><i>${role}</i></span><span class="token ${p.mesh}"><span class="scrap"><i></i></span>${image(p)}</span>${icon('out')}</a>`;
    })
    .join('');
  $('#bio').innerHTML =
    `<p class="serif">${t('I study <em>biomedical engineering</em> in Shenzhen. I like following a signal from the sensor that captures it to the decision a model makes.', '我在深圳读<em>生物医学工程</em>。我喜欢顺着信号往下追，从传感器怎样采到它，一直追到模型怎样做出判断。')}</p>
    <p>${icon('pin')}${t('Shenzhen, China', '中国深圳')}</p>`;
  $('#credentials').innerHTML = detailsList(biography());
  $('#path').innerHTML = skills()
    .map(
      ([id, name, text]) =>
        `<li class="station ${id}"><div class="scene"><span class="scrap"><i></i></span>${scenes[id]}</div><h4>${name}</h4><p>${unbroken(text)}</p></li>`,
    )
    .join('');
  observeCards();
  if (dialog.open) showDetail(location.hash.slice(1), true);
}
function changeLang(next) {
  if (next === lang) return;
  lang = next;
  try {
    localStorage.setItem('zl-portfolio-lang-v1', lang);
  } catch {}
  localize();
}
$$('[data-lang]').forEach((b) => (b.onclick = () => changeLang(b.dataset.lang)));
$('#switch').onclick = () => changeLang(t('zh', 'en'));

const cardObserver = new IntersectionObserver(
  (rows) => {
    for (const row of rows)
      if (row.isIntersecting) {
        row.target.classList.add('seen');
        cardObserver.unobserve(row.target);
      }
  },
  { rootMargin: '80px 0px' },
);
// Line work waits until enough of it is on screen to be watched.
const drawObserver = new IntersectionObserver(
  (rows) => {
    for (const row of rows)
      if (row.isIntersecting) {
        row.target.classList.add('drawn');
        drawObserver.unobserve(row.target);
      }
  },
  { rootMargin: '0px 0px -18% 0px' },
);
function observeCards() {
  cardObserver.disconnect();
  $$('.card,.entry').forEach((el) => cardObserver.observe(el));
  $$('.results,#path,#contact').forEach((el) => drawObserver.observe(el));
}
// Lift the printed object and its cut sheet at different rates.
$('#projects').addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || reduced.matches) return;
  const card = e.target.closest('.grid .card');
  if (!card) return;
  const rect = card.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - 0.5;
  const y = (e.clientY - rect.top) / rect.height - 0.5;
  card.style.setProperty('--tip', -y * 9 + 'deg');
  card.style.setProperty('--lean', x * 10 + 'deg');
  card.style.setProperty('--lift', -x * 16 + 'px');
});
$$('[data-view]').forEach(
  (b) =>
    (b.onclick = () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      $$('[data-view]').forEach((el) => el.setAttribute('aria-pressed', String(el === b)));
      $('#projects').className = b.dataset.view;
      if (!reduced.matches)
        $('#projects').animate(
          [
            { opacity: 0.35, translate: '0 10px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 380, easing: 'ease-out' },
        );
    }),
);
// Mark the chapter being read, and tuck the header away while reading down the page.
const chapters = $$('main section[id]');
const spy = new IntersectionObserver(
  (rows) => {
    for (const row of rows) {
      const link = $(`#nav a[href="#${row.target.id}"]`);
      if (row.isIntersecting) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  },
  { rootMargin: '-45% 0px -55% 0px' },
);
chapters.forEach((el) => spy.observe(el));
let lastScroll = window.scrollY;
window.addEventListener(
  'scroll',
  () => {
    const y = Math.max(0, window.scrollY);
    if (Math.abs(y - lastScroll) < 6) return;
    const mast = $('.mast');
    mast.classList.toggle('away', y > lastScroll && y > 160 && !mast.classList.contains('open'));
    lastScroll = y;
  },
  { passive: true },
);

function menu(open) {
  $('#toggle').setAttribute('aria-expanded', String(open));
  $('#toggle use').setAttribute('href', open ? '#close' : '#menu');
  $('.mast').classList.toggle('open', open);
}
$('#toggle').onclick = (event) => {
  const opening = !$('.mast').classList.contains('open');
  menu(opening);
  // On small screens the navigation precedes its trigger in the document.
  if (opening && event.detail === 0) $('#nav a').focus({ preventScroll: true });
};
document.addEventListener('keydown', (e) => {
  if (!$('.mast').classList.contains('open')) return;
  if (e.key === 'Escape') {
    menu(false);
    $('#toggle').focus();
    return;
  }
  if (!e.target.matches('#nav a') || e.altKey || e.ctrlKey || e.metaKey) return;
  // WebKit can skip links when tabbing. Keep the four visible links in sequence,
  // leaving the first and last boundaries open to normal browser navigation.
  const step = { ArrowUp: -1, ArrowDown: 1, Tab: e.shiftKey ? -1 : 1 }[e.key];
  if (!step) return;
  const next = step > 0 ? e.target.nextElementSibling : e.target.previousElementSibling;
  if (next) {
    e.preventDefault();
    next.focus();
  }
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('#nav, #toggle') && $('.mast').classList.contains('open')) menu(false);
});
let feedback;
$('.copy').onclick = async () => {
  const a = $('.address a');
  try {
    await navigator.clipboard.writeText(a.href);
    $('.copy').innerHTML = icon('check');
    $('#status').textContent = words().copied;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(a);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    $('#status').textContent = t('Address selected. Use your copy command.', '地址已选中，请使用复制命令。');
  }
  clearTimeout(feedback);
  feedback = setTimeout(() => {
    $('.copy').innerHTML = icon('copy');
    $('#status').textContent = '';
  }, 2400);
};

function credits() {
  return `<div class="credit-text">
    <h2 id="detail-title">${words().credits}</h2>
    <p>${t('All six objects are illustrative 3D studies created in Blender. The devices and graphics are conceptual representations, independent of experimental hardware and patient data.', '六件三维概念模型均使用 Blender 制作。设备与图解仅供示意，未使用实验硬件照片或患者数据。')}</p>
    <p>${t('The brain sculpture adapts the cortical and subcortical meshes from', '大脑雕塑的皮层和皮层下结构网格取自')} <a href="https://brainder.org/research/brain-for-blender/" target="_blank" rel="noopener">Brain for Blender</a> © Anderson Winkler.
    ${t('The meshes were simplified, smoothed, textured and lit for this site. The adapted brain model and its render are shared under the same licence.', '原网格经过简化、平滑、材质处理与打光。改编的脑模型及渲染图使用原许可协议。')}
    <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.</p>
    <p>${t('Studio lighting by Greg Zaal (CC0). Interactive rendering with', '摄影棚环境光来自 Greg Zaal（CC0）。交互渲染使用')} <a href="assets/three-LICENSE.txt" target="_blank" rel="noopener">Three.js</a>.</p>
    <p><a href="assets/fonts/serif-OFL.txt" target="_blank" rel="noopener">Instrument Serif</a> &amp; <a href="assets/fonts/sans-OFL.txt" target="_blank" rel="noopener">Instrument Sans</a> &amp; <a href="assets/fonts/serif-sc-OFL.txt" target="_blank" rel="noopener">Noto Serif SC</a> · SIL Open Font License 1.1</p>
  </div>`;
}
function toggleLarge(enabled, animate = true) {
  const b = $('.enlarge-detail', dialog);
  if (!b) return;
  const surface = $('.surface', dialog);
  const before = animate && !reduced.matches && surface.getBoundingClientRect();
  const serial = $('#serial');
  if (enabled) {
    serial.dataset.section = serial.textContent;
    serial.textContent = $('#detail-title').textContent;
  } else if (dialog.classList.contains('large')) serial.textContent = serial.dataset.section;
  dialog.classList.toggle('large', enabled);
  b.innerHTML = icon(enabled ? 'shrink' : 'expand');
  label(b, enabled ? words().shrink : words().expand);
  b.setAttribute('aria-pressed', String(enabled));
  dialog.scrollTop = 0;
  if (before) {
    const after = surface.getBoundingClientRect();
    const size = (rect) => Math.min(rect.width, rect.height);
    const x = before.x + before.width / 2 - after.x - after.width / 2;
    const y = before.y + before.height / 2 - after.y - after.height / 2;
    // Match the old silhouette, then settle into the larger sheet without stretching the object.
    const from = enabled ? `translate(${x}px, ${y}px) scale(${size(before) / size(after)})` : 'scale(1.08)';
    surface.animate([{ transform: from }, { transform: 'none' }], {
      duration: enabled ? 540 : 360,
      easing: 'cubic-bezier(.19,1,.29,1)',
    });
  }
}
function showDetail(id, translating = false) {
  const p = items.find((o) => o.id === id);
  const isCredit = id === 'credits';
  if (!p && !isCredit) return;
  const w = words(),
    i = indexOf(id);
  const keepLarge = translating && dialog.classList.contains('large');
  const lastPosition = dialog.scrollTop;
  const retained = translating && p && $('.theatre', dialog);
  if (!retained) {
    detailModel?.destroy();
    detailModel = null;
  }
  dialog.className = isCredit ? 'credits' : '';
  $('#switch').textContent = t('中文', 'EN');
  $('#switch').lang = t('zh-Hans', 'en');
  $('#serial').textContent = isCredit
    ? 'Zongze Li'
    : i < 0
      ? w.experience
      : w.projects + '   /   ' + fmt(i + 1) + ' — 06';
  document.title = (isCredit ? w.credits : p.name) + ' — Zongze Li';
  const body = $('#detail-body');
  const pager = $('#pager');
  pager.hidden = i < 0;
  if (isCredit) body.innerHTML = credits();
  else {
    body.innerHTML = `
      <div class="case">
        <div class="theatre" style="--tint:${p.tint}">
          ${backing(p)}
          <div class="model" data-model="${p.mesh}">
            <div class="surface" tabindex="0" role="group">${image(p, p.object, false)}</div>
          </div>
          <span class="model-caption">${w.model} · ${w.drag}</span>
          <span class="model-status" role="status"></span>
          <div class="tools">
            <button class="spin"></button>
            <button class="explode">${icon('layers')}<span>${t('Parts', '拆分')}</span></button>
            <button class="zoom"></button>
            <button class="reset">${icon('reset')}</button>
            <button class="enlarge-detail"></button>
          </div>
        </div>
        <div class="story">
          <p class="label">${p.role}</p>
          <h2 id="detail-title">${p.name}</h2>
          ${i >= 0 ? `<h3>${p.title}</h3>` : ''}
          <p>${p.text}</p>
          ${p.result ? `<p>${p.result}</p><p class="note">${p.note}</p>` : ''}
          ${p.activity ? `<section class="demo"><h4>${p.activity}</h4><div id="chart"></div></section>` : ''}
        </div>
      </div>`;
    if (i >= 0) {
      const previous = items[(i + start.length - 1) % start.length],
        next = items[(i + 1) % start.length];
      pager.innerHTML = `<a href="#${previous.id}">${icon('arrow', 'reverse')} ${previous.name}</a>
        <a href="#${next.id}">${next.name} ${icon('arrow')}</a>`;
      activities[id]();
    }
    if (retained) {
      $('.theatre', dialog).replaceWith(retained);
      $('.model-caption', retained).textContent = w.model + ' · ' + w.drag;
      $('img', retained).alt = p.object;
      detailModel.updateButtons();
    } else detailModel = modelControls($('.theatre', dialog), p.mesh);
    if (id === 'sidon') {
      const stage = $('.theatre', dialog);
      $('.range', stage)?.remove();
      stage.append($('.range', body));
    }
    $('.enlarge-detail').onclick = () => toggleLarge(!dialog.classList.contains('large'));
    toggleLarge(keepLarge, false);
  }
  if (!dialog.open) {
    html.classList.add('reading');
    dialog.showModal();
  }
  if (!translating) {
    $('#dismiss').focus({ preventScroll: true });
    dialog.scrollTop = 0;
    if (!reduced.matches) {
      const ease = 'cubic-bezier(.19,1,.29,1)';
      body.animate(
        [
          { opacity: 0.35, translate: '0 12px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 430, easing: ease },
      );
      $('.theatre .model', body)?.animate(
        [
          { transform: 'translateY(9%) rotate(-5deg) scale(.87)' },
          { transform: 'translateY(-1%) rotate(.55deg) scale(1.008)', offset: 0.62 },
          { transform: 'none' },
        ],
        { duration: 830, easing: 'cubic-bezier(.2,.66,.22,1)' },
      );
    }
  } else dialog.scrollTop = lastPosition;
}
const isDetail = (id) => id === 'credits' || items.some((p) => p.id === id);
function route() {
  const id = location.hash.slice(1);
  if (isDetail(id)) showDetail(id);
  else if (html.classList.contains('reading')) {
    if (dialog.open) dialog.close();
    html.classList.remove('reading');
    detailModel?.destroy();
    detailModel = null;
    $('#detail-body').replaceChildren();
    document.title = 'Zongze Li — ' + words().role;
    if (opener) {
      const { link, y } = opener;
      opener = null;
      const trigger = link.isConnected ? link : $(`a.${link.classList[0]}[href="${link.hash}"]`);
      // Restore focus now. A later frame must not take it back from newly opened controls.
      trigger?.focus({ preventScroll: true });
      requestAnimationFrame(() => {
        if (dialog.open || (trigger && document.activeElement !== trigger)) return;
        window.scrollTo({ top: y, behavior: 'instant' });
        if (trigger) {
          const rect = trigger.getBoundingClientRect();
          if (rect.bottom < 20 || rect.top > innerHeight - 20)
            trigger.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      });
    }
  }
}
function dismiss() {
  if (history.state?.fromFolio) history.back();
  else {
    const locationId =
      location.hash === '#credits' ? '#contact' : '#work';
    history.replaceState(null, '', locationId);
    route();
    $(locationId).scrollIntoView({ behavior: 'instant' });
  }
}
document.addEventListener('click', (e) => {
  if (!e.composedPath().includes($('#toggle')) && $('.mast').classList.contains('open')) menu(false);
  const anchor = e.target.closest('a[href^="#"]');
  if (!anchor || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
  const id = anchor.hash.slice(1);
  if (!isDetail(id)) return;
  e.preventDefault();
  if (dialog.open) history.replaceState(history.state, '', anchor.hash);
  else {
    opener = { link: anchor, y: window.scrollY };
    history.pushState({ fromFolio: true }, '', anchor.hash);
  }
  route();
});
window.addEventListener('popstate', route);
$('#dismiss').onclick = dismiss;
// Escape leaves the enlarged view first. Native close requests are not always cancelable.
function exitSheet(e) {
  e.preventDefault();
  if (dialog.classList.contains('large')) toggleLarge(false);
  else dismiss();
}
dialog.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (e.repeat) e.preventDefault();
  else exitSheet(e);
});
dialog.addEventListener('cancel', (e) => {
  if (e.cancelable) exitSheet(e);
});
dialog.addEventListener('close', () => {
  if (!dialog.open && html.classList.contains('reading')) dismiss();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dismiss();
});

// The small activities use illustrative geometry or explicitly scoped measurements.
const svg = (name, view, content) =>
  `<svg class="diagram" viewBox="${view}" role="img" aria-label="${name}" fill="none" stroke="none">${content}</svg>`;
const info = (metric, unit, msg) => `<div class="metric">${metric}<small>${unit}</small></div><p>${msg}</p>`;
function slider(id, min, max, name, draw, unit = '') {
  $('#chart').innerHTML =
    `<div class="activity"><div id="sketch"></div><div id="live" aria-live="polite"></div></div>
    <label class="range" for="test">${name}<input type="range" id="test" min="${min}" max="${max}" value="${values[id]}"><output for="test" id="reading"></output></label>`;
  const input = $('#test');
  input.oninput = () => {
    const v = (values[id] = Number(input.value));
    $('#reading').value = v + unit;
    draw(v);
  };
  input.oninput();
}

function displace() {
  slider(
    'bimassflow',
    0,
    100,
    t('Displacement', '位移'),
    (v) => {
      const curves = Array.from({ length: 13 }, (_, j) => {
        const points = Array.from({ length: 78 }, (_, k) => {
          const a = (k / 77) * Math.PI * 2,
            r = j + 1;
          const x = 130 + r * 8.8 * Math.cos(a),
            y = 88 + r * 6.27 * Math.sin(a);
          const d = Math.exp(-((x - 145) ** 2 + (y - 89) ** 2) / 2400);
          return (x + 0.52 * d * v).toFixed(1) + ',' + (y - d * v * 0.27).toFixed(1);
        });
        return `<path d="M${points.join('L')}Z" stroke="${j < 3 ? '#bd4c26' : '#526756'}" stroke-width="1.8"/>`;
      });
      $('#sketch').innerHTML = svg(
        t('Contour displacement illustration', '轮廓位移示意图'),
        '0 0 260 180',
        curves.join(''),
      );
      $('#live').innerHTML = info(
        v + '%',
        '',
        t(
          'A local shift bends nearby contours while the outer edge barely moves.',
          '局部位移会让附近的轮廓弯曲，而外缘几乎不动。',
        ),
      );
    },
    '%',
  );
}
function week() {
  const days = t(['M', 'T', 'W', 'T', 'F', 'S', 'S'], ['一', '二', '三', '四', '五', '六', '日']);
  const names = t(
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    days.map((d) => '星期' + d),
  );
  $('#chart').innerHTML =
    '<div class="week">' +
    days.map((d, i) => `<button aria-label="${names[i]}">${d}${icon('check')}</button>`).join('') +
    `</div><div class="week-summary"><span id="count" role="status"></span><button id="clear">${t('Clear', '清空')}</button></div>`;
  const update = () => {
    const count = values.pilltrack.toString(2).split('1').length - 1;
    $('#count').textContent = t(count + ' of 7 days logged', '已记录 ' + count + ' / 7 天');
    $$('.week button').forEach((b, i) =>
      b.setAttribute('aria-pressed', String(!!(values.pilltrack & (1 << i)))),
    );
  };
  $$('.week button').forEach(
    (b, i) =>
      (b.onclick = () => {
        values.pilltrack ^= 1 << i;
        update();
      }),
  );
  $('#clear').onclick = () => {
    values.pilltrack = 0;
    update();
  };
  update();
}
function dice() {
  slider(
    'bitif',
    0,
    100,
    t('Offset', '偏移'),
    (v) => {
      const r = v / 100,
        score = (2 / Math.PI) * (Math.acos(r) - r * Math.sqrt(1 - r * r));
      let x = 146 - v * 0.66,
        y = 146 + v * 0.66;
      $('#sketch').innerHTML = svg(
        t(
          'Reference and predicted discs. Offset is a percentage of their diameter.',
          '真实圆与预测圆，偏移量为直径的百分比。',
        ),
        '0 0 292 168',
        '<defs><clipPath id="overlap"><circle cx="' +
          x +
          '" cy="84" r="66"/></clipPath><pattern id="dash" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#817255" stroke-width="1"/></pattern></defs>' +
          '<circle cx="' +
          x +
          '" cy="84" r="66" fill="url(#dash)" stroke="#a74323" stroke-width="1.5"/>' +
          '<circle cx="' +
          y +
          '" cy="84" r="66" stroke="#a74323" stroke-width="1.5" stroke-dasharray="4 4" fill="#a6b397" fill-opacity=".6"/><circle cx="' +
          y +
          '" cy="84" r="66" clip-path="url(#overlap)" fill="#a74323"/>',
      );
      $('#live').innerHTML = info(
        (score * 100).toFixed(1) + '%',
        'Dice',
        t(
          'Dice is twice the dark overlap divided by the sum of the circle areas. Shift one circle by a percentage of its diameter.',
          'Dice 等于深色重叠面积的两倍除以两圆面积之和。滑动可按直径的百分比平移其中一个圆。',
        ),
      );
    },
    '%',
  );
}
function bars(i, rows, unit, max, show, explain, mean = -1) {
  $('#chart').innerHTML =
    '<div class="activity stats"><div class="bars">' +
    rows
      .map(
        ([name, v], j) =>
          '<button class="bar" aria-pressed="' +
          (j === values[i]) +
          '"><span>' +
          name +
          '</span><i><b style="width:' +
          (v / max) * 100 +
          '%"></b>' +
          (mean > 0 ? '<s style="left:' + mean * 100 + '%"></s>' : '') +
          '</i><span>' +
          show(v) +
          '</span></button>',
      )
      .join('') +
    '</div><div class="readout" id="live" aria-live="polite"></div></div>';
  const select = (j) => {
    values[i] = j;
    $$('.bar').forEach((b, n) => b.setAttribute('aria-pressed', j === n));
    $('#live').innerHTML = info(show(rows[j][1]), unit, explain(j));
  };
  $$('.bar').forEach((b, j) => (b.onclick = () => select(j)));
  select(values[i]);
}
function scope() {
  const rows = [
    ['FBCCA', 10.6],
    ['TRCA', 25.6],
    [t('TDCA · original', 'TDCA · 原频率'), 33],
    [t('TDCA · revised', 'TDCA · 新频率'), 34.2],
  ];
  bars(
    'scope',
    rows,
    'bits/min',
    40,
    (v) => v.toFixed(1),
    (j) =>
      [
        t(
          'FBCCA is the baseline here. Select a different method to compare throughput.',
          '以 FBCCA 为基准。选择其他方法，对比每分钟传输的信息量。',
        ),
        t(
          'TRCA gains 15.0 bits/min over FBCCA on this offline comparison.',
          '这次离线比较中，TRCA 比 FBCCA 每分钟多传输 15.0 比特。',
        ),
        t(
          'TDCA kept the original frequency set here. Changing the frequencies added 1.2 bits/min.',
          '采用原频率组合的 TDCA 每分钟传输 33.0 比特，更换频率后增加 1.2 比特。',
        ),
        t(
          'The updated frequencies raised TDCA throughput by 1.2 bits/min. At rest, 1.40 false alarms/min exceeded our target of one.',
          '调整频率后，TDCA 每分钟多传输 1.2 比特。静息误触发为每分钟 1.40 次，仍高于 1 次的目标。',
        ),
      ][j],
  );
}
function ecg() {
  const m = [
    [t('Normal', '正常'), 0.9098039215686274],
    [t('AF', '房颤'), 0.8121212121212121],
    [t('Other', '其他'), 0.7639484978540773],
  ];
  const mean = m.reduce((s, x) => s + x[1], 0) / m.length;
  bars(
    'ecg',
    [[t('Mean', '均值'), mean], ...m],
    'F1',
    1,
    (v) => v.toFixed(3),
    (j) =>
      [
        t(
          'Each class counts equally. The vertical line marks their mean. Select a class to compare it.',
          '三个类别权重相同。竖线标出平均值，点选类别查看差异。',
        ),
        t(
          'Normal rhythms scored highest here. F1 combines precision with recall.',
          '正常心律的分数最高。F1 是精确率和召回率的调和平均数。',
        ),
        t('Atrial fibrillation scored 0.017 below the three-class mean.', '房颤的 F1 比三类平均值低 0.017。'),
        t(
          'Other rhythms scored lowest on this split, 0.065 below the mean.',
          '其他心律在这份留出集上的得分最低，比均值低 0.065。',
        ),
      ][j],
    mean,
  );
}
function sidon() {
  slider('sidon', 6, 10, t('Fourth pin', '第四个点'), (v) => {
    const set = [1, 2, 5, v],
      pairs = [];
    for (let k = 1; k < set.length; k++)
      for (let j = 0; j < k; j++) pairs.push([set[j], set[k], set[k] - set[j]]);
    const count = (d) => pairs.filter((p) => p[2] === d).length,
      repeat = pairs.find((p) => count(p[2]) > 1);
    let content = '<path d="M14 126H277" stroke="#817963"/>';
    for (let [a, b, d] of pairs) {
      let conflict = repeat && d === repeat[2];
      content +=
        '<path d="M' +
        (a * 29 - 14) +
        ' 125q' +
        14.5 * d +
        ' ' +
        -22 * d +
        ' ' +
        29 * d +
        ' 0" stroke="' +
        (conflict ? '#bd421a' : '#536751') +
        '" stroke-width="' +
        (conflict ? 3 : 1.6) +
        '"/>';
    }
    for (let n = 1; n <= 10; n++) {
      let inSet = set.includes(n);
      content +=
        '<circle cx="' +
        (n * 29 - 14) +
        '" cy="126" r="' +
        (inSet ? 5 : 2) +
        '" fill="' +
        (inSet ? '#a74323' : '#b4af9f') +
        '"/><text x="' +
        (n * 29 - 14) +
        '" y="149" font-size="13" fill="' +
        (inSet ? '#252521' : '#625e56') +
        '" text-anchor="middle">' +
        n +
        '</text>';
    }
    $('#sketch').innerHTML = svg(
      t('Positive differences for ', '正差示意图 ') + set.join(', '),
      '0 0 292 155',
      content,
    );
    const collision = repeat
      ? pairs
          .filter((p) => p[2] === repeat[2])
          .map((p) => p[1] + ' − ' + p[0])
          .join(' = ') +
        ' = ' +
        repeat[2]
      : '';
    $('#live').innerHTML = info(
      repeat ? t('Repeat', '重复') : t('Unique', '互异'),
      '',
      repeat
        ? collision + t('. Two pairs give the same difference.', '。两对数产生相同的正差。')
        : t(
            'All six distances in {1, 2, 5, ' + v + '} differ. Try adding 6 instead.',
            '集合 {1, 2, 5, ' + v + '} 的六个正差各不相同。试试把最后的数改为 6。',
          ),
    );
  });
}
const activities = { bitif: dice, bimassflow: displace, ecg, scope, sidon, pilltrack: week };
localize();
route();
