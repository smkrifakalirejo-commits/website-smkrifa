(function () {
  'use strict';

  var appState = {
    route: { page: "home", kode: "", slug: "", appUrl: window.location.origin, setupNeeded: false },
    data: { settings: {}, profil: { sambutan: {}, keunggulan: [] }, programs: [], berita: [], galeri: [], fasilitas: [], stats: {}, categories: { BERITA: [], GALERI: [], FASILITAS: [] } },
    cache: {
      beritaList: {},
      beritaDetail: {},
      galeriList: {},
      ppdbInfo: null
    },
    beritaQuery: { page: 1, limit: 9, kategori: 'Semua', search: '' },
    galeriQuery: { page: 1, limit: 12, kategori: 'Semua' },
    fasilitasFilter: 'Semua',
    lightboxItems: [],
    lightboxIndex: 0,
    ppdbStep: 1,
    ppdbReceipt: null
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function showToast(message, type) {
    var stack = byId('toast-stack');
    if (!stack) return;
    var el = document.createElement('div');
    el.className = 'toast-item ' + (type || 'success');
    var iconName = type === 'error' ? 'x-circle' : (type === 'warning' ? 'alert-circle' : 'check-circle-2');
    var iconColor = type === 'error' ? '#DC2626' : (type === 'warning' ? '#D97706' : '#087F5B');
    el.innerHTML =
      '<i data-lucide="' + iconName + '" style="width:20px;height:20px;color:' + iconColor + ';flex-shrink:0;margin-top:2px;"></i>' +
      '<div style="font-size:0.88rem;color:#202B36;flex:1;">' + esc(message) + '</div>';
    stack.appendChild(el);
    refreshIcons();
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 4500);
  }

  function parseUrlRoute() {
    var qs = new URLSearchParams(window.location.search || '');
    var path = (window.location.pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase();
    var page = (qs.get('page') || path || 'home').toLowerCase();
    if (page === 'index.html' || page === '') page = 'home';
    return {
      page: page,
      kode: qs.get('kode') || '',
      slug: qs.get('slug') || '',
      appUrl: window.location.origin,
      setupNeeded: false
    };
  }

  function callGas(methodName) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (!window.SRG_API) {
      return Promise.reject(new Error('SRG_API belum dimuat.'));
    }
    switch (methodName) {
      case 'getPublicBootstrapApi':
        return window.SRG_API.get('bootstrap');
      case 'getPublicBeritaList':
        return window.SRG_API.get('beritaList', args[0] || {});
      case 'getPublicBeritaDetail':
        return window.SRG_API.get('beritaDetail', { slug: args[0] || '' });
      case 'getPublicGaleriList':
        return window.SRG_API.get('galeriList', args[0] || {});
      case 'getPublicPpdbInfo':
        return window.SRG_API.get('ppdbInfo');
      case 'submitPpdbRegistration':
        return window.SRG_API.post('submitPpdb', args[0] || {});
      case 'downloadPpdbReceiptPdf':
        return window.SRG_API.post('downloadPpdbPdf', { nomorRegistrasi: args[0] || '', authToken: args[1] || '' });
      case 'submitContactMessage':
        return window.SRG_API.post('submitContact', args[0] || {});
      default:
        return Promise.reject(new Error('Endpoint publik tidak dikenal: ' + methodName));
    }
  }

  function formatWaUrl(rawPhone) {
    if (!rawPhone) return '';
    var digits = String(rawPhone).replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('0') === 0) digits = '62' + digits.substring(1);
    return 'https://wa.me/' + digits;
  }

  function getProgramVisualPlaceholder(kode, label) {
    var k = String(kode || '').toUpperCase();
    var icon = 'layers';
    if (k === 'FKK') icon = 'flask-conical';
    else if (k === 'DKV') icon = 'palette';
    else if (k === 'PPLG') icon = 'code-2';
    else if (k === 'DPIB') icon = 'compass';
    return '<div class="visual-placeholder">' +
      '<i data-lucide="' + icon + '" style="width:42px;height:42px;color:#087F5B;"></i>' +
      '<strong>' + esc(label || k) + '</strong>' +
      '<small>Foto program dapat diunggah melalui Dashboard Admin.</small>' +
      '</div>';
  }

  function buildReadMoreHtml(text, maxChars, isLight) {
    var raw = String(text || '').trim();
    if (!raw) return '';
    if (raw.length <= maxChars) {
      return '<div class="readmore-text">' + esc(raw) + '</div>';
    }
    var cut = raw.substring(0, maxChars);
    var lastSpace = cut.lastIndexOf(' ');
    if (lastSpace > Math.floor(maxChars * 0.6)) {
      cut = cut.substring(0, lastSpace);
    }
    var btnCls = 'btn-read-more' + (isLight ? ' light' : '');
    return '<div class="readmore-wrap">' +
      '<div class="readmore-text readmore-short">' + esc(cut) + '&hellip;</div>' +
      '<div class="readmore-text readmore-full hidden">' + esc(raw) + '</div>' +
      '<button type="button" class="' + btnCls + '" data-readmore-toggle="1" aria-expanded="false">' +
        '<span>Baca Selengkapnya</span>' +
        '<i data-lucide="chevron-down" style="width:15px;height:15px;"></i>' +
      '</button>' +
    '</div>';
  }

  /* ================= RENDER HEADER, FOOTER & BRANDING ================= */
  function renderBrandAndShell() {
    var s = appState.data.settings || {};
    var schoolName = s.namaSekolah || 'SMK Rifa Al Ghozali';
    var subtitle = s.subtitleSekolah || 'Sekolah Menengah Kejuruan';

    byId('nav-school-name').textContent = schoolName;
    byId('nav-school-sub').textContent = subtitle;
    byId('footer-school-name').textContent = schoolName;
    byId('footer-desc').textContent = s.deskripsiFooter || 'Lembaga pendidikan kejuruan di Kabupaten Lampung Tengah, Provinsi Lampung.';
    byId('footer-year').textContent = new Date().getFullYear();
    byId('footer-copyright').innerHTML = 'Copyright &copy; ' + new Date().getFullYear() + ' ' + esc(s.copyrightText || schoolName) + '. All Rights Reserved.';

    if (s.logoUrl) {
      byId('nav-logo-img').src = s.logoUrl;
      byId('nav-logo-img').classList.remove('hidden');
      byId('nav-logo-fallback').classList.add('hidden');
      byId('footer-logo-img').src = s.logoUrl;
      byId('footer-logo-img').classList.remove('hidden');
      byId('footer-logo-fallback').classList.add('hidden');
    }

    if (appState.route.setupNeeded) {
      byId('setup-alert-banner').classList.remove('hidden');
    }

    // Footer program links
    var programs = appState.data.programs || [];
    var progHtml = programs.map(function (p) {
      return '<li><a href="javascript:void(0)" data-route="program-detail" data-kode="' + esc(p.kode) + '">' + esc(p.namaProgram) + ' (' + esc(p.singkatan) + ')</a></li>';
    }).join('');
    byId('footer-program-links').innerHTML = progHtml || '<li style="opacity:0.7;">Belum ada program aktif</li>';

    // Footer contact list (hanya tampilkan data yang benar-benar diisi)
    var contactParts = [];
    var addrText = s.alamat || ((s.kabupaten || 'Kabupaten Lampung Tengah') + ', ' + (s.provinsi || 'Provinsi Lampung'));
    contactParts.push('<div style="display:flex;gap:8px;align-items:flex-start;"><i data-lucide="map-pin" style="width:16px;height:16px;color:#D5AC63;flex-shrink:0;margin-top:3px;"></i><span>' + esc(addrText) + '</span></div>');
    if (s.telepon) {
      contactParts.push('<div style="display:flex;gap:8px;align-items:center;"><i data-lucide="phone" style="width:16px;height:16px;color:#D5AC63;flex-shrink:0;"></i><span>' + esc(s.telepon) + '</span></div>');
    }
    if (s.whatsapp) {
      contactParts.push('<div style="display:flex;gap:8px;align-items:center;"><i data-lucide="message-circle" style="width:16px;height:16px;color:#D5AC63;flex-shrink:0;"></i><a href="' + esc(formatWaUrl(s.whatsapp)) + '" target="_blank" rel="noopener noreferrer">' + esc(s.whatsapp) + '</a></div>');
    }
    if (s.email) {
      contactParts.push('<div style="display:flex;gap:8px;align-items:center;"><i data-lucide="mail" style="width:16px;height:16px;color:#D5AC63;flex-shrink:0;"></i><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></div>');
    }
    if (!s.telepon && !s.whatsapp && !s.email) {
      contactParts.push('<div style="font-size:0.82rem;opacity:0.68;">Kontak resmi dapat dilengkapi melalui Dashboard Admin.</div>');
    }
    byId('footer-contact-list').innerHTML = contactParts.join('');

    // Sosial media
    var socialsHtml = buildSocialButtonsHtml(s);
    byId('footer-socials').innerHTML = socialsHtml;

    // Floating WhatsApp hanya muncul jika nomor WA telah diatur admin
    var waBtn = byId('floating-wa-btn');
    if (s.whatsapp && formatWaUrl(s.whatsapp)) {
      waBtn.href = formatWaUrl(s.whatsapp);
      waBtn.classList.remove('hidden');
    } else {
      waBtn.classList.add('hidden');
    }
  }

  function buildSocialButtonsHtml(s) {
    var list = [];
    if (s.instagramUrl) list.push({ url: s.instagramUrl, icon: 'instagram', label: 'Instagram' });
    if (s.facebookUrl) list.push({ url: s.facebookUrl, icon: 'facebook', label: 'Facebook' });
    if (s.youtubeUrl) list.push({ url: s.youtubeUrl, icon: 'youtube', label: 'YouTube' });
    if (s.tiktokUrl) list.push({ url: s.tiktokUrl, icon: 'video', label: 'TikTok' });
    return list.map(function (item) {
      return '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer" class="social-btn" aria-label="' + esc(item.label) + '" title="' + esc(item.label) + '">' +
        '<i data-lucide="' + item.icon + '" style="width:17px;height:17px;"></i></a>';
    }).join('');
  }

  /* ================= RENDER BERANDA ================= */
  function renderHome() {
    var d = appState.data || {};
    var s = d.settings || {};
    var profil = d.profil || {};
    var programs = d.programs || [];

    // Hero
    byId('hero-label').textContent = s.heroLabel || 'SELAMAT DATANG DI SMK RIFA AL GHOZALI';
    byId('hero-headline').textContent = s.heroHeadline || 'Membangun Generasi Kompeten, Kreatif, dan Siap Menghadapi Masa Depan.';
    var heroDescText = s.heroDeskripsi || 'SMK Rifa Al Ghozali merupakan lembaga pendidikan kejuruan yang berkomitmen mempersiapkan generasi muda melalui pendidikan berkualitas, pengembangan keterampilan, kreativitas, dan kompetensi sesuai kebutuhan dunia kerja.';
    byId('hero-desc').innerHTML = buildReadMoreHtml(heroDescText, 260, true);
    byId('hero-region-label').textContent = (s.kabupaten || 'Kabupaten Lampung Tengah') + ', ' + (s.provinsi || 'Provinsi Lampung');

    if (s.heroImageUrl) {
      var bgImg = byId('hero-bg-img');
      bgImg.src = s.heroImageUrl;
      bgImg.classList.remove('hidden');
      byId('hero-visual-frame').innerHTML = '<img src="' + esc(s.heroImageUrl) + '" alt="Foto Sekolah SMK Rifa Al Ghozali" loading="eager">';
    }

    // Statistik (tidak ada angka fiktif!)
    var stats = d.stats || {};
    var statItems = [
      { icon: 'layers', label: 'Program Keahlian', val: String(programs.length || 4), empty: false },
      { icon: 'users', label: 'Jumlah Siswa', val: stats.statSiswa || 'Dalam Pembaruan', empty: !stats.statSiswa },
      { icon: 'graduation-cap', label: 'Guru & Tendik', val: stats.statGuru || 'Dalam Pembaruan', empty: !stats.statGuru },
      { icon: 'award', label: 'Alumni', val: stats.statAlumni || 'Dalam Pembaruan', empty: !stats.statAlumni }
    ];
    byId('home-stats-grid').innerHTML = statItems.map(function (st) {
      return '<div class="stat-card">' +
        '<div class="stat-icon"><i data-lucide="' + st.icon + '" style="width:22px;height:22px;"></i></div>' +
        '<div>' +
          '<div class="stat-value' + (st.empty ? ' is-empty' : '') + '">' + esc(st.val) + '</div>' +
          '<div class="stat-label">' + esc(st.label) + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    // Sambutan Kepala Sekolah
    var sam = profil.sambutan || {};
    byId('home-sambutan-title').textContent = sam.title || 'Sambutan Kepala Sekolah';
    if (sam.imageUrl) {
      byId('home-kepsek-photo').innerHTML = '<img src="' + esc(sam.imageUrl) + '" alt="' + esc(sam.namaKepalaSekolah || 'Kepala Sekolah') + '" loading="lazy">';
    }
    if (sam.isiSambutan) {
      byId('home-sambutan-body').innerHTML = buildReadMoreHtml(sam.isiSambutan, 380, false);
    } else {
      byId('home-sambutan-body').innerHTML =
        '<div class="empty-state" style="text-align:left;padding:20px;">' +
        '<strong>Sambutan Kepala Sekolah Sedang Disiapkan</strong>' +
        '<p style="margin:6px 0 0;font-size:0.9rem;">Konten sambutan resmi akan ditampilkan di sini setelah diperbarui oleh Administrator sekolah.</p>' +
        '</div>';
    }
    byId('home-kepsek-name').textContent = sam.namaKepalaSekolah || 'Belum Ditetapkan';
    byId('home-kepsek-jabatan').textContent = sam.jabatan || 'Kepala SMK Rifa Al Ghozali';

    // Program Keahlian (4 kartu besar)
    byId('home-programs-grid').innerHTML = buildProgramCardsHtml(programs);

    // Keunggulan (6 kartu)
    var keunggulan = Array.isArray(profil.keunggulan) ? profil.keunggulan : [];
    byId('home-keunggulan-grid').innerHTML = keunggulan.map(function (item) {
      return '<div class="keunggulan-card">' +
        '<div class="keunggulan-icon"><i data-lucide="' + esc(item.icon || 'award') + '" style="width:22px;height:22px;"></i></div>' +
        '<h3 style="font-size:1.05rem;margin-bottom:8px;">' + esc(item.judul) + '</h3>' +
        '<p style="font-size:0.9rem;color:var(--text-secondary);margin:0;">' + esc(item.deskripsi) + '</p>' +
      '</div>';
    }).join('');

    // Fasilitas highlight (maks 6)
    var fas = (d.fasilitas || []).slice(0, 6);
    byId('home-fasilitas-grid').innerHTML = fas.length > 0
      ? buildFasilitasCardsHtml(fas)
      : '<div class="empty-state" style="grid-column:1/-1;">' +
          '<i data-lucide="building-2" style="width:36px;height:36px;color:#087F5B;"></i>' +
          '<h4>Data Fasilitas Segera Hadir</h4>' +
          '<p style="margin:0;font-size:0.9rem;">Daftar dan foto fasilitas sekolah akan ditampilkan setelah diunggah melalui Dashboard Admin.</p>' +
        '</div>';

    // Berita highlight (maks 3)
    var news = (d.berita || []).slice(0, 3);
    byId('home-berita-grid').innerHTML = news.length > 0
      ? buildBeritaCardsHtml(news)
      : '<div class="empty-state" style="grid-column:1/-1;">' +
          '<i data-lucide="newspaper" style="width:36px;height:36px;color:#087F5B;"></i>' +
          '<h4>Belum Ada Berita Dipublikasikan</h4>' +
          '<p style="margin:0;font-size:0.9rem;">Berita, prestasi, dan pengumuman resmi sekolah akan muncul di sini.</p>' +
        '</div>';

    // Galeri highlight (maks 4)
    var gal = (d.galeri || []).slice(0, 4);
    appState.lightboxItems = d.galeri || [];
    byId('home-galeri-grid').innerHTML = gal.length > 0
      ? buildGalleryCardsHtml(gal)
      : '<div class="empty-state" style="grid-column:1/-1;">' +
          '<i data-lucide="images" style="width:36px;height:36px;color:#087F5B;"></i>' +
          '<h4>Galeri Kegiatan Segera Hadir</h4>' +
          '<p style="margin:0;font-size:0.9rem;">Foto kegiatan sekolah dapat diunggah oleh Administrator sekolah.</p>' +
        '</div>';

    // PPDB Promo Banner
    var isOpen = String(s.ppdbStatus || 'TUTUP').toUpperCase() === 'BUKA';
    byId('home-ppdb-status-badge').textContent = isOpen
      ? ('PPDB DIBUKA' + (s.ppdbTahunAjaran ? ' • ' + s.ppdbTahunAjaran : ''))
      : 'INFORMASI PPDB';
    byId('home-ppdb-programs-pills').innerHTML = programs.map(function (p) {
      return '<span style="padding:6px 12px;border-radius:999px;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.22);font-size:0.8rem;font-weight:600;color:#FFF;">' +
        esc(p.singkatan) + ' — ' + esc(p.namaProgram) + '</span>';
    }).join('');

    var ppdbLines = [];
    ppdbLines.push('<div><strong>Status:</strong> ' + (isOpen ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup / Menunggu Jadwal') + '</div>');
    if (s.ppdbTahunAjaran) ppdbLines.push('<div><strong>Tahun Ajaran:</strong> ' + esc(s.ppdbTahunAjaran) + '</div>');
    if (s.ppdbJadwal) ppdbLines.push('<div><strong>Jadwal:</strong> ' + esc(s.ppdbJadwal) + '</div>');
    if (s.ppdbKontakPanitia) ppdbLines.push('<div><strong>Kontak Panitia:</strong> ' + esc(s.ppdbKontakPanitia) + '</div>');
    if (!s.ppdbTahunAjaran && !s.ppdbJadwal) {
      ppdbLines.push('<div style="opacity:0.8;">Jadwal dan persyaratan resmi akan diperbarui oleh panitia PPDB sekolah.</div>');
    }
    byId('home-ppdb-summary-info').innerHTML = ppdbLines.join('');
  }

  function buildProgramCardsHtml(programs) {
    if (!programs || programs.length === 0) {
      return '<div class="empty-state" style="grid-column:1/-1;"><h4>Program Keahlian Belum Tersedia</h4></div>';
    }
    return programs.map(function (p) {
      var media = p.imageUrl
        ? '<img src="' + esc(p.imageUrl) + '" alt="' + esc(p.namaProgram) + '" loading="lazy">'
        : getProgramVisualPlaceholder(p.kode, p.singkatan);
      var komps = (p.kompetensi || []).slice(0, 4).map(function (k) {
        return '<li><i data-lucide="check-circle-2" style="width:15px;height:15px;"></i><span>' + esc(k) + '</span></li>';
      }).join('');
      var prospekText = (p.prospekKerja || []).slice(0, 3).join(', ');

      return '<article class="card card-hover">' +
        '<div class="card-media">' + media + '</div>' +
        '<div class="card-body">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
            '<span class="badge badge-emerald">' + esc(p.singkatan) + '</span>' +
          '</div>' +
          '<h3 style="font-size:1.22rem;margin-bottom:8px;">' + esc(p.namaProgram) + '</h3>' +
          '<div style="font-size:0.92rem;color:var(--text-secondary);">' + buildReadMoreHtml(p.deskripsi, 140, false) + '</div>' +
          '<div style="margin-top:14px;font-size:0.82rem;font-weight:700;color:var(--navy);">Kompetensi Utama:</div>' +
          '<ul class="program-list-mini">' + komps + '</ul>' +
          (prospekText ? '<div style="margin-top:12px;font-size:0.82rem;color:var(--text-secondary);"><strong>Prospek:</strong> ' + esc(prospekText) + '</div>' : '') +
          '<div class="card-footer-link">' +
            '<button type="button" class="btn btn-outline btn-sm" data-route="program-detail" data-kode="' + esc(p.kode) + '">' +
              '<span>Pelajari Selengkapnya</span>' +
              '<i data-lucide="arrow-right" style="width:15px;height:15px;"></i>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function buildFasilitasCardsHtml(list) {
    return list.map(function (f) {
      var media = f.imageUrl
        ? '<img src="' + esc(f.imageUrl) + '" alt="' + esc(f.nama) + '" loading="lazy">'
        : '<div class="visual-placeholder"><i data-lucide="building-2" style="width:36px;height:36px;color:#087F5B;"></i><strong>' + esc(f.nama) + '</strong></div>';
      return '<article class="card card-hover">' +
        '<div class="card-media">' + media + '</div>' +
        '<div class="card-body">' +
          '<span class="badge badge-navy" style="align-self:flex-start;margin-bottom:8px;">' + esc(f.kategori) + '</span>' +
          '<h3 style="font-size:1.08rem;margin-bottom:6px;">' + esc(f.nama) + '</h3>' +
          '<div style="font-size:0.9rem;color:var(--text-secondary);">' + buildReadMoreHtml(f.deskripsi || 'Fasilitas pendukung pembelajaran di SMK Rifa Al Ghozali.', 130, false) + '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function buildBeritaCardsHtml(list) {
    return list.map(function (b) {
      var media = b.imageUrl
        ? '<img src="' + esc(b.imageUrl) + '" alt="' + esc(b.judul) + '" loading="lazy">'
        : '<div class="visual-placeholder"><i data-lucide="newspaper" style="width:36px;height:36px;color:#087F5B;"></i><small>' + esc(b.kategori) + '</small></div>';
      return '<article class="card card-hover">' +
        '<div class="card-media">' + media + '</div>' +
        '<div class="card-body">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
            '<span class="badge badge-emerald">' + esc(b.kategori) + '</span>' +
            '<span style="font-size:0.78rem;color:var(--text-secondary);">' + esc(b.tanggalFormatted || b.tanggal) + '</span>' +
          '</div>' +
          '<h3 style="font-size:1.08rem;margin-bottom:8px;">' + esc(b.judul) + '</h3>' +
          '<p style="font-size:0.9rem;color:var(--text-secondary);margin:0;">' + esc(b.ringkasan) + '</p>' +
          '<div class="card-footer-link">' +
            '<button type="button" class="btn btn-outline btn-sm" data-route="berita-detail" data-slug="' + esc(b.slug) + '">' +
              '<span>Baca Selengkapnya</span>' +
              '<i data-lucide="arrow-right" style="width:15px;height:15px;"></i>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function buildGalleryCardsHtml(list) {
    return list.map(function (g, idx) {
      return '<div class="gallery-item" data-gallery-idx="' + idx + '" role="button" tabindex="0">' +
        '<img src="' + esc(g.imageUrl) + '" alt="' + esc(g.judul) + '" loading="lazy">' +
        '<div class="gallery-caption">' +
          '<div class="gallery-caption-cat">' + esc(g.kategori) + '</div>' +
          '<div class="gallery-caption-title">' + esc(g.judul) + '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ================= HALAMAN PROFIL ================= */
  function renderProfilPage() {
    var s = appState.data.settings || {};
    var profil = appState.data.profil || {};

    var idFields = [
      { label: 'Nama Sekolah', val: s.namaSekolah || 'SMK Rifa Al Ghozali' },
      { label: 'NPSN', val: s.npsn || 'Belum diisi admin' },
      { label: 'Status Akreditasi', val: s.akreditasi || 'Belum diisi admin' },
      { label: 'Status Sekolah', val: s.statusSekolah || 'Belum diisi admin' },
      { label: 'Wilayah', val: (s.kabupaten || 'Kabupaten Lampung Tengah') + ', ' + (s.provinsi || 'Provinsi Lampung') },
      { label: 'Alamat Lengkap', val: s.alamat || 'Belum diisi admin' }
    ];

    byId('profil-identitas-grid').innerHTML = idFields.map(function (f) {
      return '<div style="padding:12px 14px;border-radius:10px;background:var(--soft-bg);border:1px solid var(--border-light);">' +
        '<div style="font-size:0.78rem;color:var(--text-secondary);font-weight:600;">' + esc(f.label) + '</div>' +
        '<div style="font-size:0.95rem;color:var(--navy);font-weight:600;margin-top:2px;">' + esc(f.val) + '</div>' +
      '</div>';
    }).join('');

    function fillSec(secKey, titleId, contentId) {
      var obj = profil[secKey] || {};
      if (titleId && obj.title) byId(titleId).textContent = obj.title;
      var target = byId(contentId);
      if (obj.content) {
        target.innerHTML = buildReadMoreHtml(obj.content, 320, false);
      } else {
        target.innerHTML = '<span style="color:var(--text-secondary);font-style:italic;">Konten belum diisi. Dapat diperbarui oleh Administrator sekolah melalui Dashboard Admin.</span>';
      }
    }

    fillSec('sejarah', 'profil-sejarah-title', 'profil-sejarah-content');
    fillSec('visi', 'profil-visi-title', 'profil-visi-content');
    fillSec('misi', 'profil-misi-title', 'profil-misi-content');
    fillSec('tujuan', 'profil-tujuan-title', 'profil-tujuan-content');
    fillSec('nilai', 'profil-nilai-title', 'profil-nilai-content');
    fillSec('struktur', 'profil-struktur-title', 'profil-struktur-content');

    var strukturObj = profil.struktur || {};
    var strImgWrap = byId('profil-struktur-image-wrap');
    if (strukturObj.imageUrl) {
      byId('profil-struktur-img').src = strukturObj.imageUrl;
      strImgWrap.classList.remove('hidden');
    } else {
      strImgWrap.classList.add('hidden');
    }
  }

  /* ================= HALAMAN PROGRAM & DETAIL ================= */
  function renderProgramPage() {
    byId('program-list-grid').innerHTML = buildProgramCardsHtml(appState.data.programs || []);
  }

  function renderProgramDetail(kode) {
    var programs = appState.data.programs || [];
    var target = null;
    for (var i = 0; i < programs.length; i++) {
      if (String(programs[i].kode).toUpperCase() === String(kode || '').toUpperCase()) {
        target = programs[i];
        break;
      }
    }

    if (!target) {
      if (programs.length > 0) target = programs[0];
      else return;
    }

    byId('prog-detail-crumb').textContent = target.singkatan;
    byId('prog-detail-badge').textContent = target.singkatan;
    byId('prog-detail-title').textContent = target.namaProgram;
    byId('prog-detail-subtitle').textContent = 'Program Keahlian ' + (appState.data.settings.namaSekolah || 'SMK Rifa Al Ghozali');
    byId('prog-detail-desc').innerHTML = buildReadMoreHtml(target.deskripsi || '', 450, false);

    byId('prog-detail-media').innerHTML = target.imageUrl
      ? '<img src="' + esc(target.imageUrl) + '" alt="' + esc(target.namaProgram) + '" style="width:100%;max-height:380px;object-fit:cover;">'
      : getProgramVisualPlaceholder(target.kode, target.namaProgram);

    byId('prog-detail-kompetensi').innerHTML = (target.kompetensi || []).map(function (k) {
      return '<li><i data-lucide="check-circle-2" style="width:17px;height:17px;"></i><span>' + esc(k) + '</span></li>';
    }).join('');

    byId('prog-detail-prospek').innerHTML = (target.prospekKerja || []).map(function (pk) {
      return '<li><i data-lucide="briefcase" style="width:17px;height:17px;color:#D5AC63;"></i><span>' + esc(pk) + '</span></li>';
    }).join('');
  }

  /* ================= HALAMAN FASILITAS ================= */
  function renderFasilitasPage() {
    var cats = ['Semua'].concat((appState.data.categories && appState.data.categories.FASILITAS) || []);
    byId('fasilitas-filter-bar').innerHTML = cats.map(function (c) {
      var active = appState.fasilitasFilter === c ? ' active' : '';
      return '<button type="button" class="chip-btn' + active + '" data-fasilitas-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');

    var all = appState.data.fasilitas || [];
    var filtered = appState.fasilitasFilter === 'Semua'
      ? all
      : all.filter(function (f) { return f.kategori === appState.fasilitasFilter; });

    byId('fasilitas-full-grid').innerHTML = filtered.length > 0
      ? buildFasilitasCardsHtml(filtered)
      : '<div class="empty-state" style="grid-column:1/-1;"><i data-lucide="building-2" style="width:36px;height:36px;color:#087F5B;"></i><h4>Belum Ada Data Fasilitas pada Kategori Ini</h4><p style="margin:0;font-size:0.9rem;">Hanya fasilitas yang dimiliki sekolah yang ditampilkan setelah ditambahkan melalui Dashboard Admin.</p></div>';
  }

  /* ================= HALAMAN BERITA & DETAIL ================= */
  function renderBeritaFilterBar() {
    var cats = ['Semua'].concat((appState.data.categories && appState.data.categories.BERITA) || []);
    byId('berita-filter-bar').innerHTML = cats.map(function (c) {
      var active = appState.beritaQuery.kategori === c ? ' active' : '';
      return '<button type="button" class="chip-btn' + active + '" data-berita-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  function loadBeritaPage() {
    renderBeritaFilterBar();
    var q = appState.beritaQuery;
    var cacheKey = q.page + '|' + q.kategori + '|' + q.search;

    if (appState.cache.beritaList[cacheKey]) {
      renderBeritaResults(appState.cache.beritaList[cacheKey]);
      return;
    }

    byId('berita-list-grid').innerHTML =
      '<div class="skeleton" style="height:280px;"></div>' +
      '<div class="skeleton" style="height:280px;"></div>' +
      '<div class="skeleton" style="height:280px;"></div>';

    callGas('getPublicBeritaList', {
      page: q.page,
      limit: q.limit,
      kategori: q.kategori === 'Semua' ? '' : q.kategori,
      search: q.search
    }).then(function (res) {
      if (res && res.success) {
        appState.cache.beritaList[cacheKey] = res.data;
        renderBeritaResults(res.data);
      } else {
        byId('berita-list-grid').innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><h4>Gagal Memuat Berita</h4></div>';
      }
    }).catch(function () {
      renderBeritaResults({ items: appState.data.berita || [], page: 1, totalPages: 1 });
    });
  }

  function renderBeritaResults(data) {
    var items = data.items || [];
    byId('berita-list-grid').innerHTML = items.length > 0
      ? buildBeritaCardsHtml(items)
      : '<div class="empty-state" style="grid-column:1/-1;"><i data-lucide="newspaper" style="width:36px;height:36px;color:#087F5B;"></i><h4>Belum Ada Berita Ditemukan</h4><p style="margin:0;font-size:0.9rem;">Coba ubah kata kunci pencarian atau pilih kategori lain.</p></div>';

    renderPagination('berita-pagination', data.page || 1, data.totalPages || 1, 'data-berita-page');
    refreshIcons();
  }

  function loadBeritaDetail(slug) {
    if (!slug) {
      navigateTo('berita');
      return;
    }
    if (appState.cache.beritaDetail[slug]) {
      renderBeritaDetailData(appState.cache.beritaDetail[slug]);
      return;
    }

    byId('berita-detail-title').textContent = 'Memuat berita...';
    byId('berita-detail-body').innerHTML = '<div class="skeleton" style="height:220px;"></div>';

    callGas('getPublicBeritaDetail', slug).then(function (res) {
      if (res && res.success && res.data) {
        appState.cache.beritaDetail[slug] = res.data;
        renderBeritaDetailData(res.data);
      } else {
        showToast((res && res.message) || 'Berita tidak ditemukan.', 'error');
        navigateTo('berita');
      }
    }).catch(function (err) {
      showToast(err.message || 'Gagal memuat detail berita.', 'error');
    });
  }

  function renderBeritaDetailData(data) {
    var b = data.berita;
    var related = data.related || [];
    byId('berita-detail-crumb').textContent = b.judul;
    byId('berita-detail-cat').textContent = b.kategori;
    byId('berita-detail-title').textContent = b.judul;
    byId('berita-detail-date').textContent = 'Dipublikasikan pada ' + (b.tanggalFormatted || b.tanggal);

    var imgWrap = byId('berita-detail-img-wrap');
    if (b.imageUrl) {
      byId('berita-detail-img').src = b.imageUrl;
      byId('berita-detail-img').alt = b.judul;
      imgWrap.classList.remove('hidden');
    } else {
      imgWrap.classList.add('hidden');
    }

    // Konten sudah disanitasi di backend oleh sanitizeRichHtml()
    byId('berita-detail-body').innerHTML = b.konten || '';

    var shareUrl = (appState.route.appUrl || window.location.href.split('?')[0]) + '?page=berita&slug=' + encodeURIComponent(b.slug);
    byId('berita-share-copy').setAttribute('data-copy-url', shareUrl);
    byId('berita-share-wa').href = 'https://wa.me/?text=' + encodeURIComponent(b.judul + ' - ' + shareUrl);

    var relWrap = byId('berita-related-wrap');
    if (related.length > 0) {
      relWrap.classList.remove('hidden');
      byId('berita-related-grid').innerHTML = buildBeritaCardsHtml(related);
    } else {
      relWrap.classList.add('hidden');
    }
    refreshIcons();
  }

  /* ================= HALAMAN GALERI & LIGHTBOX ================= */
  function renderGaleriFilterBar() {
    var cats = ['Semua'].concat((appState.data.categories && appState.data.categories.GALERI) || []);
    byId('galeri-filter-bar').innerHTML = cats.map(function (c) {
      var active = appState.galeriQuery.kategori === c ? ' active' : '';
      return '<button type="button" class="chip-btn' + active + '" data-galeri-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  function loadGaleriPage() {
    renderGaleriFilterBar();
    var q = appState.galeriQuery;
    var cacheKey = q.page + '|' + q.kategori;

    if (appState.cache.galeriList[cacheKey]) {
      renderGaleriResults(appState.cache.galeriList[cacheKey]);
      return;
    }

    byId('galeri-full-grid').innerHTML =
      '<div class="skeleton" style="height:180px;"></div>' +
      '<div class="skeleton" style="height:180px;"></div>' +
      '<div class="skeleton" style="height:180px;"></div>' +
      '<div class="skeleton" style="height:180px;"></div>';

    callGas('getPublicGaleriList', {
      page: q.page,
      limit: q.limit,
      kategori: q.kategori === 'Semua' ? '' : q.kategori
    }).then(function (res) {
      if (res && res.success) {
        appState.cache.galeriList[cacheKey] = res.data;
        renderGaleriResults(res.data);
      }
    }).catch(function () {
      renderGaleriResults({ items: appState.data.galeri || [], page: 1, totalPages: 1 });
    });
  }

  function renderGaleriResults(data) {
    var items = data.items || [];
    appState.lightboxItems = items;
    byId('galeri-full-grid').innerHTML = items.length > 0
      ? buildGalleryCardsHtml(items)
      : '<div class="empty-state" style="grid-column:1/-1;"><i data-lucide="images" style="width:36px;height:36px;color:#087F5B;"></i><h4>Belum Ada Foto di Kategori Ini</h4><p style="margin:0;font-size:0.9rem;">Foto kegiatan sekolah dapat ditambahkan oleh Administrator.</p></div>';

    renderPagination('galeri-pagination', data.page || 1, data.totalPages || 1, 'data-galeri-page');
    refreshIcons();
  }

  function openLightbox(idx) {
    var list = appState.lightboxItems || [];
    if (!list.length || idx < 0 || idx >= list.length) return;
    appState.lightboxIndex = idx;
    var item = list[idx];
    byId('lightbox-img').src = item.imageUrl;
    byId('lightbox-img').alt = item.judul;
    byId('lightbox-cat').textContent = item.kategori || '';
    byId('lightbox-title').textContent = item.judul || '';
    byId('lightbox-date').textContent = item.tanggalFormatted || item.tanggal || '';
    byId('lightbox-modal').classList.remove('hidden');
  }

  function closeLightbox() {
    byId('lightbox-modal').classList.add('hidden');
  }

  function renderPagination(containerId, current, totalPages, attrName) {
    var el = byId(containerId);
    if (!el) return;
    if (totalPages <= 1) {
      el.innerHTML = '';
      return;
    }
    var btns = [];
    for (var p = 1; p <= totalPages; p++) {
      var cls = p === current ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      btns.push('<button type="button" class="' + cls + '" ' + attrName + '="' + p + '">' + p + '</button>');
    }
    el.innerHTML = btns.join('');
  }

  /* ================= HALAMAN PPDB ONLINE ================= */
  function loadPpdbPage() {
    if (appState.cache.ppdbInfo) {
      renderPpdbPage(appState.cache.ppdbInfo);
      return;
    }
    var s = appState.data.settings || {};
    renderPpdbPage({
      status: String(s.ppdbStatus || 'TUTUP').toUpperCase() === 'BUKA' ? 'BUKA' : 'TUTUP',
      tahunAjaran: s.ppdbTahunAjaran || '',
      tanggalMulai: s.ppdbTanggalMulai || '',
      tanggalSelesai: s.ppdbTanggalSelesai || '',
      jadwal: s.ppdbJadwal || '',
      persyaratan: s.ppdbPersyaratan || '',
      alur: s.ppdbAlur || '',
      infoTambahan: s.ppdbInfoTambahan || '',
      kuota: s.ppdbKuota || '',
      kontakPanitia: s.ppdbKontakPanitia || '',
      programs: appState.data.programs || []
    });

    callGas('getPublicPpdbInfo').then(function (res) {
      if (res && res.success && res.data) {
        appState.cache.ppdbInfo = res.data;
        renderPpdbPage(res.data);
      }
    }).catch(function () {});
  }

  function renderPpdbPage(info) {
    var isOpen = info.status === 'BUKA';
    byId('ppdb-page-status-badge').textContent = isOpen ? 'PENDAFTARAN DIBUKA' : 'PENDAFTARAN DITUTUP';
    byId('ppdb-page-status-badge').className = isOpen ? 'badge badge-emerald' : 'badge badge-danger';
    byId('ppdb-page-tahun-badge').textContent = info.tahunAjaran ? ('Tahun Ajaran ' + info.tahunAjaran) : 'Tahun Ajaran Belum Ditetapkan';

    var detailItems = [];
    if (info.jadwal || info.tanggalMulai || info.tanggalSelesai) {
      var jadwalStr = info.jadwal || ((info.tanggalMulai || '-') + ' s.d. ' + (info.tanggalSelesai || '-'));
      detailItems.push('<div><strong>Jadwal Pendaftaran:</strong><div style="color:var(--text-secondary);">' + buildReadMoreHtml(jadwalStr, 240, false) + '</div></div>');
    }
    if (info.persyaratan) {
      detailItems.push('<div><strong>Persyaratan Pendaftaran:</strong><div style="color:var(--text-secondary);">' + buildReadMoreHtml(info.persyaratan, 240, false) + '</div></div>');
    }
    if (info.alur) {
      detailItems.push('<div><strong>Alur Pendaftaran:</strong><div style="color:var(--text-secondary);">' + buildReadMoreHtml(info.alur, 240, false) + '</div></div>');
    }
    if (info.kuota) {
      detailItems.push('<div><strong>Kuota:</strong> <span style="color:var(--text-secondary);">' + esc(info.kuota) + '</span></div>');
    }
    if (info.kontakPanitia) {
      detailItems.push('<div><strong>Kontak Panitia PPDB:</strong> <span style="color:var(--emerald);font-weight:600;">' + esc(info.kontakPanitia) + '</span></div>');
    }
    if (info.infoTambahan) {
      detailItems.push('<div><strong>Informasi Tambahan:</strong><div style="color:var(--text-secondary);">' + buildReadMoreHtml(info.infoTambahan, 240, false) + '</div></div>');
    }
    if (detailItems.length === 0) {
      detailItems.push('<div style="color:var(--text-secondary);">Jadwal, persyaratan, dan informasi lengkap PPDB belum ditetapkan oleh Administrator sekolah.</div>');
    }
    byId('ppdb-info-details').innerHTML = detailItems.join('');

    var progs = info.programs || appState.data.programs || [];
    byId('ppdb-info-programs').innerHTML = progs.map(function (p) {
      return '<div style="padding:10px 14px;border-radius:10px;background:var(--soft-bg);border:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
        '<div><strong style="color:var(--navy);">' + esc(p.namaProgram) + '</strong></div>' +
        '<span class="badge badge-emerald">' + esc(p.singkatan) + '</span>' +
      '</div>';
    }).join('');

    // Isi pilihan program pada form
    var opt1 = ['<option value="">-- Pilih Program Keahlian Utama --</option>'];
    var opt2 = ['<option value="">-- Opsional / Tidak Memilih --</option>'];
    progs.forEach(function (p) {
      var label = esc(p.namaProgram) + ' (' + esc(p.singkatan) + ')';
      opt1.push('<option value="' + esc(p.kode) + '">' + label + '</option>');
      opt2.push('<option value="' + esc(p.kode) + '">' + label + '</option>');
    });
    if (!byId('ppdb-pilihan1').value) byId('ppdb-pilihan1').innerHTML = opt1.join('');
    if (!byId('ppdb-pilihan2').value) byId('ppdb-pilihan2').innerHTML = opt2.join('');

    if (appState.ppdbReceipt) {
      byId('ppdb-closed-notice').classList.add('hidden');
      byId('ppdb-form-wrapper').classList.add('hidden');
      byId('ppdb-success-card').classList.remove('hidden');
    } else if (isOpen) {
      byId('ppdb-closed-notice').classList.add('hidden');
      byId('ppdb-form-wrapper').classList.remove('hidden');
      byId('ppdb-success-card').classList.add('hidden');
      setPpdbStep(appState.ppdbStep);
    } else {
      byId('ppdb-closed-notice').classList.remove('hidden');
      byId('ppdb-form-wrapper').classList.add('hidden');
      byId('ppdb-success-card').classList.add('hidden');
    }
  }

  function setPpdbStep(step) {
    appState.ppdbStep = step;
    var panes = document.querySelectorAll('.ppdb-step-pane');
    panes.forEach(function (pane) {
      var num = parseInt(pane.getAttribute('data-step'), 10);
      pane.classList.toggle('hidden', num !== step);
    });
    var pills = document.querySelectorAll('.step-pill');
    pills.forEach(function (pill) {
      var num = parseInt(pill.getAttribute('data-step-ind'), 10);
      pill.classList.toggle('active', num === step);
      pill.classList.toggle('done', num < step);
    });
    if (step === 4) {
      renderPpdbReview();
    }
  }

  function validatePpdbStep(step) {
    if (step === 1) {
      var nama = byId('ppdb-nama').value.trim();
      var nisn = byId('ppdb-nisn').value.trim();
      var jk = byId('ppdb-jk').value;
      var tmp = byId('ppdb-tempat-lahir').value.trim();
      var tgl = byId('ppdb-tgl-lahir').value;
      var asal = byId('ppdb-asal-sekolah').value.trim();
      var alm = byId('ppdb-alamat').value.trim();
      var wa = byId('ppdb-wa').value.trim();
      var email = byId('ppdb-email').value.trim();

      if (nama.length < 3) return 'Nama lengkap wajib diisi (minimal 3 karakter).';
      if (!/^\d{10}$/.test(nisn)) return 'NISN wajib terdiri dari 10 digit angka.';
      if (!jk) return 'Jenis kelamin wajib dipilih.';
      if (!tmp || !tgl) return 'Tempat dan tanggal lahir wajib diisi.';
      if (!asal) return 'Asal sekolah wajib diisi.';
      if (alm.length < 5) return 'Alamat lengkap wajib diisi.';
      if (wa.replace(/\D/g, '').length < 9) return 'Nomor WhatsApp calon siswa tidak valid.';
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Format alamat email tidak valid.';
    } else if (step === 2) {
      var ayah = byId('ppdb-ayah').value.trim();
      var ibu = byId('ppdb-ibu').value.trim();
      var waOrtu = byId('ppdb-wa-ortu').value.trim();
      if (!ayah) return 'Nama ayah wajib diisi.';
      if (!ibu) return 'Nama ibu atau wali wajib diisi.';
      if (waOrtu.replace(/\D/g, '').length < 9) return 'Nomor WhatsApp orang tua/wali tidak valid.';
    } else if (step === 3) {
      var p1 = byId('ppdb-pilihan1').value;
      var p2 = byId('ppdb-pilihan2').value;
      if (!p1) return 'Pilihan pertama program keahlian wajib dipilih.';
      if (p2 && p2 === p1) return 'Pilihan kedua tidak boleh sama dengan pilihan pertama.';
    }
    return '';
  }

  function renderPpdbReview() {
    var rows = [
      ['Nama Lengkap', byId('ppdb-nama').value],
      ['NISN', byId('ppdb-nisn').value],
      ['Jenis Kelamin', byId('ppdb-jk').value],
      ['Tempat, Tanggal Lahir', byId('ppdb-tempat-lahir').value + ', ' + byId('ppdb-tgl-lahir').value],
      ['Asal Sekolah', byId('ppdb-asal-sekolah').value],
      ['Alamat Siswa', byId('ppdb-alamat').value],
      ['WhatsApp Siswa', byId('ppdb-wa').value],
      ['Email', byId('ppdb-email').value || '-'],
      ['Nama Ayah', byId('ppdb-ayah').value],
      ['Nama Ibu / Wali', byId('ppdb-ibu').value],
      ['WhatsApp Orang Tua', byId('ppdb-wa-ortu').value],
      ['Pilihan Pertama', byId('ppdb-pilihan1').options[byId('ppdb-pilihan1').selectedIndex].text],
      ['Pilihan Kedua', byId('ppdb-pilihan2').value ? byId('ppdb-pilihan2').options[byId('ppdb-pilihan2').selectedIndex].text : '-']
    ];
    byId('ppdb-review-box').innerHTML = '<div class="table-wrap"><table class="data-table"><tbody>' +
      rows.map(function (r) {
        return '<tr><td style="width:38%;font-weight:600;color:var(--navy);">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  function handlePpdbSubmit(e) {
    e.preventDefault();
    if (!byId('ppdb-persetujuan').checked) {
      showToast('Centang kotak persetujuan terlebih dahulu.', 'warning');
      return;
    }

    var btn = byId('ppdb-submit-btn');
    var originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span>Mengirim Pendaftaran...</span>';

    var payload = {
      websiteHp: byId('ppdb-hp-trap').value,
      namaLengkap: byId('ppdb-nama').value.trim(),
      nisn: byId('ppdb-nisn').value.trim(),
      jenisKelamin: byId('ppdb-jk').value,
      tempatLahir: byId('ppdb-tempat-lahir').value.trim(),
      tanggalLahir: byId('ppdb-tgl-lahir').value,
      asalSekolah: byId('ppdb-asal-sekolah').value.trim(),
      alamat: byId('ppdb-alamat').value.trim(),
      whatsapp: byId('ppdb-wa').value.trim(),
      email: byId('ppdb-email').value.trim(),
      namaAyah: byId('ppdb-ayah').value.trim(),
      namaIbuWali: byId('ppdb-ibu').value.trim(),
      whatsappOrangTua: byId('ppdb-wa-ortu').value.trim(),
      alamatOrangTua: byId('ppdb-alamat-ortu').value.trim(),
      pilihanPertama: byId('ppdb-pilihan1').value,
      pilihanKedua: byId('ppdb-pilihan2').value,
      persetujuan: true
    };

    callGas('submitPpdbRegistration', payload).then(function (res) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      refreshIcons();

      if (res && res.success && res.data) {
        appState.ppdbReceipt = res.data;
        renderPpdbSuccess(res.data);
        showToast('Pendaftaran berhasil! Nomor registrasi Anda telah dibuat.');
      } else {
        showToast((res && res.message) || 'Pendaftaran gagal dikirim.', 'error');
      }
    }).catch(function (err) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      refreshIcons();
      showToast(err.message || 'Gagal menghubungi server.', 'error');
    });
  }

  function renderPpdbSuccess(rec) {
    byId('ppdb-form-wrapper').classList.add('hidden');
    byId('ppdb-success-card').classList.remove('hidden');
    byId('ppdb-result-regno').textContent = rec.nomorRegistrasi;
    byId('ppdb-result-date').textContent = 'Tanggal Daftar: ' + rec.tanggalDaftar + ' WIB';

    var summaryRows = [
      ['Nama Lengkap', rec.namaLengkap],
      ['NISN', rec.nisn],
      ['Asal Sekolah', rec.asalSekolah],
      ['Pilihan Pertama', rec.pilihanPertama],
      ['Pilihan Kedua', rec.pilihanKedua || '-'],
      ['Status', rec.status]
    ];
    byId('ppdb-result-summary').innerHTML = '<div class="table-wrap"><table class="data-table"><tbody>' +
      summaryRows.map(function (r) {
        return '<tr><td style="width:40%;font-weight:600;color:var(--navy);">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDownloadReceiptPdf() {
    var rec = appState.ppdbReceipt;
    if (!rec) return;
    var btn = byId('ppdb-download-pdf-btn');
    var orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span>Menyiapkan PDF...</span>';

    callGas('downloadPpdbReceiptPdf', rec.nomorRegistrasi, rec.receiptToken).then(function (res) {
      btn.disabled = false;
      btn.innerHTML = orig;
      refreshIcons();

      if (res && res.success && res.data && res.data.base64) {
        triggerBase64Download(res.data.base64, res.data.fileName, res.data.mimeType || 'application/pdf');
        showToast('Bukti pendaftaran PDF berhasil diunduh.');
      } else {
        showToast((res && res.message) || 'Gagal membuat PDF.', 'error');
      }
    }).catch(function (err) {
      btn.disabled = false;
      btn.innerHTML = orig;
      refreshIcons();
      showToast(err.message || 'Gagal mengunduh PDF.', 'error');
    });
  }

  function triggerBase64Download(base64, fileName, mimeType) {
    var bin = atob(base64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    var blob = new Blob([bytes], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ================= HALAMAN KONTAK ================= */
  function renderKontakPage() {
    var s = appState.data.settings || {};
    var items = [
      { icon: 'map-pin', label: 'Alamat Sekolah', val: s.alamat || ((s.kabupaten || 'Kabupaten Lampung Tengah') + ', ' + (s.provinsi || 'Provinsi Lampung') + ' (Alamat lengkap belum diisi admin)') },
      { icon: 'phone', label: 'Telepon', val: s.telepon || 'Belum diisi admin' },
      { icon: 'message-circle', label: 'WhatsApp', val: s.whatsapp || 'Belum diisi admin' },
      { icon: 'mail', label: 'Email Resmi', val: s.email || 'Belum diisi admin' },
      { icon: 'clock', label: 'Jam Layanan', val: s.jamOperasional || 'Belum diisi admin' }
    ];

    byId('kontak-info-list').innerHTML = items.map(function (it) {
      return '<div style="display:flex;gap:12px;align-items:flex-start;">' +
        '<div style="width:38px;height:38px;border-radius:10px;background:var(--emerald-soft);color:var(--emerald);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' +
          '<i data-lucide="' + it.icon + '" style="width:18px;height:18px;"></i>' +
        '</div>' +
        '<div><div style="font-size:0.78rem;color:var(--text-secondary);font-weight:600;">' + esc(it.label) + '</div>' +
        '<div style="font-size:0.94rem;color:var(--navy);font-weight:500;">' + esc(it.val) + '</div></div>' +
      '</div>';
    }).join('');

    var waWrap = byId('kontak-wa-cta-wrap');
    if (s.whatsapp && formatWaUrl(s.whatsapp)) {
      byId('kontak-wa-cta').href = formatWaUrl(s.whatsapp);
      waWrap.classList.remove('hidden');
    } else {
      waWrap.classList.add('hidden');
    }

    byId('kontak-socials').innerHTML = buildSocialButtonsHtml(s);

    var mapsCard = byId('kontak-maps-card');
    var mapsFrame = byId('kontak-maps-frame');
    if (s.mapsEmbedUrl && /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/i.test(s.mapsEmbedUrl)) {
      mapsFrame.innerHTML = '<iframe src="' + esc(s.mapsEmbedUrl) + '" width="100%" height="100%" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>';
      mapsCard.classList.remove('hidden');
    } else if (s.mapsLinkUrl && /^https?:\/\//i.test(s.mapsLinkUrl)) {
      mapsFrame.innerHTML = '<div class="visual-placeholder"><i data-lucide="map" style="width:36px;height:36px;color:#087F5B;"></i><a href="' + esc(s.mapsLinkUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Buka Google Maps</a></div>';
      mapsCard.classList.remove('hidden');
    } else {
      mapsCard.classList.add('hidden');
    }
  }

  function handleContactSubmit(e) {
    e.preventDefault();
    var btn = byId('msg-submit-btn');
    var orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span>Mengirim...</span>';

    var payload = {
      websiteHp: byId('msg-hp-trap').value,
      nama: byId('msg-nama').value.trim(),
      whatsapp: byId('msg-wa').value.trim(),
      email: byId('msg-email').value.trim(),
      subjek: byId('msg-subjek').value.trim(),
      pesan: byId('msg-pesan').value.trim()
    };

    callGas('submitContactMessage', payload).then(function (res) {
      btn.disabled = false;
      btn.innerHTML = orig;
      refreshIcons();

      if (res && res.success) {
        byId('kontak-form').reset();
        showToast(res.message || 'Pesan berhasil dikirim.');
      } else {
        showToast((res && res.message) || 'Gagal mengirim pesan.', 'error');
      }
    }).catch(function (err) {
      btn.disabled = false;
      btn.innerHTML = orig;
      refreshIcons();
      showToast(err.message || 'Gagal menghubungi server.', 'error');
    });
  }

  /* ================= ROUTER ================= */
  function navigateTo(route, params) {
    var p = params || {};
    var valid = ['home', 'profil', 'program', 'program-detail', 'fasilitas', 'berita', 'berita-detail', 'galeri', 'ppdb', 'kontak', 'privasi'];
    if (valid.indexOf(route) === -1) route = 'home';

    document.querySelectorAll('.page-view').forEach(function (sec) {
      sec.classList.add('hidden');
    });
    var targetSec = byId('view-' + route);
    if (targetSec) targetSec.classList.remove('hidden');

    // Update active nav link
    var navGroup = route === 'program-detail' ? 'program' : (route === 'berita-detail' ? 'berita' : route);
    document.querySelectorAll('.nav-link').forEach(function (lnk) {
      lnk.classList.toggle('active', lnk.getAttribute('data-route') === navGroup);
    });

    // Tutup mobile drawer
    byId('mobile-drawer').classList.remove('open');
    byId('mobile-menu-btn').setAttribute('aria-expanded', 'false');

    if (route === 'home') renderHome();
    else if (route === 'profil') renderProfilPage();
    else if (route === 'program') renderProgramPage();
    else if (route === 'program-detail') renderProgramDetail(p.kode);
    else if (route === 'fasilitas') renderFasilitasPage();
    else if (route === 'berita') loadBeritaPage();
    else if (route === 'berita-detail') loadBeritaDetail(p.slug);
    else if (route === 'galeri') loadGaleriPage();
    else if (route === 'ppdb') loadPpdbPage();
    else if (route === 'kontak') renderKontakPage();

    if (!p.skipHistory && window.history && window.history.pushState) {
      var nextUrl = route === "home" ? "/" : ("/?page=" + encodeURIComponent(route));
      if (route === "program-detail" && p.kode) nextUrl = "/?page=program&kode=" + encodeURIComponent(p.kode);
      else if (route === "berita-detail" && p.slug) nextUrl = "/?page=berita&slug=" + encodeURIComponent(p.slug);
      window.history.pushState({ route: route, params: p }, "", nextUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    refreshIcons();
  }

  /* ================= EVENT DELEGATION & INIT ================= */
  function bindEvents() {
    document.addEventListener('click', function (e) {
      var routeEl = e.target.closest('[data-route]');
      if (routeEl) {
        e.preventDefault();
        var r = routeEl.getAttribute('data-route');
        var kode = routeEl.getAttribute('data-kode') || '';
        var slug = routeEl.getAttribute('data-slug') || '';
        navigateTo(r, { kode: kode, slug: slug });
        return;
      }

      var fasCat = e.target.closest('[data-fasilitas-cat]');
      if (fasCat) {
        appState.fasilitasFilter = fasCat.getAttribute('data-fasilitas-cat');
        renderFasilitasPage();
        refreshIcons();
        return;
      }

      var brtCat = e.target.closest('[data-berita-cat]');
      if (brtCat) {
        appState.beritaQuery.kategori = brtCat.getAttribute('data-berita-cat');
        appState.beritaQuery.page = 1;
        loadBeritaPage();
        return;
      }

      var brtPage = e.target.closest('[data-berita-page]');
      if (brtPage) {
        appState.beritaQuery.page = parseInt(brtPage.getAttribute('data-berita-page'), 10) || 1;
        loadBeritaPage();
        return;
      }

      var galCat = e.target.closest('[data-galeri-cat]');
      if (galCat) {
        appState.galeriQuery.kategori = galCat.getAttribute('data-galeri-cat');
        appState.galeriQuery.page = 1;
        loadGaleriPage();
        return;
      }

      var galPage = e.target.closest('[data-galeri-page]');
      if (galPage) {
        appState.galeriQuery.page = parseInt(galPage.getAttribute('data-galeri-page'), 10) || 1;
        loadGaleriPage();
        return;
      }

      var galItem = e.target.closest('[data-gallery-idx]');
      if (galItem) {
        openLightbox(parseInt(galItem.getAttribute('data-gallery-idx'), 10) || 0);
        return;
      }

      var nextBtn = e.target.closest('[data-ppdb-next]');
      if (nextBtn) {
        var cur = appState.ppdbStep;
        var errMsg = validatePpdbStep(cur);
        if (errMsg) {
          showToast(errMsg, 'warning');
          return;
        }
        setPpdbStep(parseInt(nextBtn.getAttribute('data-ppdb-next'), 10));
        return;
      }

      var prevBtn = e.target.closest('[data-ppdb-prev]');
      if (prevBtn) {
        setPpdbStep(parseInt(prevBtn.getAttribute('data-ppdb-prev'), 10));
        return;
      }

      var rmBtn = e.target.closest('[data-readmore-toggle]');
      if (rmBtn) {
        var wrap = rmBtn.closest('.readmore-wrap');
        if (!wrap) return;
        var shortEl = wrap.querySelector('.readmore-short');
        var fullEl = wrap.querySelector('.readmore-full');
        var isExpanded = rmBtn.getAttribute('aria-expanded') === 'true';
        if (shortEl) shortEl.classList.toggle('hidden', !isExpanded);
        if (fullEl) fullEl.classList.toggle('hidden', isExpanded);
        rmBtn.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
        rmBtn.innerHTML = isExpanded
          ? '<span>Baca Selengkapnya</span><i data-lucide="chevron-down" style="width:15px;height:15px;"></i>'
          : '<span>Tampilkan Lebih Sedikit</span><i data-lucide="chevron-up" style="width:15px;height:15px;"></i>';
        refreshIcons();
        return;
      }

      
    });

    byId('mobile-menu-btn').addEventListener('click', function () {
      var drawer = byId('mobile-drawer');
      var open = drawer.classList.toggle('open');
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    byId('berita-search-form').addEventListener('submit', function (e) {
      e.preventDefault();
      appState.beritaQuery.search = byId('berita-search-input').value.trim();
      appState.beritaQuery.page = 1;
      loadBeritaPage();
    });

    byId('berita-share-copy').addEventListener('click', function () {
      var url = this.getAttribute('data-copy-url') || window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          showToast('Tautan berita berhasil disalin.');
        });
      } else {
        showToast('Salin tautan: ' + url);
      }
    });

    byId('ppdb-form').addEventListener('submit', handlePpdbSubmit);
    byId('ppdb-download-pdf-btn').addEventListener('click', handleDownloadReceiptPdf);
    byId('ppdb-print-btn').addEventListener('click', function () { window.print(); });
    byId('kontak-form').addEventListener('submit', handleContactSubmit);

    // Lightbox controls
    byId('lightbox-close').addEventListener('click', closeLightbox);
    byId('lightbox-modal').addEventListener('click', function (e) {
      if (e.target === this) closeLightbox();
    });
    byId('lightbox-prev').addEventListener('click', function () {
      var total = appState.lightboxItems.length;
      if (!total) return;
      openLightbox((appState.lightboxIndex - 1 + total) % total);
    });
    byId('lightbox-next').addEventListener('click', function () {
      var total = appState.lightboxItems.length;
      if (!total) return;
      openLightbox((appState.lightboxIndex + 1) % total);
    });

    // Back to top
    var topBtn = byId('back-to-top-btn');
    window.addEventListener('scroll', function () {
      topBtn.classList.toggle('visible', window.scrollY > 360);
    });
    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function applyDynamicSeo(data) {
    var s = (data && data.settings) || {};
    if (s.namaSekolah) {
      document.title = s.namaSekolah + ' — Website Resmi Sekolah';
    }
    if (s.faviconUrl && /\.(png|ico)(\?|$)/i.test(s.faviconUrl)) {
      var link = document.querySelector('link[rel="icon"]') || document.createElement('link');
      link.rel = 'icon';
      link.href = s.faviconUrl;
      document.head.appendChild(link);
    }
    var ld = byId('schema-org-ld');
    if (ld) {
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'EducationalOrganization',
        name: s.namaSekolah || 'SMK Rifa Al Ghozali',
        description: s.heroDeskripsi || '',
        address: {
          '@type': 'PostalAddress',
          streetAddress: s.alamat || '',
          addressLocality: s.kabupaten || 'Kabupaten Lampung Tengah',
          addressRegion: s.provinsi || 'Provinsi Lampung',
          addressCountry: 'ID'
        }
      });
    }
  }

  function init() {
    appState.route = parseUrlRoute();
    renderBrandAndShell();
    bindEvents();

    window.addEventListener('popstate', function () {
      var r = parseUrlRoute();
      if (r.page === 'program' && r.kode) navigateTo('program-detail', { kode: r.kode, skipHistory: true });
      else if (r.page === 'berita' && r.slug) navigateTo('berita-detail', { slug: r.slug, skipHistory: true });
      else navigateTo(r.page || 'home', { skipHistory: true });
    });

    if (!window.SRG_API || !window.SRG_API.isConfigured()) {
      var banner = byId('setup-alert-banner');
      if (banner) {
        banner.innerHTML = '<strong>Konfigurasi Diperlukan:</strong> Isi <code>GAS_API_URL</code> di file <code>js/config.js</code> dengan URL Web App Google Apps Script Anda (lihat <code>PANDUAN_DEPLOY_VERCEL.md</code>).';
        banner.classList.remove('hidden');
      }
      navigateTo(appState.route.page || 'home', { kode: appState.route.kode, slug: appState.route.slug, skipHistory: true });
      return;
    }

    callGas('getPublicBootstrapApi').then(function (res) {
      if (res && res.success && res.data) {
        appState.data = res.data;
        renderBrandAndShell();
        applyDynamicSeo(res.data);
        var ir = appState.route;
        if (ir.page === 'program' && ir.kode) navigateTo('program-detail', { kode: ir.kode, skipHistory: true });
        else if (ir.page === 'berita' && ir.slug) navigateTo('berita-detail', { slug: ir.slug, skipHistory: true });
        else navigateTo(ir.page || 'home', { skipHistory: true });
      } else {
        showToast((res && res.message) || 'Gagal memuat data sekolah dari server.', 'error');
      }
    }).catch(function (err) {
      showToast(err.message || 'Tidak dapat terhubung ke Backend API Google Apps Script.', 'error');
      navigateTo('home', { skipHistory: true });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();