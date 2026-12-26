/* ===== Joyce Lee: main script =====
   Content comes from data/projects.json (edited with the built-in editor).
   data/images.json lists the web-sized copies made by scripts/build-images.py.
   Anything not listed there is shown from its original file. */

(function () {
  'use strict';

  // Each project's sky, sampled from its own drawings
  var SKY = {
    'mosaics-of-urban-giardino': '#f2b33d',
    'syraka': '#86afd6',
    'mycocycle-studio': '#ddafa6',
    'lucys-room': '#bcaad6',
    'south-west-campus': '#de7f62',
    'residential-works': '#c6d39b',
    'waterway-bridge': '#c4dde9'
  };
  var SPARE_SKIES = ['#e9c46a', '#9cc3c0', '#e0a48b', '#b3c58c'];

  /* The street. Heights are in % of the screen height.
     h: drawing height, g: where the ground line falls in the drawing (0 top, 1 bottom),
     land: points the walker follows [x, y] as fractions of the drawing, sea: stretch of open water. */
  var STREET = {
    'mosaics-of-urban-giardino': { img: 'mosaics', w: 2400, ih: 1350, h: 113, g: 0.64, soil: '#858584', start: 0.35,
      land: [[0, 0.667], [0.78, 0.655], [0.83, 0.585], [1, 0.585]] },
    'syraka': { img: 'syraka', w: 3200, ih: 1223, h: 80, g: 0.63, soil: '#925e40',
      land: [[0, 0.387], [0.11, 0.405], [0.3, 0.45], [0.36, 0.585], [0.44, 0.652], [0.835, 0.652], [0.87, 0.69], [1, 0.69]], sea: [0.86, 1] },
    'mycocycle-studio': { img: 'mycocycle', w: 2400, ih: 1376, h: 129, g: 0.785, soil: '#6f594b',
      land: [[0, 0.63], [0.085, 0.645], [0.13, 0.805], [0.9, 0.805], [0.96, 0.782], [1, 0.782]] },
    'lucys-room': { img: 'lucys', w: 2188, ih: 713, h: 78, g: 0.665, soil: '#b5ae83', land: [[0, 0.665], [1, 0.665]] },
    'south-west-campus': { img: 'campus-0', w: 2000, ih: 1142, h: 128, g: 0.71, soil: '#f1ece2', land: [[0, 0.71], [1, 0.71]],
      tags: [[0.095, 0.186, 'Jockey Club Innovation Tower'], [0.283, 0.27, 'Blocks VA and VS']],
      schemes: ['Void at the base', 'Stacked masses', 'Void at the centre', 'Void at the top', 'Massing follows circulation', 'Vertical foliage'] },
    'residential-works': { img: 'residential', w: 2400, ih: 1679, h: 88, g: 0.56, soil: '#fcfcfc', land: [[0, 0.57], [1, 0.57]] },
    'waterway-bridge': { img: 'bridge', w: 1722, ih: 1387, h: 118, g: 0.7, soil: '#3e443f', land: [[0, 0.71], [1, 0.71]], sea: [0, 1] }
  };
  var GROUND = 74; // the shared ground line, % of screen height

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var images = {};

  function byId(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function editing() { return document.body.classList.contains('edit-mode'); }
  function plain(meta) { return (meta || '').split(/\s*·\s*/).join(', '); }
  function link(slug) { return 'project.html?slug=' + encodeURIComponent(slug); }

  window.PortfolioApp = {
    data: null,

    loadData: function () {
      var self = this;
      var get = function (url) {
        return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
      };
      return Promise.all([
        get('./data/projects.json?v=' + Date.now()),
        get('./data/images.json').catch(function () { return {}; })
      ]).then(function (res) {
        images = res[1];
        self.data = res[0];
        self.render();
        return self.data;
      }).catch(function (err) {
        console.error(err);
        self.showLoadError();
      });
    },

    showLoadError: function () {
      var box = byId('project-content') || byId('projects-grid') || byId('about-content');
      if (box) box.innerHTML = '<div class="notice"><h1>The projects did not load</h1><p>Check your connection, then <a href="">reload the page</a>.</p></div>';
    },

    // Kept for the editor
    revealPage: function () {},

    render: function () {
      if (!this.data) return;
      this.renderHomepage();
      this.renderProjectPage();
      this.renderAboutPage();
    },

    sky: function (slug) {
      if (SKY[slug]) return SKY[slug];
      var i = this.data.projects.findIndex(function (p) { return p.slug === slug; });
      return SPARE_SKIES[Math.max(i, 0) % SPARE_SKIES.length];
    },

    find: function (slug) {
      return this.data.projects.filter(function (p) { return p.slug === slug; })[0] || null;
    },

    // <img> attributes for the right size of an image
    source: function (src, sizes) {
      var m = images[src];
      if (!m) return 'src="' + this.escapeHtml(src) + '"';
      var big = Math.min(m.w, 2000);
      var small = Math.min(m.w, 900);
      return 'src="' + m.b + '-s.webp" srcset="' + m.b + '-s.webp ' + small + 'w' +
        (big > small ? ', ' + m.b + '-l.webp ' + big + 'w' : '') + '" sizes="' + sizes + '" width="' + m.w + '" height="' + m.h + '"';
    },

    full: function (src) { return images[src] ? images[src].b + '-l.webp' : src; },

    ratio: function (img) {
      var a = img.aspectRatio;
      if (a && a !== 'original' && /^\d+\s*\/\s*\d+$/.test(a)) {
        var p = a.split('/');
        return p[0] / p[1];
      }
      var m = images[img.src];
      return m ? m.w / m.h : 4 / 3;
    },

    // ---------- Home ----------
    renderHomepage: function () {
      var grid = byId('projects-grid');
      if (!grid) return;
      var self = this;
      var site = this.data.site;
      byId('site-title').textContent = site.title;
      byId('site-subtitle').textContent = site.subtitle;
      byId('site-tagline').textContent = site.tagline;

      grid.innerHTML = '';
      this.data.projects.forEach(function (p, i) {
        var card = document.createElement('a');
        card.href = link(p.slug);
        card.className = 'project-card';
        card.setAttribute('data-slug', p.slug);
        card.style.setProperty('--sky', self.sky(p.slug));
        card.innerHTML = '<div class="project-card__image">' +
          (p.thumbnail ? '<img ' + self.source(p.thumbnail, '(max-width: 760px) 92vw, ' + (i % 7 < 4 ? '56vw' : '32vw')) + ' alt="" loading="lazy"' + self.buildFramingStyleAttr(p.thumbnailFraming) + '>' : '') +
          '</div><h3 class="project-card__title"></h3><p class="project-card__meta"></p>';
        card.querySelector('h3').textContent = p.title;
        card.querySelector('p').textContent = plain(p.cardMeta);
        grid.appendChild(card);
      });
      if (!editing() && window.JoyceStreet) window.JoyceStreet.build(this);
    },

    // ---------- Project ----------
    renderProjectPage: function () {
      var box = byId('project-content');
      if (!box) return;
      var self = this;
      var slug = window.previewSlug || new URLSearchParams(window.location.search).get('slug');
      var p = slug && this.find(slug);
      if (!p) {
        box.innerHTML = '<div class="notice"><h1>No project here</h1><p>That link does not match a project. <a href="index.html#projects">See all projects</a></p></div>';
        return;
      }
      if (!window.previewSlug) document.title = p.title + ', Joyce Lee';
      var root = byId('project-page') || document.body;
      root.style.setProperty('--sky', this.sky(p.slug));
      var esc = this.escapeHtml.bind(this);

      var heroIndex = p.images.findIndex(function (i) { return i.src && i.src === p.thumbnail; });
      var hero = heroIndex > -1 ? p.images[heroIndex] : null;
      this.gallery = [];

      var html = '<header class="project-page__field"><div class="container">' +
        '<h1 class="project-page__title">' + esc(p.title) + '</h1>' +
        '<p class="project-page__type">' + esc(p.type) + '</p>';
      if (p.thumbnail) {
        html += '<figure class="project-page__hero">' +
          this.zoomable(p.thumbnail, hero ? hero.caption : p.title, '100vw', '', ' fetchpriority="high"') +
          (hero && hero.caption ? '<figcaption class="project-page__caption">' + esc(hero.caption) + '</figcaption>' : '') + '</figure>';
      }
      html += '</div></header><div class="container"><div class="project-page__header"><div>';
      p.descriptions.forEach(function (d) { html += '<p class="project-page__description">' + d + '</p>'; });
      html += '</div><div class="project-page__meta">';
      p.meta.forEach(function (m) {
        html += '<div class="project-page__meta-item"><span class="label">' + esc(m.label) + '</span><span>' + esc(m.value) + '</span></div>';
      });
      html += '</div></div><div class="project-page__images">';

      // Visitors get the before/after slider and option picker in place of the loose images
      var skip = {};
      var swap = {};
      if (!editing()) {
        if (hero) skip[heroIndex] = true;
        p.images.forEach(function (img, i) {
          if (img.type !== 'video' && !img.src) skip[i] = true;
          if (p.compare && img.src === p.compare.before) swap[i] = self.compareHtml(p.compare);
          if (p.compare && img.src === p.compare.after) skip[i] = true;
          if (p.options && p.options.images.indexOf(img.src) === 0) swap[i] = self.optionsHtml(p.options);
          else if (p.options && p.options.images.indexOf(img.src) > 0) skip[i] = true;
        });
      }
      var list = p.images.map(function (img, i) { return { img: img, i: i }; }).filter(function (o) { return !skip[o.i]; });
      for (var n = 0; n < list.length; n++) {
        var a = list[n];
        var b = list[n + 1];
        if (swap[a.i]) { html += swap[a.i]; continue; }
        if (a.img.layout === 'half' && b && b.img.layout === 'half' && !swap[b.i]) {
          html += '<div class="project-page__image-row">' + this.buildImageHtml(a.img, true, a.i) + this.buildImageHtml(b.img, true, b.i) + '</div>';
          n++;
        } else {
          html += this.buildImageHtml(a.img, false, a.i);
        }
      }
      html += '</div></div>';

      var at = this.data.projects.indexOf(p);
      var next = this.data.projects[(at + 1) % this.data.projects.length];
      html += '<a class="next" href="' + link(next.slug) + '" style="--sky:' + this.sky(next.slug) + '"><div><p>Next project</p><div style="padding:0;gap:14px"><h2>' + esc(next.title) + '</h2><p>' + esc(plain(next.cardMeta)) + '</p></div></div>' +
        (next.thumbnail ? '<img ' + this.source(next.thumbnail, '(max-width: 760px) 100vw, 50vw') + ' alt="" loading="lazy">' : '') + '</a>';
      box.innerHTML = html;
      this.wireProject(box);
    },

    zoomable: function (src, caption, sizes, style, extra) {
      var n = this.gallery.push({ src: src, caption: caption || '' }) - 1;
      return '<button type="button" class="zoom" data-zoom="' + n + '" aria-label="Enlarge: ' + this.escapeAttr(caption || 'drawing') + '"><img ' + this.source(src, sizes) + ' alt="' + this.escapeAttr(caption) + '"' + (style ? ' style="' + style + '"' : '') + (extra || ' loading="lazy"') + '></button>';
    },

    escapeAttr: function (s) { return this.escapeHtml(s).replace(/"/g, '&quot;'); },

    buildImageHtml: function (img, isHalf, index) {
      var cap = img.caption ? '<figcaption class="project-page__caption">' + this.escapeHtml(img.caption) + '</figcaption>' : '<figcaption class="project-page__caption project-page__caption--empty"></figcaption>';
      var open = '<figure class="project-page__figure';
      if (img.type === 'video') {
        var id = this.escapeAttr(img.youtubeId);
        return open + '" data-image-index="' + index + '"><div class="project-page__image video"><button type="button" data-video="' + id + '">' +
          '<img ' + this.source('projects/syraka/porto-piccolo-ruins-mpx6ucva.png', '92vw') + ' alt="" loading="lazy" style="object-position:50% 62%"><span>Play the film</span></button></div>' + cap + '</figure>';
      }
      var r = this.ratio(img);
      var tall = !isHalf && r < 1.15;
      var fit = img.fit || (img.aspectRatio === 'original' ? 'contain' : 'cover');
      return open + (tall ? ' project-page__figure--tall' : '') + '" data-image-index="' + index + '" style="--r:' + r.toFixed(4) + '">' +
        '<div class="project-page__image" style="aspect-ratio:' + r.toFixed(4) + '">' +
        (img.src ? this.zoomable(img.src, img.caption, isHalf ? '(max-width: 760px) 92vw, 48vw' : '92vw', 'object-fit:' + fit + ';object-position:' + this.escapeAttr(img.focal || '50% 50%')) : '<span>' + this.escapeHtml(img.caption) + '</span>') +
        '</div>' + cap + '</figure>';
    },

    compareHtml: function (c) {
      return '<figure class="compare project-page__figure--tall"><div class="compare__frame"><img ' + this.source(c.after, '92vw') + ' alt="' + this.escapeAttr(c.labels[1]) + '" loading="lazy">' +
        '<img class="compare__top" ' + this.source(c.before, '92vw') + ' alt="' + this.escapeAttr(c.labels[0]) + '" loading="lazy">' +
        '<span class="compare__tag">' + this.escapeHtml(c.labels[0]) + '</span><span class="compare__tag">' + this.escapeHtml(c.labels[1]) + '</span>' +
        '<div class="compare__grip" aria-hidden="true"><svg width="30" height="16" viewBox="0 0 30 16" fill="none" stroke="#241c19" stroke-width="2"><path d="M9 1 2 8l7 7M21 1l7 7-7 7"/></svg></div>' +
        '<input type="range" min="0" max="100" value="50" step="0.5" aria-label="' + this.escapeAttr(c.labels[0] + ' or ' + c.labels[1]) + '"></div>' +
        '<figcaption class="project-page__caption">' + this.escapeHtml(c.caption) + '</figcaption></figure>';
    },

    optionsHtml: function (o) {
      var self = this;
      return '<figure class="options"><div class="options__frame">' + o.images.map(function (s, i) {
        return '<img ' + self.source(s, '92vw') + ' alt="' + self.escapeAttr(o.labels[i]) + '"' + (i ? '' : ' class="is-on"') + '>';
      }).join('') + '</div><div class="options__list" role="group" aria-label="Design options">' + o.labels.map(function (l, i) {
        return '<button type="button" aria-pressed="' + !i + '">' + self.escapeHtml(l) + '</button>';
      }).join('') + '</div><figcaption class="project-page__caption">' + this.escapeHtml(o.caption) + '</figcaption></figure>';
    },

    wireProject: function (box) {
      var gallery = this.gallery;
      box.querySelectorAll('[data-zoom]').forEach(function (b) {
        b.addEventListener('click', function () { if (!editing()) Viewer.open(gallery, +b.getAttribute('data-zoom'), b); });
      });
      box.querySelectorAll('[data-video]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (editing()) return;
          var f = document.createElement('iframe');
          f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-video') + '?autoplay=1';
          f.title = 'Film';
          f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
          f.allowFullscreen = true;
          b.replaceWith(f);
          f.focus();
        });
      });
      box.querySelectorAll('.compare__frame').forEach(function (f) {
        f.querySelector('input').addEventListener('input', function (e) { f.style.setProperty('--x', e.target.value + '%'); });
      });
      box.querySelectorAll('.options').forEach(function (o) {
        var pics = o.querySelectorAll('.options__frame img');
        var btns = o.querySelectorAll('button');
        btns.forEach(function (b, i) {
          b.addEventListener('click', function () {
            pics.forEach(function (x, j) { x.classList.toggle('is-on', i === j); });
            btns.forEach(function (x, j) { x.setAttribute('aria-pressed', String(i === j)); });
          });
        });
      });
    },

    renderAboutPage: function () {
      var container = document.getElementById('about-content');
      if (!container || !this.data.about) return;

      var about = this.data.about;
      var html = '';

      html += '<div class="about-page__field"><div class="container about-page__intro">';
      html += '<div class="about-page__photo" id="about-photo">';
      if (about.photo) {
        html += '<img ' + this.source(about.photo, '(max-width: 760px) 92vw, 48vw') + ' alt="Pen drawings by ' + this.escapeAttr(about.name) + '"' + this.buildFramingStyleAttr(about.photoFraming) + '>';
      }
      html += '</div>';
      html += '<div class="about-page__bio">';
      html += '<h1 id="about-name">' + this.escapeHtml(about.name) + '</h1>';
      html += '<span class="label" id="about-title">' + this.escapeHtml(about.title) + '</span>';
      html += '<div id="about-bio" class="about-page__bio-text">' + this.formatBioHtml(about.bio) + '</div>';
      html += '<div class="about-page__contact">';
      html += '<a href="mailto:' + this.escapeHtml(about.email) + '" id="about-email">' + this.escapeHtml(about.email) + '</a>';
      html += '<a href="tel:' + this.escapeHtml(about.phone.replace(/\s/g, '').replace(/^0/, '+44')) + '" id="about-phone">' + this.escapeHtml(about.phone) + '</a>';
      if (about.linkedin) {
        var linkedinUrl = about.linkedin.replace(/^https?:\/\//, '');
        html += '<a href="https://' + this.escapeHtml(linkedinUrl) + '" id="about-linkedin" target="_blank" rel="noopener">' + this.escapeHtml(about.linkedin) + '</a>';
      }
      html += '</div></div></div></div><div class="container">';

      var self = this;
      (about.sections || []).forEach(function (section, sIdx) {
        html += '<section class="about-section" data-section-index="' + sIdx + '">';
        html += '<h2 class="about-section__title" data-section-title="' + sIdx + '">' + self.escapeHtml(section.title) + '</h2>';

        html += '<div class="about-section__items">';
        if (section.type === 'experience') {
          (section.items || []).forEach(function (item, iIdx) {
            html += '<div class="experience-item" data-section-index="' + sIdx + '" data-item-index="' + iIdx + '">';
            html += '<span class="experience-item__date" data-field="date">' + self.escapeHtml(item.date) + '</span>';
            html += '<div>';
            html += '<p class="experience-item__role" data-field="role">' + self.escapeHtml(item.role) + '</p>';
            if (item.org || editing()) html += '<p class="experience-item__org" data-field="org">' + self.escapeHtml(item.org) + '</p>';
            if (item.desc || editing()) html += '<p class="experience-item__desc" data-field="desc">' + self.escapeHtml(item.desc) + '</p>';
            html += '</div></div>';
          });
        } else if (section.type === 'skills') {
          html += '<div class="skills-grid">';
          (section.groups || []).forEach(function (group, gIdx) {
            html += '<div class="skills-group" data-section-index="' + sIdx + '" data-group-index="' + gIdx + '">';
            html += '<h4 data-field="heading">' + self.escapeHtml(group.heading) + '</h4>';
            html += '<ul>';
            (group.items || []).forEach(function (skill, skIdx) {
              html += '<li data-skill-index="' + skIdx + '">';
              html += '<span data-field="skill">' + self.escapeHtml(skill) + '</span>';
              html += '</li>';
            });
            html += '</ul></div>';
          });
          html += '</div>';
        }

        html += '</div></section>';
      });
      html += '</div>';

      container.innerHTML = html;
    },

    buildFramingStyleAttr: function (framing) {
      if (!framing || (!framing.fit && !framing.focal)) return '';
      var fit = framing.fit || 'cover';
      var focal = framing.focal || '50% 50%';
      return ' style="object-fit:' + fit + ';object-position:' + focal + ';"';
    },

    applyFramingStyle: function (imgEl, framing) {
      if (!framing) return;
      if (framing.fit) imgEl.style.objectFit = framing.fit;
      if (framing.focal) imgEl.style.objectPosition = framing.focal;
    },

    escapeHtml: function (str) {
      if (!str) return '';
      var div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },

    splitBioParagraphs: function (bio) {
      if (!bio) return [];
      var parts = bio.split(/\n\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
      if (parts.length <= 1 && bio.indexOf('\n') !== -1) {
        parts = bio.split(/\n/).map(function (p) { return p.trim(); }).filter(Boolean);
      }
      return parts;
    },

    formatBioHtml: function (bio) {
      var parts = this.splitBioParagraphs(bio);
      if (!parts.length) return '<p></p>';
      var self = this;
      return parts.map(function (part) {
        return '<p>' + self.escapeHtml(part) + '</p>';
      }).join('');
    },

    readBioFromElement: function (el) {
      if (!el) return '';
      var parts = [];
      var i;
      for (i = 0; i < el.childNodes.length; i++) {
        var node = el.childNodes[i];
        if (node.nodeType === 1 && (node.nodeName === 'P' || node.nodeName === 'DIV')) {
          var text = node.textContent.trim();
          if (text) parts.push(text);
        } else if (node.nodeType === 3) {
          text = node.textContent.trim();
          if (text) parts.push(text);
        }
      }
      if (parts.length) return parts.join('\n\n');
      var inner = el.innerText.trim();
      if (!inner) return '';
      return inner.split(/\n\n+/).map(function (s) { return s.trim(); }).filter(Boolean).join('\n\n');
    }
  };

  // Strip cache-bust params from URL after reload
  (function cleanReloadParams() {
    var url = new URL(window.location.href);
    if (!url.searchParams.has('_v') && !url.searchParams.has('_reload')) return;
    url.searchParams.delete('_v');
    url.searchParams.delete('_reload');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  })();

  // ---------- Drawing viewer: zoom, pan, step through ----------
  var Viewer = (function () {
    var dlg, pane, pic, text, zoomBtn, list, at, from;
    var s = 1, x = 0, y = 0, pts = {}, start = null, moved = false;

    function apply() {
      pic.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
      pane.classList.toggle('is-zoomed', s > 1);
      zoomBtn.textContent = s > 1 ? 'Fit' : 'Zoom in';
    }
    function bound() {
      x = clamp(x, pane.clientWidth * (1 - s), 0);
      y = clamp(y, pane.clientHeight * (1 - s), 0);
    }
    function zoom(to, cx, cy) {
      to = clamp(to, 1, 6);
      x = cx - (cx - x) * to / s;
      y = cy - (cy - y) * to / s;
      s = to;
      bound();
      apply();
    }
    function show(n) {
      at = (n + list.length) % list.length;
      s = 1; x = 0; y = 0;
      pic.src = window.PortfolioApp.full(list[at].src);
      pic.alt = list[at].caption;
      text.textContent = list[at].caption;
      apply();
    }
    function local(e) {
      var r = pane.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    function make() {
      dlg = document.createElement('dialog');
      dlg.className = 'viewer';
      dlg.setAttribute('aria-label', 'Drawing viewer');
      dlg.innerHTML = '<div class="viewer__pane"><img alt="" draggable="false"></div><div class="viewer__bar"><p aria-live="polite"></p><button type="button" data-v="zoom">Zoom in</button><button type="button" data-v="prev">Previous</button><button type="button" data-v="next">Next</button><button type="button" data-v="close">Close</button></div>';
      document.body.appendChild(dlg);
      pane = dlg.querySelector('.viewer__pane');
      pic = dlg.querySelector('img');
      text = dlg.querySelector('p');
      zoomBtn = dlg.querySelector('[data-v=zoom]');
      dlg.addEventListener('click', function (e) {
        var v = e.target.getAttribute('data-v');
        if (v === 'close') dlg.close();
        if (v === 'prev') show(at - 1);
        if (v === 'next') show(at + 1);
        if (v === 'zoom') zoom(s > 1 ? 1 : 2.5, pane.clientWidth / 2, pane.clientHeight / 2);
      });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
        if (e.key === '+' || e.key === '=') zoom(s * 1.4, pane.clientWidth / 2, pane.clientHeight / 2);
        if (e.key === '-') zoom(s / 1.4, pane.clientWidth / 2, pane.clientHeight / 2);
      });
      dlg.addEventListener('close', function () {
        document.documentElement.style.overflow = '';
        pic.removeAttribute('src');
        pts = {};
        if (from) from.focus({ preventScroll: true });
      });
      pane.addEventListener('wheel', function (e) {
        e.preventDefault();
        var p = local(e);
        zoom(s * Math.exp(-e.deltaY * 0.002), p[0], p[1]);
      }, { passive: false });
      pane.addEventListener('pointerdown', function (e) {
        pane.setPointerCapture(e.pointerId);
        pts[e.pointerId] = local(e);
        moved = Object.keys(pts).length > 1;
        start = local(e);
      });
      pane.addEventListener('pointermove', function (e) {
        if (!pts[e.pointerId]) return;
        var now = local(e), old = pts[e.pointerId], ids = Object.keys(pts);
        if (ids.length === 2) {
          var o = pts[ids[0] == e.pointerId ? ids[1] : ids[0]];
          var d0 = Math.hypot(old[0] - o[0], old[1] - o[1]) || 1;
          zoom(s * Math.hypot(now[0] - o[0], now[1] - o[1]) / d0, (now[0] + o[0]) / 2, (now[1] + o[1]) / 2);
        } else if (s > 1) {
          x += now[0] - old[0];
          y += now[1] - old[1];
          bound();
          apply();
        }
        if (Math.hypot(now[0] - start[0], now[1] - start[1]) > 8) moved = true;
        pts[e.pointerId] = now;
      });
      pane.addEventListener('pointerup', function (e) {
        var p = local(e), one = Object.keys(pts).length === 1;
        delete pts[e.pointerId];
        if (!one || !start) return;
        if (!moved) zoom(s > 1 ? 1 : 2.5, p[0], p[1]);
        else if (s === 1 && Math.abs(p[0] - start[0]) > 60) show(at + (p[0] < start[0] ? 1 : -1));
      });
      pane.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; });
    }
    return {
      open: function (items, n, opener) {
        if (!dlg) make();
        list = items;
        from = opener;
        show(n);
        document.documentElement.style.overflow = 'hidden';
        dlg.showModal();
      }
    };
  })();

  // ---------- The street ----------
  window.JoyceStreet = (function () {
    var street = byId('street');
    if (!street) return null;
    var stage = street.querySelector('.stage');
    var track, walker, bar, app;
    var plots = [];
    var W, H, intro, total, pace, unit, firstStart;
    var last = -1, facing = 1, drag = null, suppress = false, gliding = 0, queued = false;

    function terrain(p, f) {
      var l = p.cfg.land;
      for (var i = 1; i < l.length; i++) {
        if (f <= l[i][0]) {
          var t = (f - l[i - 1][0]) / (l[i][0] - l[i - 1][0]);
          return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t;
        }
      }
      return l[l.length - 1][1];
    }

    function build(portfolio) {
      app = portfolio;
      var esc = app.escapeHtml.bind(app);
      stage.querySelectorAll('.track, .walker, .scalebar').forEach(function (e) { e.remove(); });
      plots = app.data.projects.map(function (p) {
        var cfg = STREET[p.slug];
        if (!cfg) {
          // A project added in the editor stands on the street as its own picture
          cfg = { src: p.thumbnail, w: 4, ih: 3, h: 44, g: 1, soil: '#8b8178', land: [[0, 1], [1, 1]] };
        }
        return { p: p, cfg: cfg, sky: app.sky(p.slug) };
      });
      track = document.createElement('div');
      track.className = 'track';
      var html = '<div class="intro"><h1 class="intro__name">Joyce Lee</h1><div class="intro__soil"></div><div class="intro__text"></div></div>';
      plots.forEach(function (o, i) {
        var c = o.cfg, eager = i < 2 ? '' : ' fetchpriority="low"', pic;
        var file = function (n) { return 'src="assets/street/' + n + '.webp" srcset="assets/street/' + n + '-s.webp 1300w, assets/street/' + n + '.webp ' + c.w + 'w" sizes="' + (window.innerWidth < 760 ? '430px' : Math.round(c.h / 100 * window.innerHeight * c.w / c.ih) + 'px') + '"'; };
        if (c.schemes) pic = c.schemes.map(function (s, n) { return '<img class="plot__img' + (n ? '' : ' is-on') + '" data-scheme="' + n + '" ' + file('campus-' + n) + ' alt=""' + eager + '>'; }).join('') + c.tags.map(function (t) { return '<p class="plot__tag">' + t[2] + '</p>'; }).join('') + '<p class="plot__tag plot__scheme"></p>';
        else if (c.img) pic = '<img class="plot__img" ' + file(c.img) + ' alt=""' + eager + '>';
        else pic = c.src ? '<img class="plot__img" src="' + esc(app.full(c.src)) + '" alt="">' : '';
        html += '<section class="plot" data-i="' + i + '"><div class="plot__soil" style="background:' + c.soil + '"></div>' + pic +
          '<div class="plot__label"><h2 class="plot__title"><a href="' + link(o.p.slug) + '">' + esc(o.p.title) + '</a></h2><p class="plot__type">' + esc(o.p.type) + '<br>' + esc(plain(o.p.cardMeta)) + '</p>' +
          '<a class="plot__open" href="' + link(o.p.slug) + '" tabindex="-1" aria-hidden="true">Open project</a></div></section>';
      });
      track.innerHTML = html;
      track.querySelector('.intro__text').innerHTML = '<p>' + esc(app.data.about.title) + ', Bristol.</p><p>Keep scrolling to walk through ' + (['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][plots.length] || plots.length) + ' projects, or <a href="#projects">see them all at once</a>.</p>';
      walker = document.createElement('div');
      walker.className = 'walker';
      walker.innerHTML = '<svg viewBox="0 0 120 44" aria-hidden="true"><path d="M4 14 34 22 60 2 86 22 116 14 94 42H26Z" fill="#fff" stroke="#8a4a4a" stroke-width="2.2" stroke-linejoin="round"/><path d="M34 22 60 42 86 22" fill="none" stroke="#8a4a4a" stroke-width="1.4"/></svg><img src="assets/street/walker.webp" alt="">';
      bar = document.createElement('nav');
      bar.className = 'scalebar';
      bar.setAttribute('aria-label', 'Jump to a project');
      bar.innerHTML = plots.map(function (o) { return '<button type="button" aria-label="' + app.escapeAttr(o.p.title) + '"><i></i><span>' + esc(o.p.title) + '</span></button>'; }).join('');
      stage.append(track, walker, bar);
      intro = track.querySelector('.intro');
      track.querySelectorAll('.plot').forEach(function (el, i) {
        var o = plots[i];
        o.el = el;
        o.label = el.querySelector('.plot__label');
        o.imgs = el.querySelectorAll('.plot__img');
        o.scheme = el.querySelector('.plot__scheme');
        o.btn = bar.children[i];
        o.fill = o.btn.firstChild;
        o.btn.addEventListener('click', function () { go(i, !reduced); });
        el.addEventListener('click', function (e) {
          if (suppress || e.target.closest('a')) return;
          var a = document.createElement('a');
          a.href = link(o.p.slug);
          document.body.appendChild(a);
          a.click();
          a.remove();
        });
        el.addEventListener('focusin', function () {
          stage.scrollLeft = 0;
          track.scrollLeft = 0;
          if (el.matches(':focus-within') && document.activeElement.matches(':focus-visible')) go(i, false);
        });
      });
      layout();
      if (!placed) { placed = true; place(); if (document.fonts) document.fonts.ready.then(place); }
    }

    // The street gets its length from the data, so put people back where they
    // were (Back button) or where the link pointed (#projects) once it exists
    var placed = false, touched = false;
    function place() {
      if (touched) return;
      var nav = performance.getEntriesByType('navigation')[0], y = null;
      try { y = sessionStorage.getItem('streetScroll'); } catch (e) {}
      if (nav && nav.type === 'back_forward' && y) window.scrollTo(0, +y);
      else if (location.hash === '#projects') byId('projects').scrollIntoView();
    }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { window.addEventListener(t, function () { touched = true; }, { passive: true }); });
    window.addEventListener('pagehide', function () { try { sessionStorage.setItem('streetScroll', window.scrollY); } catch (e) {} });

    function layout() {
      if (!track) return;
      W = stage.clientWidth;
      H = stage.clientHeight;
      if (!W || !H) return;
      unit = W < 760 ? 0.62 : W < 1100 ? 0.8 : 1;
      var iw = W < 760 ? W * 0.42 : W * 0.4;
      intro.style.width = iw + 'px';
      var x = iw;
      plots.forEach(function (o, i) {
        var c = o.cfg;
        o.h = c.h / 100 * H * unit;
        // the bridge view always fills the sky
        if (c.img === 'bridge') o.h = Math.max(o.h, GROUND / 100 * H / c.g, H);
        o.w = o.h * c.w / c.ih;
        if (i === plots.length - 1) o.w = Math.max(c.img === 'bridge' ? Math.min(o.w, W * 1.35) : o.w, W);
        o.top = GROUND / 100 * H - o.h * c.g;
        o.x = x;
        o.el.style.width = o.w + 'px';
        o.imgs.forEach(function (im) {
          im.style.top = o.top + 'px';
          im.style.height = o.h + 'px';
          im.style.objectFit = 'cover';
          im.style.objectPosition = c.img === 'bridge' ? '38% 50%' : '';
        });
        o.el.querySelector('.plot__soil').style.top = (o.top + o.h - 2) + 'px';
        if (o.scheme) {
          o.el.querySelectorAll('.plot__tag').forEach(function (el, n) {
            var t = c.tags[n] || [0.574, 0.358];
            el.style.cssText = 'left:' + o.w * t[0] + 'px;width:' + o.w * t[1] + 'px;top:' + (o.top + o.h * 0.795) + 'px';
          });
        }
        o.lw = o.label.offsetWidth;
        x += o.w;
      });
      total = x;
      var first = plots[0];
      var ground = first.top + first.h * first.cfg.land[0][1];
      var soil = track.querySelector('.intro__soil');
      soil.style.top = ground + 'px';
      soil.style.backgroundSize = first.w + 'px auto';
      if (first.cfg.img !== 'mosaics') { soil.style.background = first.cfg.soil; }
      track.querySelector('.intro__text').style.top = '';
      var name = track.querySelector('.intro__name');
      track.querySelector('.intro__text').style.top = (name.offsetTop + name.offsetHeight + H * (W < 760 || H < 520 ? 0.015 : 0.045)) + 'px';
      // the first title waits until the name has room
      firstStart = Math.max(first.w * (first.cfg.start || 0), name.offsetLeft + name.offsetWidth - first.x + W * 0.02);
      pace = W < 760 ? 1.5 : 1.7;
      street.style.height = Math.round((total - W) / pace + H) + 'px';
      last = -1;
      draw();
    }

    function mix(a, b, t) {
      var p = function (h, i) { return parseInt(h.substr(i, 2), 16); };
      return 'rgb(' + [1, 3, 5].map(function (i) { return Math.round(p(a, i) + (p(b, i) - p(a, i)) * t); }).join(',') + ')';
    }

    function draw() {
      queued = false;
      if (!total) return;
      if (!street.offsetHeight) { document.querySelector('.nav').classList.remove('is-away'); return; }
      var top = -street.getBoundingClientRect().top;
      var X = clamp(top * pace, 0, total - W);
      document.querySelector('.nav').classList.toggle('is-away', top > street.offsetHeight - H * 0.5);
      if (X === last) return;
      if (last >= 0 && Math.abs(X - last) > 0.5) facing = X > last ? 1 : -1;
      last = X;
      track.style.transform = 'translate3d(' + -X + 'px,0,0)';

      // sky: blend across each boundary as it crosses the middle of the screen
      var mid = X + W / 2, sky = plots[0].sky, now = 0, i, o;
      for (i = 0; i < plots.length; i++) if (mid >= plots[i].x) now = i;
      sky = plots[now].sky;
      for (i = 1; i < plots.length; i++) {
        var d = (mid - plots[i].x) / (W * 0.45);
        if (Math.abs(d) < 1) sky = mix(plots[i - 1].sky, plots[i].sky, (d + 1) / 2);
      }
      stage.style.background = sky;

      // the walker keeps to one side of the screen and follows the ground
      var sx = W * (W < 760 ? 0.2 : 0.16);
      var end = clamp((X - (total - W) + W * 0.5) / (W * 0.5), 0, 1);
      sx += end * W * 0.14;
      var wx = X + sx, y, sea = false;
      if (wx < plots[0].x) y = plots[0].top + plots[0].h * plots[0].cfg.land[0][1];
      for (i = 0; i < plots.length; i++) {
        o = plots[i];
        if (wx >= o.x && wx <= o.x + o.w) {
          var f = (wx - o.x) / o.w;
          y = o.top + o.h * terrain(o, f);
          sea = !!(o.cfg.sea && f >= o.cfg.sea[0]);
        }
        // names stay beside you while you pass
        var from = i === 0 ? firstStart : 0;
        o.label.style.transform = 'translate3d(' + clamp(X - o.x, from, Math.max(from, o.w - o.lw)) + 'px,0,0)';
        o.fill.style.transform = 'scaleX(' + clamp((mid - o.x) / o.w, 0, 1) + ')';
        if (i === now) o.btn.setAttribute('aria-current', 'true'); else o.btn.removeAttribute('aria-current');
        if (o.scheme) {
          // walking past flips through the competing schemes
          var n = clamp(Math.floor((X + W * 0.75 - o.x - o.w * 0.45) / (o.w * 0.55) * 6), 0, 5);
          if (n !== o.n) {
            o.n = n;
            o.imgs.forEach(function (im, j) { im.classList.toggle('is-on', j === n); });
            o.scheme.textContent = o.cfg.schemes[n];
          }
        }
      }
      var step = reduced ? 0 : Math.sin(X / 17);
      walker.classList.toggle('is-afloat', sea);
      walker.style.transform = 'translate3d(' + sx + 'px,' + y + 'px,0) translate(-50%,-100%)';
      walker.lastChild.style.transform = sea
        ? 'translateY(-1vh) scaleX(' + facing + ')'
        : 'translateY(' + -Math.abs(step) * 5 + 'px) rotate(' + step * 2.5 + 'deg) scaleX(' + facing + ')';
    }

    function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

    function go(i, smooth) {
      gliding++; // stop any leftover swipe momentum
      var o = plots[i];
      var X = i === 0 ? o.x + o.w * 0.2 : o.x + Math.min(W * 0.04, 40);
      window.scrollTo({ top: street.offsetTop + X / pace, behavior: smooth ? 'smooth' : 'auto' });
    }

    // Swipe or drag sideways
    stage.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('.scalebar')) return;
      drag = { x: e.clientX, x0: e.clientX, v: 0, t: e.timeStamp, id: e.pointerId };
      suppress = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(e.clientX - drag.x0) > 7) suppress = true;
      drag.v = dx / Math.max(1, e.timeStamp - drag.t);
      drag.t = e.timeStamp;
      drag.x = e.clientX;
      window.scrollBy(0, -dx / pace);
    });
    window.addEventListener('pointerup', function () {
      if (!drag) return;
      setTimeout(function () { suppress = false; }, 0); // only swallow the click that ends this drag
      var v = clamp(drag.v * 16, -45, 45), mine = ++gliding;
      drag = null;
      if (reduced) return;
      (function glide() {
        if (Math.abs(v) < 0.5 || drag || mine !== gliding) return;
        window.scrollBy(0, -v / pace);
        v *= 0.94;
        requestAnimationFrame(glide);
      })();
    });
    window.addEventListener('pointercancel', function () { drag = null; });
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
    stage.addEventListener('click', function (e) { if (suppress) { e.preventDefault(); e.stopPropagation(); } }, true);
    stage.addEventListener('wheel', function (e) {
      gliding++;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); window.scrollBy(0, e.deltaX / pace); }
    }, { passive: false });
    document.addEventListener('keydown', function (e) {
      if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.metaKey || e.ctrlKey || e.altKey || editing() || document.querySelector('dialog[open]')) return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !plots.length || !street.offsetParent && !street.offsetHeight) return;
      var r = street.getBoundingClientRect();
      if (r.bottom < H * 0.6) return;
      e.preventDefault();
      var mid = last + W / 2, now = -1;
      plots.forEach(function (o, i) { if (mid >= o.x) now = i; });
      if (last < 5) now = -1;
      if (e.key === 'ArrowRight') { if (now < plots.length - 1) go(now + 1, !reduced); }
      else if (now > 0) go(now - 1, !reduced);
      else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    window.addEventListener('scroll', ask, { passive: true });
    new ResizeObserver(function () { layout(); }).observe(stage);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

    return { build: build, layout: layout };
  })();

  // ---------- Copy the email address ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var say = function (t) { var was = 'Copy email'; b.textContent = t; setTimeout(function () { b.textContent = was; }, 2200); };
    (navigator.clipboard ? navigator.clipboard.writeText(b.getAttribute('data-copy')) : Promise.reject()).then(function () { say('Copied'); }, function () { say('Select it to copy'); });
  });

  window.PortfolioApp.loadData();

  // --- Site update detection and reload ---
  window.SiteUpdates = (function () {
    var POLL_INTERVAL = 15000;
    var STORAGE_KEY = 'portfolio_site_version';
    var loadedVersion = null;
    var latestRemoteVersion = null;
    var promptVisible = false;
    var dismissedVersion = null;

    function getVersionUrl() {
      if (window.location.pathname.indexOf('/projects/') !== -1) {
        return '../../version.json';
      }
      return './version.json';
    }

    function fetchVersion() {
      return fetch(getVersionUrl() + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function (response) {
          if (!response.ok) throw new Error('version unavailable');
          return response.json();
        })
        .then(function (data) {
          return data && data.version ? String(data.version) : null;
        });
    }

    function performReload() {
      var doReload = function () {
        if (window.navigation && typeof window.navigation.reload === 'function') {
          window.navigation.reload({ cacheMode: 'no-store' }).catch(function () {
            var url = new URL(window.location.href);
            url.searchParams.delete('_v');
            url.searchParams.delete('_reload');
            url.searchParams.set('_v', Date.now().toString());
            window.location.replace(url.href);
          });
          return;
        }
        var url = new URL(window.location.href);
        url.searchParams.delete('_v');
        url.searchParams.delete('_reload');
        url.searchParams.set('_v', Date.now().toString());
        window.location.replace(url.href);
      };

      if ('caches' in window) {
        caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (key) { return caches.delete(key); }));
        }).finally(doReload);
      } else {
        doReload();
      }
    }

    function showPrompt(opts) {
      opts = opts || {};
      if (promptVisible || document.getElementById('update-modal-overlay')) return;
      promptVisible = true;

      var overlay = document.createElement('div');
      overlay.id = 'update-modal-overlay';
      overlay.className = 'update-modal-overlay open';

      var modal = document.createElement('div');
      modal.className = 'update-modal';

      var heading = document.createElement('h3');
      heading.textContent = opts.title || 'Site updated';
      modal.appendChild(heading);

      var message = document.createElement('p');
      message.textContent = opts.message || 'A new version of this site is available. Reload to see the latest content.';
      modal.appendChild(message);

      var actions = document.createElement('div');
      actions.className = 'update-modal__actions';

      if (opts.allowLater !== false) {
        var laterBtn = document.createElement('button');
        laterBtn.type = 'button';
        laterBtn.textContent = 'Later';
        laterBtn.addEventListener('click', function () {
          dismissedVersion = latestRemoteVersion;
          overlay.remove();
          promptVisible = false;
        });
        actions.appendChild(laterBtn);
      }

      var reloadBtn = document.createElement('button');
      reloadBtn.type = 'button';
      reloadBtn.className = 'update-modal__btn-primary';
      reloadBtn.textContent = 'Reload';
      reloadBtn.addEventListener('click', function () {
        performReload();
      });

      actions.appendChild(reloadBtn);
      modal.appendChild(actions);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
    }

    function checkForUpdate() {
      fetchVersion()
        .then(function (remoteVersion) {
          if (!remoteVersion) return;

          if (loadedVersion === null) {
            loadedVersion = remoteVersion;
            return;
          }

          if (remoteVersion !== loadedVersion) {
            latestRemoteVersion = remoteVersion;
            if (remoteVersion !== dismissedVersion) {
              showPrompt();
            }
          }
        })
        .catch(function () {});
    }

    function notifyPublished(version) {
      if (version) {
        latestRemoteVersion = String(version);
        try {
          localStorage.setItem(STORAGE_KEY, latestRemoteVersion);
          localStorage.removeItem(STORAGE_KEY);
        } catch (e) {}
      }
      showPrompt({
        title: 'Published successfully',
        message: 'Reload to load the latest styles and content across this page.',
        allowLater: true
      });
    }

    if (window.location.protocol !== 'file:') {
      fetchVersion()
        .then(function (version) {
          loadedVersion = version;
          setInterval(checkForUpdate, POLL_INTERVAL);
          document.addEventListener('visibilitychange', function () {
            if (!document.hidden) checkForUpdate();
          });
          window.addEventListener('focus', checkForUpdate);
        })
        .catch(function () {});

      window.addEventListener('storage', function (e) {
        if (e.key !== STORAGE_KEY || !e.newValue) return;
        fetchVersion()
          .then(function (remoteVersion) {
            if (!remoteVersion || remoteVersion === loadedVersion) return;
            latestRemoteVersion = remoteVersion;
            if (remoteVersion !== dismissedVersion) {
              showPrompt({
                title: 'Site updated',
                message: 'New changes were published. Reload to see the latest content.'
              });
            }
          })
          .catch(function () {});
      });
    }

    return {
      fetchVersion: fetchVersion,
      performReload: performReload,
      showPrompt: showPrompt,
      notifyPublished: notifyPublished
    };
  })();
})();
