(function () {
  'use strict';
  var STORAGE_KEY = 'srg_admin_token';
  function byId(id) { return document.getElementById(id); }
  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  }
  function showLoginError(msg) {
    var box = byId('login-alert');
    if (box) { box.textContent = msg; box.classList.remove('hidden'); }
  }
  function bootDashboard(token, username) {
    byId('admin-login-screen').classList.add('hidden');
    byId('admin-mount').classList.remove('hidden');
    if (byId('adm-user-label')) byId('adm-user-label').textContent = username || 'Admin';
    startAdminDashboard(token, username);
    refreshIcons();
  }
  function startAdminDashboard(token, username) {
    

  'use strict';

  var CATEGORIES = {
    BERITA: ['Berita Sekolah', 'Kegiatan Siswa', 'Kegiatan Guru', 'Informasi Akademik', 'Pengumuman', 'Prestasi', 'Kegiatan Ekstrakurikuler'],
    GALERI: ['Kegiatan Pembelajaran', 'Praktik Kejuruan', 'Kegiatan Keagamaan', 'Kegiatan Sekolah', 'Kegiatan Siswa', 'Kegiatan Ekstrakurikuler', 'Kunjungan Industri', 'Kegiatan Lainnya'],
    FASILITAS: ['Ruang Kelas', 'Laboratorium Farmasi', 'Laboratorium Komputer', 'Ruang Praktik', 'Perpustakaan', 'Sarana Ibadah', 'Fasilitas Olahraga', 'Fasilitas Pendukung Lainnya'],
    PPDB_STATUS: ['Baru', 'Dalam Verifikasi', 'Terverifikasi', 'Perlu Perbaikan', 'Diterima', 'Tidak Diterima']
  };
  var state = {
    token: token,
    username: username,
    appUrl: window.location.origin,
    activeTab: 'ringkasan',
    profilData: null,
    programs: [],
    ppdbQuery: { page: 1, limit: 15, search: '', program: 'SEMUA', status: 'Semua', tanggalDari: '', tanggalSampai: '' },
    beritaQuery: { page: 1, limit: 10, search: '', kategori: 'Semua', status: 'SEMUA' },
    galeriQuery: { page: 1, limit: 12, search: '', kategori: 'Semua' },
    pesanQuery: { page: 1, limit: 15, search: '', status: 'SEMUA' },
    fasilitasList: [],
    settings: {}
  };

  function byId(id) { return document.getElementById(id); }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  }

  function toast(msg, type) {
    var stack = byId('toast-stack');
    if (!stack) return;
    var el = document.createElement('div');
    el.className = 'toast-item ' + (type || 'success');
    el.innerHTML = '<div style="font-size:0.88rem;color:#202B36;flex:1;">' + esc(msg) + '</div>';
    stack.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4200);
  }

  function confirmDialog(message) {
    return new Promise(function (resolve) {
      var modal = byId('confirm-modal');
      byId('confirm-modal-message').textContent = message;
      modal.classList.remove('hidden');

      function cleanup(ans) {
        modal.classList.add('hidden');
        byId('confirm-modal-ok').removeEventListener('click', onOk);
        byId('confirm-modal-cancel').removeEventListener('click', onCancel);
        resolve(ans);
      }
      function onOk() { cleanup(true); }
      function onCancel() { cleanup(false); }

      byId('confirm-modal-ok').addEventListener('click', onOk);
      byId('confirm-modal-cancel').addEventListener('click', onCancel);
    });
  }

  function callGas(fnName) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (!window.SRG_API) return Promise.reject(new Error('SRG_API belum dimuat.'));
    switch (fnName) {
      case 'logoutAdmin': return window.SRG_API.post('logoutAdmin', {}, args[0]);
      case 'adminGetDashboardSummary': return window.SRG_API.post('adminDashboard', {}, args[0]);
      case 'adminGetPpdbList': return window.SRG_API.post('adminGetPpdb', args[1] || {}, args[0]);
      case 'adminUpdatePpdbStatus': return window.SRG_API.post('adminUpdatePpdb', { id: args[1], status: args[2], catatanAdmin: args[3] }, args[0]);
      case 'adminDeletePpdb': return window.SRG_API.post('adminDeletePpdb', { id: args[1] }, args[0]);
      case 'adminExportPpdbCsv': return window.SRG_API.post('adminExportPpdbCsv', args[1] || {}, args[0]);
      case 'downloadPpdbReceiptPdf': return window.SRG_API.post('downloadPpdbPdf', { nomorRegistrasi: args[0], authToken: args[1] }, args[1]);
      case 'adminGetProfil': return window.SRG_API.post('adminGetProfil', {}, args[0]);
      case 'adminSaveProfilSection': return window.SRG_API.post('adminSaveProfil', args[1] || {}, args[0]);
      case 'adminGetPrograms': return window.SRG_API.post('adminGetPrograms', {}, args[0]);
      case 'adminSaveProgram': return window.SRG_API.post('adminSaveProgram', args[1] || {}, args[0]);
      case 'adminDeleteProgram': return window.SRG_API.post('adminDeleteProgram', { id: args[1] }, args[0]);
      case 'adminGetBeritaList': return window.SRG_API.post('adminGetBerita', args[1] || {}, args[0]);
      case 'adminSaveBerita': return window.SRG_API.post('adminSaveBerita', args[1] || {}, args[0]);
      case 'adminDeleteBerita': return window.SRG_API.post('adminDeleteBerita', { id: args[1] }, args[0]);
      case 'adminGetGaleriList': return window.SRG_API.post('adminGetGaleri', args[1] || {}, args[0]);
      case 'adminSaveGaleri': return window.SRG_API.post('adminSaveGaleri', args[1] || {}, args[0]);
      case 'adminDeleteGaleri': return window.SRG_API.post('adminDeleteGaleri', { id: args[1] }, args[0]);
      case 'adminGetFasilitasList': return window.SRG_API.post('adminGetFasilitas', {}, args[0]);
      case 'adminSaveFasilitas': return window.SRG_API.post('adminSaveFasilitas', args[1] || {}, args[0]);
      case 'adminDeleteFasilitas': return window.SRG_API.post('adminDeleteFasilitas', { id: args[1] }, args[0]);
      case 'adminGetPesanList': return window.SRG_API.post('adminGetPesan', args[1] || {}, args[0]);
      case 'adminMarkPesanRead': return window.SRG_API.post('adminMarkPesanRead', { id: args[1] }, args[0]);
      case 'adminDeletePesan': return window.SRG_API.post('adminDeletePesan', { id: args[1] }, args[0]);
      case 'adminGetSettings': return window.SRG_API.post('adminGetSettings', {}, args[0]);
      case 'adminSaveSettings': return window.SRG_API.post('adminSaveSettings', args[1] || {}, args[0]);
      case 'adminChangePassword': return window.SRG_API.post('adminChangePassword', { oldPassword: args[1], newPassword: args[2] }, args[0]);
      case 'adminUploadImage': return window.SRG_API.post('adminUploadImage', args[1] || {}, args[0]);
      default: return Promise.reject(new Error('Endpoint admin tidak dikenal: ' + fnName));
    }
  }

  function uploadFileToDrive(file, folder, targetInputId) {
    if (!file) return;
    if (file.size > 2097152) {
      toast('Ukuran file maksimal 2 MB.', 'warning');
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) {
      toast('Mengunggah gambar ke Google Drive...', 'warning');
      callGas('adminUploadImage', state.token, {
        base64Data: ev.target.result,
        fileName: file.name,
        mimeType: file.type,
        folder: folder
      }).then(function (res) {
        if (res && res.success && res.data) {
          var inp = byId(targetInputId);
          if (inp) inp.value = res.data.url;
          toast('Gambar berhasil diunggah ke Google Drive.');
        } else {
          toast((res && res.message) || 'Gagal mengunggah gambar.', 'error');
        }
      }).catch(function (err) {
        toast(err.message || 'Gagal mengunggah gambar.', 'error');
      });
    };
    reader.readAsDataURL(file);
  }

  /* ====== TAB ROUTING ====== */
  var tabTitles = {
    ringkasan: 'Ringkasan Dashboard',
    ppdb: 'Manajemen PPDB Online',
    profil: 'Manajemen Profil Sekolah',
    program: 'Manajemen Program Keahlian',
    berita: 'Manajemen Berita & Pengumuman',
    galeri: 'Manajemen Galeri Kegiatan',
    fasilitas: 'Manajemen Fasilitas',
    pesan: 'Pesan Masuk',
    pengaturan: 'Pengaturan Website & Akun'
  };

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.adm-pane').forEach(function (el) { el.classList.add('hidden'); });
    var pane = byId('adm-tab-' + tab);
    if (pane) pane.classList.remove('hidden');

    document.querySelectorAll('.admin-nav-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-adm-tab') === tab);
    });
    byId('adm-page-title').textContent = tabTitles[tab] || 'Dashboard';
    byId('admin-sidebar').classList.remove('open');

    if (tab === 'ringkasan') loadDashboard();
    else if (tab === 'ppdb') loadPpdbList();
    else if (tab === 'profil') loadProfil();
    else if (tab === 'program') loadPrograms();
    else if (tab === 'berita') loadBeritaList();
    else if (tab === 'galeri') loadGaleriList();
    else if (tab === 'fasilitas') loadFasilitasList();
    else if (tab === 'pesan') loadPesanList();
    else if (tab === 'pengaturan') loadSettings();
  }

  /* ====== 1. DASHBOARD SUMMARY ====== */
  function loadDashboard() {
    callGas('adminGetDashboardSummary', state.token).then(function (res) {
      if (!res || !res.success) return;
      var d = res.data;
      var st = d.stats;

      // Badges notifikasi
      var bPpdb = byId('badge-ppdb-baru');
      bPpdb.textContent = st.ppdbBaru;
      bPpdb.classList.toggle('hidden', st.ppdbBaru <= 0);

      var bMsg = byId('badge-pesan-baru');
      bMsg.textContent = st.pesanBaru;
      bMsg.classList.toggle('hidden', st.pesanBaru <= 0);

      var notifBanner = byId('adm-notif-banner');
      if (st.ppdbBaru > 0) {
        byId('adm-notif-text').textContent = 'Terdapat ' + st.ppdbBaru + ' pendaftar PPDB baru yang menunggu verifikasi.';
        notifBanner.classList.remove('hidden');
      } else {
        notifBanner.classList.add('hidden');
      }

      var kpis = [
        { label: 'Total Pendaftar PPDB', val: st.totalPpdb, icon: 'users' },
        { label: 'Pendaftar Hari Ini', val: st.ppdbHariIni, icon: 'user-plus' },
        { label: 'Pendaftar Status Baru', val: st.ppdbBaru, icon: 'bell' },
        { label: 'Total Berita', val: st.totalBerita, icon: 'newspaper' },
        { label: 'Total Foto Galeri', val: st.totalGaleri, icon: 'images' },
        { label: 'Pesan Masuk (Baru: ' + st.pesanBaru + ')', val: st.totalPesan, icon: 'mail' }
      ];

      byId('adm-kpi-grid').innerHTML = kpis.map(function (k) {
        return '<div class="stat-card">' +
          '<div class="stat-icon"><i data-lucide="' + k.icon + '" style="width:20px;height:20px;"></i></div>' +
          '<div><div class="stat-value">' + esc(k.val) + '</div><div class="stat-label">' + esc(k.label) + '</div></div>' +
        '</div>';
      }).join('');

      var maxCount = 1;
      (d.programDistribution || []).forEach(function (p) { if (p.jumlah > maxCount) maxCount = p.jumlah; });
      byId('adm-chart-program').innerHTML = (d.programDistribution || []).map(function (p) {
        var pct = Math.round((p.jumlah / maxCount) * 100);
        return '<div>' +
          '<div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:4px;">' +
            '<strong>' + esc(p.kode) + ' — ' + esc(p.namaProgram) + '</strong>' +
            '<span>' + esc(p.jumlah) + ' pendaftar</span>' +
          '</div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
        '</div>';
      }).join('');

      var rec = d.recentPpdb || [];
      byId('adm-recent-ppdb').innerHTML = rec.length > 0
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>No. Reg</th><th>Nama</th><th>Program</th><th>Status</th></tr></thead><tbody>' +
          rec.map(function (r) {
            return '<tr><td><strong>' + esc(r.nomorRegistrasi) + '</strong></td><td>' + esc(r.namaLengkap) + '</td><td>' + esc(r.pilihanPertama) + '</td><td><span class="badge badge-emerald">' + esc(r.status) + '</span></td></tr>';
          }).join('') +
          '</tbody></table></div>'
        : '<div class="empty-state" style="padding:20px;">Belum ada pendaftar PPDB.</div>';

      refreshIcons();
    });
  }

  /* ====== 2. PPDB ADMIN ====== */
  function loadPpdbList() {
    var selStatus = byId('adm-ppdb-filter-status');
    if (selStatus.options.length <= 1) {
      CATEGORIES.PPDB_STATUS.forEach(function (st) {
        var o = document.createElement('option');
        o.value = st;
        o.textContent = st;
        selStatus.appendChild(o);
      });
    }

    callGas('adminGetPpdbList', state.token, state.ppdbQuery).then(function (res) {
      if (!res || !res.success) return;
      var items = res.data.items || [];
      var wrap = byId('adm-ppdb-table-wrap');
      if (items.length === 0) {
        wrap.innerHTML = '<div class="empty-state">Tidak ada data pendaftar sesuai filter.</div>';
        byId('adm-ppdb-pagination').innerHTML = '';
        return;
      }

      wrap.innerHTML = '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>No. Registrasi</th><th>Tanggal</th><th>Nama &amp; NISN</th><th>Asal Sekolah</th><th>Pilihan 1 / 2</th><th>Status</th><th class="no-print">Aksi</th>' +
        '</tr></thead><tbody>' +
        items.map(function (p) {
          return '<tr>' +
            '<td><strong>' + esc(p.nomorRegistrasi) + '</strong></td>' +
            '<td>' + esc(p.tanggalDaftar) + '</td>' +
            '<td><strong>' + esc(p.namaLengkap) + '</strong><br><small style="color:#718096;">NISN: ' + esc(p.nisn) + ' | WA: ' + esc(p.whatsapp) + '</small></td>' +
            '<td>' + esc(p.asalSekolah) + '</td>' +
            '<td><span class="badge badge-emerald">' + esc(p.pilihanPertama) + '</span>' + (p.pilihanKedua ? ' <span class="badge badge-navy">' + esc(p.pilihanKedua) + '</span>' : '') + '</td>' +
            '<td><span class="badge badge-gold">' + esc(p.status) + '</span></td>' +
            '<td class="no-print" style="white-space:nowrap;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-ppdb-detail="' + esc(p.id) + '">Detail</button> ' +
              '<button type="button" class="btn btn-danger btn-sm" data-ppdb-del="' + esc(p.id) + '" data-ppdb-name="' + esc(p.namaLengkap) + '">Hapus</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';

      state.currentPpdbItems = items;
      renderAdmPagination('adm-ppdb-pagination', res.data.page, res.data.totalPages, 'data-adm-ppdb-page');
    });
  }

  function openPpdbDetailModal(id) {
    var item = (state.currentPpdbItems || []).find(function (x) { return x.id === id; });
    if (!item) return;

    var statusOpts = CATEGORIES.PPDB_STATUS.map(function (s) {
      return '<option value="' + esc(s) + '"' + (s === item.status ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('');

    var html =
      '<div class="table-wrap" style="margin-bottom:16px;"><table class="data-table"><tbody>' +
      '<tr><td><strong>No. Registrasi</strong></td><td>' + esc(item.nomorRegistrasi) + ' (' + esc(item.tanggalDaftar) + ')</td></tr>' +
      '<tr><td><strong>Nama Lengkap</strong></td><td>' + esc(item.namaLengkap) + ' (' + esc(item.jenisKelamin) + ')</td></tr>' +
      '<tr><td><strong>NISN</strong></td><td>' + esc(item.nisn) + '</td></tr>' +
      '<tr><td><strong>TTL</strong></td><td>' + esc(item.tempatLahir) + ', ' + esc(item.tanggalLahir) + '</td></tr>' +
      '<tr><td><strong>Asal Sekolah</strong></td><td>' + esc(item.asalSekolah) + '</td></tr>' +
      '<tr><td><strong>Alamat</strong></td><td>' + esc(item.alamat) + '</td></tr>' +
      '<tr><td><strong>Kontak Siswa</strong></td><td>WA: ' + esc(item.whatsapp) + ' | Email: ' + esc(item.email || '-') + '</td></tr>' +
      '<tr><td><strong>Orang Tua / Wali</strong></td><td>Ayah: ' + esc(item.namaAyah) + ' | Ibu/Wali: ' + esc(item.namaIbuWali) + ' | WA: ' + esc(item.whatsappOrangTua) + '</td></tr>' +
      '<tr><td><strong>Program Pilihan</strong></td><td>1: ' + esc(item.pilihanPertama) + ' | 2: ' + esc(item.pilihanKedua || '-') + '</td></tr>' +
      '</tbody></table></div>' +
      '<form id="adm-ppdb-status-form">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label class="form-label">Status Pendaftaran</label><select id="adm-ppdb-modal-status" class="form-control">' + statusOpts + '</select></div>' +
          '<div class="form-group"><label class="form-label">Unduh Bukti PDF</label><button type="button" id="adm-ppdb-modal-pdf" class="btn btn-outline btn-sm">Download PDF Pendaftar</button></div>' +
          '<div class="form-group full"><label class="form-label">Catatan Internal Admin</label><textarea id="adm-ppdb-modal-note" class="form-control">' + esc(item.catatanAdmin || '') + '</textarea></div>' +
        '</div>' +
        '<div style="margin-top:14px;display:flex;justify-content:flex-end;gap:10px;">' +
          '<button type="submit" class="btn btn-primary btn-sm">Simpan Status &amp; Catatan</button>' +
        '</div>' +
      '</form>';

    openAdmModal('Detail Pendaftar: ' + item.nomorRegistrasi, html);

    byId('adm-ppdb-modal-pdf').addEventListener('click', function () {
      callGas('downloadPpdbReceiptPdf', item.nomorRegistrasi, state.token).then(function (res) {
        if (res && res.success && res.data) {
          var bin = atob(res.data.base64);
          var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          var blob = new Blob([bytes], { type: 'application/pdf' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = res.data.fileName;
          a.click();
          URL.revokeObjectURL(url);
        } else {
          toast((res && res.message) || 'Gagal mengunduh PDF.', 'error');
        }
      });
    });

    byId('adm-ppdb-status-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var st = byId('adm-ppdb-modal-status').value;
      var note = byId('adm-ppdb-modal-note').value;
      callGas('adminUpdatePpdbStatus', state.token, item.id, st, note).then(function (res) {
        if (res && res.success) {
          closeAdmModal();
          toast('Status pendaftar diperbarui.');
          loadPpdbList();
          loadDashboard();
        } else {
          toast((res && res.message) || 'Gagal memperbarui status.', 'error');
        }
      });
    });
  }

  /* ====== 3. PROFIL SEKOLAH ====== */
  function loadProfil() {
    callGas('adminGetProfil', state.token).then(function (res) {
      if (!res || !res.success) return;
      var p = res.data;
      state.profilData = p;

      var sam = p.sambutan || {};
      byId('adm-kepsek-nama').value = sam.namaKepalaSekolah || '';
      byId('adm-kepsek-jabatan').value = sam.jabatan || 'Kepala SMK Rifa Al Ghozali';
      byId('adm-kepsek-img').value = sam.imageUrl || '';
      byId('adm-kepsek-isi').value = sam.isiSambutan || '';

      fillProfilSecForm(byId('adm-profil-sec-select').value);

      var keu = Array.isArray(p.keunggulan) ? p.keunggulan : [];
      while (keu.length < 6) keu.push({ icon: 'award', judul: '', deskripsi: '' });
      byId('adm-keunggulan-list').innerHTML = keu.map(function (it, idx) {
        return '<div style="padding:12px;border:1px solid #E2E8F0;border-radius:10px;background:#F8FAFC;">' +
          '<div class="form-grid">' +
            '<div class="form-group"><label class="form-label">Judul Keunggulan #' + (idx + 1) + '</label><input type="text" class="form-control adm-keu-judul" value="' + esc(it.judul) + '"></div>' +
            '<div class="form-group"><label class="form-label">Nama Ikon Lucide</label><input type="text" class="form-control adm-keu-icon" value="' + esc(it.icon || 'award') + '"></div>' +
            '<div class="form-group full"><label class="form-label">Deskripsi</label><input type="text" class="form-control adm-keu-desc" value="' + esc(it.deskripsi) + '"></div>' +
          '</div>' +
        '</div>';
      }).join('');
    });
  }

  function fillProfilSecForm(secKey) {
    if (!state.profilData) return;
    var sec = state.profilData[secKey] || {};
    byId('adm-profil-sec-title').value = sec.title || '';
    byId('adm-profil-sec-img').value = sec.imageUrl || '';
    byId('adm-profil-sec-content').value = sec.content || '';
  }

  /* ====== 4. PROGRAM KEAHLIAN ====== */
  function loadPrograms() {
    callGas('adminGetPrograms', state.token).then(function (res) {
      if (!res || !res.success) return;
      state.programs = res.data || [];
      byId('adm-prog-table-wrap').innerHTML = '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>Urutan</th><th>Kode</th><th>Nama Program</th><th>Status</th><th>Aksi</th>' +
        '</tr></thead><tbody>' +
        state.programs.map(function (p) {
          return '<tr>' +
            '<td>' + esc(p.urutan) + '</td>' +
            '<td><strong>' + esc(p.kode) + '</strong></td>' +
            '<td>' + esc(p.namaProgram) + '</td>' +
            '<td><span class="badge ' + (p.status === 'AKTIF' ? 'badge-emerald' : 'badge-danger') + '">' + esc(p.status) + '</span></td>' +
            '<td style="white-space:nowrap;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-prog-edit="' + esc(p.id) + '">Edit</button> ' +
              '<button type="button" class="btn btn-danger btn-sm" data-prog-del="' + esc(p.id) + '" data-prog-name="' + esc(p.namaProgram) + '">Hapus</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    });
  }

  function openProgramModal(prog) {
    var p = prog || { id: '', kode: '', namaProgram: '', singkatan: '', deskripsi: '', kompetensi: [], prospekKerja: [], imageUrl: '', status: 'AKTIF', urutan: 5 };
    var html = '<form id="adm-prog-modal-form">' +
      '<div class="form-grid">' +
        '<div class="form-group"><label class="form-label">Kode</label><input type="text" id="mp-kode" class="form-control" value="' + esc(p.kode) + '" required></div>' +
        '<div class="form-group"><label class="form-label">Singkatan</label><input type="text" id="mp-singkatan" class="form-control" value="' + esc(p.singkatan) + '" required></div>' +
        '<div class="form-group full"><label class="form-label">Nama Program Keahlian</label><input type="text" id="mp-nama" class="form-control" value="' + esc(p.namaProgram) + '" required></div>' +
        '<div class="form-group"><label class="form-label">Urutan</label><input type="number" id="mp-urutan" class="form-control" value="' + esc(p.urutan) + '"></div>' +
        '<div class="form-group"><label class="form-label">Status</label><select id="mp-status" class="form-control"><option value="AKTIF"' + (p.status === 'AKTIF' ? ' selected' : '') + '>AKTIF</option><option value="NONAKTIF"' + (p.status === 'NONAKTIF' ? ' selected' : '') + '>NONAKTIF</option></select></div>' +
        '<div class="form-group full"><label class="form-label">Foto Program</label><div style="display:flex;gap:8px;"><input type="url" id="mp-img" class="form-control" value="' + esc(p.imageUrl) + '"><input type="file" id="mp-file" accept="image/jpeg,image/png,image/webp" class="hidden"><button type="button" class="btn btn-outline btn-sm" data-upload-trigger="mp-file" data-upload-target="mp-img" data-upload-folder="Program">Upload</button></div></div>' +
        '<div class="form-group full"><label class="form-label">Deskripsi</label><textarea id="mp-desc" class="form-control" required>' + esc(p.deskripsi) + '</textarea></div>' +
        '<div class="form-group"><label class="form-label">Kompetensi (1 item per baris)</label><textarea id="mp-komp" class="form-control">' + esc((p.kompetensi || []).join('\n')) + '</textarea></div>' +
        '<div class="form-group"><label class="form-label">Prospek Karier (1 item per baris)</label><textarea id="mp-prospek" class="form-control">' + esc((p.prospekKerja || []).join('\n')) + '</textarea></div>' +
      '</div>' +
      '<div style="margin-top:16px;display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary btn-sm">Simpan Program</button></div>' +
    '</form>';
    openAdmModal(p.id ? 'Edit Program Keahlian' : 'Tambah Program Keahlian', html);

    byId('adm-prog-modal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      callGas('adminSaveProgram', state.token, {
        id: p.id,
        kode: byId('mp-kode').value,
        singkatan: byId('mp-singkatan').value,
        namaProgram: byId('mp-nama').value,
        urutan: byId('mp-urutan').value,
        status: byId('mp-status').value,
        imageUrl: byId('mp-img').value,
        deskripsi: byId('mp-desc').value,
        kompetensi: byId('mp-komp').value,
        prospekKerja: byId('mp-prospek').value
      }).then(function (res) {
        if (res && res.success) {
          closeAdmModal();
          toast('Program keahlian berhasil disimpan.');
          loadPrograms();
        } else {
          toast((res && res.message) || 'Gagal menyimpan program.', 'error');
        }
      });
    });
  }

  /* ====== 5. BERITA ====== */
  function loadBeritaList() {
    var selCat = byId('adm-berita-filter-cat');
    if (selCat.options.length <= 1) {
      CATEGORIES.BERITA.forEach(function (c) {
        var o = document.createElement('option'); o.value = c; o.textContent = c; selCat.appendChild(o);
      });
    }

    callGas('adminGetBeritaList', state.token, state.beritaQuery).then(function (res) {
      if (!res || !res.success) return;
      var items = res.data.items || [];
      state.currentBeritaItems = items;
      byId('adm-berita-table-wrap').innerHTML = items.length > 0
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Judul</th><th>Kategori</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          items.map(function (b) {
            return '<tr>' +
              '<td style="white-space:nowrap;">' + esc(b.tanggal) + '</td>' +
              '<td><strong>' + esc(b.judul) + '</strong></td>' +
              '<td>' + esc(b.kategori) + '</td>' +
              '<td><span class="badge ' + (b.status === 'PUBLISHED' ? 'badge-emerald' : 'badge-warning') + '">' + esc(b.status) + '</span></td>' +
              '<td style="white-space:nowrap;">' +
                '<button type="button" class="btn btn-outline btn-sm" data-brt-edit="' + esc(b.id) + '">Edit</button> ' +
                '<button type="button" class="btn btn-danger btn-sm" data-brt-del="' + esc(b.id) + '" data-brt-title="' + esc(b.judul) + '">Hapus</button>' +
              '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>'
        : '<div class="empty-state">Belum ada berita.</div>';

      renderAdmPagination('adm-berita-pagination', res.data.page, res.data.totalPages, 'data-adm-brt-page');
    });
  }

  function openBeritaModal(bItem) {
    var b = bItem || { id: '', judul: '', kategori: 'Berita Sekolah', tanggal: new Date().toISOString().slice(0, 10), ringkasan: '', konten: '', imageUrl: '', status: 'PUBLISHED' };
    var catOpts = CATEGORIES.BERITA.map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === b.kategori ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');

    var html = '<form id="adm-brt-modal-form">' +
      '<div class="form-grid">' +
        '<div class="form-group full"><label class="form-label">Judul Berita</label><input type="text" id="mb-judul" class="form-control" value="' + esc(b.judul) + '" required></div>' +
        '<div class="form-group"><label class="form-label">Kategori</label><select id="mb-cat" class="form-control">' + catOpts + '</select></div>' +
        '<div class="form-group"><label class="form-label">Tanggal Publikasi</label><input type="date" id="mb-tgl" class="form-control" value="' + esc(b.tanggal) + '"></div>' +
        '<div class="form-group"><label class="form-label">Status</label><select id="mb-status" class="form-control"><option value="PUBLISHED"' + (b.status === 'PUBLISHED' ? ' selected' : '') + '>PUBLISHED (Publikasikan)</option><option value="DRAFT"' + (b.status === 'DRAFT' ? ' selected' : '') + '>DRAFT (Simpan Sementara)</option></select></div>' +
        '<div class="form-group"><label class="form-label">Thumbnail Berita</label><div style="display:flex;gap:8px;"><input type="url" id="mb-img" class="form-control" value="' + esc(b.imageUrl) + '"><input type="file" id="mb-file" accept="image/jpeg,image/png,image/webp" class="hidden"><button type="button" class="btn btn-outline btn-sm" data-upload-trigger="mb-file" data-upload-target="mb-img" data-upload-folder="Berita">Upload</button></div></div>' +
        '<div class="form-group full"><label class="form-label">Ringkasan Singkat</label><textarea id="mb-ringkasan" class="form-control" style="min-height:70px;">' + esc(b.ringkasan) + '</textarea></div>' +
        '<div class="form-group full"><label class="form-label">Isi Berita</label>' +
          '<div class="rich-toolbar">' +
            '<button type="button" class="btn btn-outline btn-sm" data-rte-cmd="bold"><strong>B</strong></button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-rte-cmd="italic"><em>I</em></button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-rte-cmd="insertUnorderedList">List</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-rte-cmd="formatBlock" data-rte-val="H3">Subjudul</button>' +
          '</div>' +
          '<div id="mb-editor" class="rich-editor" contenteditable="true">' + (b.konten || '<p></p>') + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="margin-top:16px;display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary btn-sm">Simpan Berita</button></div>' +
    '</form>';
    openAdmModal(b.id ? 'Edit Berita' : 'Tulis Berita Baru', html);

    byId('adm-brt-modal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      callGas('adminSaveBerita', state.token, {
        id: b.id,
        judul: byId('mb-judul').value,
        kategori: byId('mb-cat').value,
        tanggal: byId('mb-tgl').value,
        status: byId('mb-status').value,
        imageUrl: byId('mb-img').value,
        ringkasan: byId('mb-ringkasan').value,
        konten: byId('mb-editor').innerHTML
      }).then(function (res) {
        if (res && res.success) {
          closeAdmModal();
          toast('Berita berhasil disimpan.');
          loadBeritaList();
          loadDashboard();
        } else {
          toast((res && res.message) || 'Gagal menyimpan berita.', 'error');
        }
      });
    });
  }

  /* ====== 6. GALERI ====== */
  function loadGaleriList() {
    var selCat = byId('adm-galeri-filter-cat');
    if (selCat.options.length <= 1) {
      CATEGORIES.GALERI.forEach(function (c) {
        var o = document.createElement('option'); o.value = c; o.textContent = c; selCat.appendChild(o);
      });
    }

    callGas('adminGetGaleriList', state.token, state.galeriQuery).then(function (res) {
      if (!res || !res.success) return;
      var items = res.data.items || [];
      state.currentGaleriItems = items;
      byId('adm-galeri-grid').innerHTML = items.length > 0
        ? items.map(function (g) {
            return '<div class="card">' +
              '<div class="card-media"><img src="' + esc(g.imageUrl) + '" alt="' + esc(g.judul) + '"></div>' +
              '<div class="card-body" style="padding:14px;">' +
                '<span class="badge badge-emerald" style="align-self:flex-start;margin-bottom:6px;">' + esc(g.kategori) + '</span>' +
                '<strong style="font-size:0.9rem;margin-bottom:8px;">' + esc(g.judul) + '</strong>' +
                '<div style="display:flex;gap:6px;margin-top:auto;">' +
                  '<button type="button" class="btn btn-outline btn-sm" data-gal-edit="' + esc(g.id) + '">Edit</button>' +
                  '<button type="button" class="btn btn-danger btn-sm" data-gal-del="' + esc(g.id) + '" data-gal-title="' + esc(g.judul) + '">Hapus</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('')
        : '<div class="empty-state" style="grid-column:1/-1;">Belum ada foto di galeri.</div>';

      renderAdmPagination('adm-galeri-pagination', res.data.page, res.data.totalPages, 'data-adm-gal-page');
    });
  }

  function openGaleriModal(gItem) {
    var g = gItem || { id: '', judul: '', kategori: 'Kegiatan Sekolah', imageUrl: '', tanggal: new Date().toISOString().slice(0, 10), status: 'AKTIF', urutan: 1 };
    var catOpts = CATEGORIES.GALERI.map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === g.kategori ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');

    var html = '<form id="adm-gal-modal-form">' +
      '<div class="form-grid">' +
        '<div class="form-group full"><label class="form-label">Judul Foto</label><input type="text" id="mg-judul" class="form-control" value="' + esc(g.judul) + '" required></div>' +
        '<div class="form-group"><label class="form-label">Kategori</label><select id="mg-cat" class="form-control">' + catOpts + '</select></div>' +
        '<div class="form-group"><label class="form-label">Tanggal</label><input type="date" id="mg-tgl" class="form-control" value="' + esc(g.tanggal) + '"></div>' +
        '<div class="form-group"><label class="form-label">Urutan</label><input type="number" id="mg-urutan" class="form-control" value="' + esc(g.urutan) + '"></div>' +
        '<div class="form-group"><label class="form-label">Status</label><select id="mg-status" class="form-control"><option value="AKTIF"' + (g.status === 'AKTIF' ? ' selected' : '') + '>AKTIF</option><option value="NONAKTIF"' + (g.status === 'NONAKTIF' ? ' selected' : '') + '>NONAKTIF</option></select></div>' +
        '<div class="form-group full"><label class="form-label">Gambar (Upload ke Drive atau URL)</label><div style="display:flex;gap:8px;"><input type="url" id="mg-img" class="form-control" value="' + esc(g.imageUrl) + '" required><input type="file" id="mg-file" accept="image/jpeg,image/png,image/webp" class="hidden"><button type="button" class="btn btn-outline btn-sm" data-upload-trigger="mg-file" data-upload-target="mg-img" data-upload-folder="Galeri">Upload Foto</button></div></div>' +
      '</div>' +
      '<div style="margin-top:16px;display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary btn-sm">Simpan Foto Galeri</button></div>' +
    '</form>';
    openAdmModal(g.id ? 'Edit Foto Galeri' : 'Upload Foto Galeri', html);

    byId('adm-gal-modal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      callGas('adminSaveGaleri', state.token, {
        id: g.id,
        judul: byId('mg-judul').value,
        kategori: byId('mg-cat').value,
        tanggal: byId('mg-tgl').value,
        urutan: byId('mg-urutan').value,
        status: byId('mg-status').value,
        imageUrl: byId('mg-img').value
      }).then(function (res) {
        if (res && res.success) {
          closeAdmModal();
          toast('Galeri berhasil disimpan.');
          loadGaleriList();
          loadDashboard();
        } else {
          toast((res && res.message) || 'Gagal menyimpan galeri.', 'error');
        }
      });
    });
  }

  /* ====== 7. FASILITAS ====== */
  function loadFasilitasList() {
    callGas('adminGetFasilitasList', state.token).then(function (res) {
      if (!res || !res.success) return;
      state.fasilitasList = res.data || [];
      byId('adm-fasilitas-table-wrap').innerHTML = state.fasilitasList.length > 0
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Urutan</th><th>Nama Fasilitas</th><th>Kategori</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          state.fasilitasList.map(function (f) {
            return '<tr>' +
              '<td>' + esc(f.urutan) + '</td>' +
              '<td><strong>' + esc(f.nama) + '</strong></td>' +
              '<td>' + esc(f.kategori) + '</td>' +
              '<td><span class="badge ' + (f.status === 'AKTIF' ? 'badge-emerald' : 'badge-danger') + '">' + esc(f.status) + '</span></td>' +
              '<td style="white-space:nowrap;">' +
                '<button type="button" class="btn btn-outline btn-sm" data-fas-edit="' + esc(f.id) + '">Edit</button> ' +
                '<button type="button" class="btn btn-danger btn-sm" data-fas-del="' + esc(f.id) + '" data-fas-name="' + esc(f.nama) + '">Hapus</button>' +
              '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>'
        : '<div class="empty-state">Belum ada fasilitas ditambahkan.</div>';
    });
  }

  function openFasilitasModal(fItem) {
    var f = fItem || { id: '', nama: '', kategori: 'Ruang Kelas', deskripsi: '', imageUrl: '', status: 'AKTIF', urutan: 1 };
    var catOpts = CATEGORIES.FASILITAS.map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === f.kategori ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');

    var html = '<form id="adm-fas-modal-form">' +
      '<div class="form-grid">' +
        '<div class="form-group full"><label class="form-label">Nama Fasilitas</label><input type="text" id="mf-nama" class="form-control" value="' + esc(f.nama) + '" required></div>' +
        '<div class="form-group"><label class="form-label">Kategori</label><select id="mf-cat" class="form-control">' + catOpts + '</select></div>' +
        '<div class="form-group"><label class="form-label">Urutan</label><input type="number" id="mf-urutan" class="form-control" value="' + esc(f.urutan) + '"></div>' +
        '<div class="form-group"><label class="form-label">Status</label><select id="mf-status" class="form-control"><option value="AKTIF"' + (f.status === 'AKTIF' ? ' selected' : '') + '>AKTIF</option><option value="NONAKTIF"' + (f.status === 'NONAKTIF' ? ' selected' : '') + '>NONAKTIF</option></select></div>' +
        '<div class="form-group"><label class="form-label">Foto Fasilitas</label><div style="display:flex;gap:8px;"><input type="url" id="mf-img" class="form-control" value="' + esc(f.imageUrl) + '"><input type="file" id="mf-file" accept="image/jpeg,image/png,image/webp" class="hidden"><button type="button" class="btn btn-outline btn-sm" data-upload-trigger="mf-file" data-upload-target="mf-img" data-upload-folder="Fasilitas">Upload</button></div></div>' +
        '<div class="form-group full"><label class="form-label">Deskripsi</label><textarea id="mf-desc" class="form-control">' + esc(f.deskripsi) + '</textarea></div>' +
      '</div>' +
      '<div style="margin-top:16px;display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary btn-sm">Simpan Fasilitas</button></div>' +
    '</form>';
    openAdmModal(f.id ? 'Edit Fasilitas' : 'Tambah Fasilitas', html);

    byId('adm-fas-modal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      callGas('adminSaveFasilitas', state.token, {
        id: f.id,
        nama: byId('mf-nama').value,
        kategori: byId('mf-cat').value,
        urutan: byId('mf-urutan').value,
        status: byId('mf-status').value,
        imageUrl: byId('mf-img').value,
        deskripsi: byId('mf-desc').value
      }).then(function (res) {
        if (res && res.success) {
          closeAdmModal();
          toast('Fasilitas berhasil disimpan.');
          loadFasilitasList();
        } else {
          toast((res && res.message) || 'Gagal menyimpan fasilitas.', 'error');
        }
      });
    });
  }

  /* ====== 8. PESAN MASUK ====== */
  function loadPesanList() {
    callGas('adminGetPesanList', state.token, state.pesanQuery).then(function (res) {
      if (!res || !res.success) return;
      var items = res.data.items || [];
      state.currentPesanItems = items;
      byId('adm-pesan-table-wrap').innerHTML = items.length > 0
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Pengirim</th><th>Subjek &amp; Pesan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          items.map(function (m) {
            return '<tr>' +
              '<td style="white-space:nowrap;">' + esc(m.tanggal) + '</td>' +
              '<td><strong>' + esc(m.nama) + '</strong><br><small>' + esc(m.whatsapp || '') + ' ' + esc(m.email || '') + '</small></td>' +
              '<td><strong>' + esc(m.subjek) + '</strong><br>' + esc(m.pesan) + '</td>' +
              '<td><span class="badge ' + (m.status === 'BARU' ? 'badge-gold' : 'badge-emerald') + '">' + esc(m.status) + '</span></td>' +
              '<td style="white-space:nowrap;">' +
                (m.status === 'BARU' ? '<button type="button" class="btn btn-outline btn-sm" data-msg-read="' + esc(m.id) + '">Tandai Dibaca</button> ' : '') +
                '<button type="button" class="btn btn-danger btn-sm" data-msg-del="' + esc(m.id) + '">Hapus</button>' +
              '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>'
        : '<div class="empty-state">Belum ada pesan masuk.</div>';

      renderAdmPagination('adm-pesan-pagination', res.data.page, res.data.totalPages, 'data-adm-msg-page');
    });
  }

  /* ====== 9. PENGATURAN ====== */
  function loadSettings() {
    callGas('adminGetSettings', state.token).then(function (res) {
      if (!res || !res.success) return;
      state.settings = res.data || {};
      document.querySelectorAll('[data-set-key]').forEach(function (el) {
        var k = el.getAttribute('data-set-key');
        if (state.settings[k] !== undefined) el.value = state.settings[k];
      });
    });
  }

  /* ====== MODAL & PAGINATION HELPERS ====== */
  function openAdmModal(title, bodyHtml) {
    byId('adm-modal-title').textContent = title;
    byId('adm-modal-body').innerHTML = bodyHtml;
    byId('adm-modal').classList.remove('hidden');
    refreshIcons();
  }

  function closeAdmModal() {
    byId('adm-modal').classList.add('hidden');
    byId('adm-modal-body').innerHTML = '';
  }

  function renderAdmPagination(containerId, current, totalPages, attr) {
    var el = byId(containerId);
    if (!el) return;
    if (totalPages <= 1) { el.innerHTML = ''; return; }
    var out = [];
    for (var p = 1; p <= totalPages; p++) {
      out.push('<button type="button" class="btn btn-sm ' + (p === current ? 'btn-primary' : 'btn-outline') + '" ' + attr + '="' + p + '">' + p + '</button>');
    }
    el.innerHTML = out.join('');
  }

  /* ====== EVENT LISTENERS ====== */
  document.addEventListener('click', function (e) {
    var tabBtn = e.target.closest('[data-adm-tab]');
    if (tabBtn) {
      switchTab(tabBtn.getAttribute('data-adm-tab'));
      return;
    }

    var jumpBtn = e.target.closest('[data-adm-tab-jump]');
    if (jumpBtn) {
      switchTab(jumpBtn.getAttribute('data-adm-tab-jump'));
      return;
    }

    var upBtn = e.target.closest('[data-upload-trigger]');
    if (upBtn) {
      var fileInp = byId(upBtn.getAttribute('data-upload-trigger'));
      if (fileInp) {
        fileInp.setAttribute('data-target-input', upBtn.getAttribute('data-upload-target'));
        fileInp.setAttribute('data-target-folder', upBtn.getAttribute('data-upload-folder'));
        fileInp.click();
      }
      return;
    }

    var rteBtn = e.target.closest('[data-rte-cmd]');
    if (rteBtn) {
      var cmd = rteBtn.getAttribute('data-rte-cmd');
      var val = rteBtn.getAttribute('data-rte-val') || null;
      document.execCommand(cmd, false, val);
      return;
    }

    var ppdbDet = e.target.closest('[data-ppdb-detail]');
    if (ppdbDet) { openPpdbDetailModal(ppdbDet.getAttribute('data-ppdb-detail')); return; }

    var ppdbDel = e.target.closest('[data-ppdb-del]');
    if (ppdbDel) {
      var pId = ppdbDel.getAttribute('data-ppdb-del');
      var pName = ppdbDel.getAttribute('data-ppdb-name');
      confirmDialog('Hapus data pendaftar "' + pName + '" secara permanen?').then(function (ok) {
        if (!ok) return;
        callGas('adminDeletePpdb', state.token, pId).then(function (res) {
          if (res && res.success) { toast('Data pendaftar dihapus.'); loadPpdbList(); loadDashboard(); }
          else toast((res && res.message) || 'Gagal menghapus.', 'error');
        });
      });
      return;
    }

    var progEd = e.target.closest('[data-prog-edit]');
    if (progEd) {
      var item = state.programs.find(function (x) { return x.id === progEd.getAttribute('data-prog-edit'); });
      if (item) openProgramModal(item);
      return;
    }

    var progDel = e.target.closest('[data-prog-del]');
    if (progDel) {
      var prId = progDel.getAttribute('data-prog-del');
      confirmDialog('Hapus program keahlian "' + progDel.getAttribute('data-prog-name') + '"?').then(function (ok) {
        if (!ok) return;
        callGas('adminDeleteProgram', state.token, prId).then(function (res) {
          if (res && res.success) { toast('Program dihapus.'); loadPrograms(); }
          else toast((res && res.message) || 'Gagal menghapus.', 'error');
        });
      });
      return;
    }

    var brtEd = e.target.closest('[data-brt-edit]');
    if (brtEd) {
      var bItem = (state.currentBeritaItems || []).find(function (x) { return x.id === brtEd.getAttribute('data-brt-edit'); });
      if (bItem) openBeritaModal(bItem);
      return;
    }

    var brtDel = e.target.closest('[data-brt-del]');
    if (brtDel) {
      var bId = brtDel.getAttribute('data-brt-del');
      confirmDialog('Hapus berita "' + brtDel.getAttribute('data-brt-title') + '"?').then(function (ok) {
        if (!ok) return;
        callGas('adminDeleteBerita', state.token, bId).then(function (res) {
          if (res && res.success) { toast('Berita dihapus.'); loadBeritaList(); loadDashboard(); }
        });
      });
      return;
    }

    var galEd = e.target.closest('[data-gal-edit]');
    if (galEd) {
      var gItem = (state.currentGaleriItems || []).find(function (x) { return x.id === galEd.getAttribute('data-gal-edit'); });
      if (gItem) openGaleriModal(gItem);
      return;
    }

    var galDel = e.target.closest('[data-gal-del]');
    if (galDel) {
      var gId = galDel.getAttribute('data-gal-del');
      confirmDialog('Hapus foto "' + galDel.getAttribute('data-gal-title') + '" dari galeri?').then(function (ok) {
        if (!ok) return;
        callGas('adminDeleteGaleri', state.token, gId).then(function (res) {
          if (res && res.success) { toast('Foto galeri dihapus.'); loadGaleriList(); loadDashboard(); }
        });
      });
      return;
    }

    var fasEd = e.target.closest('[data-fas-edit]');
    if (fasEd) {
      var fItem = state.fasilitasList.find(function (x) { return x.id === fasEd.getAttribute('data-fas-edit'); });
      if (fItem) openFasilitasModal(fItem);
      return;
    }

    var fasDel = e.target.closest('[data-fas-del]');
    if (fasDel) {
      var fId = fasDel.getAttribute('data-fas-del');
      confirmDialog('Hapus fasilitas "' + fasDel.getAttribute('data-fas-name') + '"?').then(function (ok) {
        if (!ok) return;
        callGas('adminDeleteFasilitas', state.token, fId).then(function (res) {
          if (res && res.success) { toast('Fasilitas dihapus.'); loadFasilitasList(); }
        });
      });
      return;
    }

    var msgRead = e.target.closest('[data-msg-read]');
    if (msgRead) {
      callGas('adminMarkPesanRead', state.token, msgRead.getAttribute('data-msg-read')).then(function (res) {
        if (res && res.success) { toast('Pesan ditandai sudah dibaca.'); loadPesanList(); loadDashboard(); }
      });
      return;
    }

    var msgDel = e.target.closest('[data-msg-del]');
    if (msgDel) {
      var mId = msgDel.getAttribute('data-msg-del');
      confirmDialog('Hapus pesan ini?').then(function (ok) {
        if (!ok) return;
        callGas('adminDeletePesan', state.token, mId).then(function (res) {
          if (res && res.success) { toast('Pesan dihapus.'); loadPesanList(); loadDashboard(); }
        });
      });
      return;
    }

    var p1 = e.target.closest('[data-adm-ppdb-page]');
    if (p1) { state.ppdbQuery.page = parseInt(p1.getAttribute('data-adm-ppdb-page'), 10); loadPpdbList(); return; }
    var p2 = e.target.closest('[data-adm-brt-page]');
    if (p2) { state.beritaQuery.page = parseInt(p2.getAttribute('data-adm-brt-page'), 10); loadBeritaList(); return; }
    var p3 = e.target.closest('[data-adm-gal-page]');
    if (p3) { state.galeriQuery.page = parseInt(p3.getAttribute('data-adm-gal-page'), 10); loadGaleriList(); return; }
    var p4 = e.target.closest('[data-adm-msg-page]');
    if (p4) { state.pesanQuery.page = parseInt(p4.getAttribute('data-adm-msg-page'), 10); loadPesanList(); return; }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.type === 'file' && e.target.files && e.target.files[0]) {
      var tInput = e.target.getAttribute('data-target-input');
      var tFolder = e.target.getAttribute('data-target-folder');
      if (tInput && tFolder) {
        uploadFileToDrive(e.target.files[0], tFolder, tInput);
        e.target.value = '';
      }
    }
  });

  byId('adm-mobile-toggle').addEventListener('click', function () {
    byId('admin-sidebar').classList.toggle('open');
  });

  byId('adm-modal-close').addEventListener('click', closeAdmModal);
  byId('adm-refresh-btn').addEventListener('click', function () { switchTab(state.activeTab); toast('Data disinkronkan.'); });

  byId('adm-logout-btn').addEventListener('click', function () {
    callGas('logoutAdmin', state.token).finally(function () {
      sessionStorage.removeItem('srg_admin_token');
      window.location.reload();
    });
  });

  byId('adm-view-site-link').href = '/';

  // Filter buttons
  byId('adm-ppdb-filter-btn').addEventListener('click', function () {
    state.ppdbQuery.page = 1;
    state.ppdbQuery.search = byId('adm-ppdb-search').value.trim();
    state.ppdbQuery.program = byId('adm-ppdb-filter-prog').value;
    state.ppdbQuery.status = byId('adm-ppdb-filter-status').value;
    state.ppdbQuery.tanggalDari = byId('adm-ppdb-date-from').value;
    state.ppdbQuery.tanggalSampai = byId('adm-ppdb-date-to').value;
    loadPpdbList();
  });

  byId('adm-ppdb-csv-btn').addEventListener('click', function () {
    callGas('adminExportPpdbCsv', state.token, state.ppdbQuery).then(function (res) {
      if (res && res.success && res.data) {
        var blob = new Blob([res.data.csvContent], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = res.data.fileName;
        a.click();
        URL.revokeObjectURL(url);
        toast('File CSV pendaftar diunduh.');
      }
    });
  });

  byId('adm-ppdb-print-btn').addEventListener('click', function () { window.print(); });

  byId('adm-berita-filter-btn').addEventListener('click', function () {
    state.beritaQuery.page = 1;
    state.beritaQuery.search = byId('adm-berita-search').value.trim();
    state.beritaQuery.kategori = byId('adm-berita-filter-cat').value;
    state.beritaQuery.status = byId('adm-berita-filter-status').value;
    loadBeritaList();
  });

  byId('adm-galeri-filter-btn').addEventListener('click', function () {
    state.galeriQuery.page = 1;
    state.galeriQuery.search = byId('adm-galeri-search').value.trim();
    state.galeriQuery.kategori = byId('adm-galeri-filter-cat').value;
    loadGaleriList();
  });

  byId('adm-pesan-filter-btn').addEventListener('click', function () {
    state.pesanQuery.page = 1;
    state.pesanQuery.search = byId('adm-pesan-search').value.trim();
    state.pesanQuery.status = byId('adm-pesan-filter-status').value;
    loadPesanList();
  });

  // New modal triggers
  byId('adm-prog-new-btn').addEventListener('click', function () { openProgramModal(null); });
  byId('adm-berita-new-btn').addEventListener('click', function () { openBeritaModal(null); });
  byId('adm-galeri-new-btn').addEventListener('click', function () { openGaleriModal(null); });
  byId('adm-fasilitas-new-btn').addEventListener('click', function () { openFasilitasModal(null); });

  // Profil forms
  byId('adm-profil-sec-select').addEventListener('change', function () { fillProfilSecForm(this.value); });

  byId('adm-sambutan-form').addEventListener('submit', function (e) {
    e.preventDefault();
    callGas('adminSaveProfilSection', state.token, {
      section: 'sambutan',
      title: 'Sambutan Kepala Sekolah',
      namaKepalaSekolah: byId('adm-kepsek-nama').value,
      jabatan: byId('adm-kepsek-jabatan').value,
      imageUrl: byId('adm-kepsek-img').value,
      isiSambutan: byId('adm-kepsek-isi').value
    }).then(function (res) {
      if (res && res.success) { state.profilData = res.data; toast('Sambutan kepala sekolah disimpan.'); }
      else toast((res && res.message) || 'Gagal menyimpan.', 'error');
    });
  });

  byId('adm-profil-sec-form').addEventListener('submit', function (e) {
    e.preventDefault();
    callGas('adminSaveProfilSection', state.token, {
      section: byId('adm-profil-sec-select').value,
      title: byId('adm-profil-sec-title').value,
      imageUrl: byId('adm-profil-sec-img').value,
      content: byId('adm-profil-sec-content').value
    }).then(function (res) {
      if (res && res.success) { state.profilData = res.data; toast('Bagian profil disimpan.'); }
      else toast((res && res.message) || 'Gagal menyimpan.', 'error');
    });
  });

  byId('adm-keunggulan-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var titles = document.querySelectorAll('.adm-keu-judul');
    var icons = document.querySelectorAll('.adm-keu-icon');
    var descs = document.querySelectorAll('.adm-keu-desc');
    var items = [];
    for (var i = 0; i < titles.length; i++) {
      items.push({ judul: titles[i].value, icon: icons[i].value, deskripsi: descs[i].value });
    }
    callGas('adminSaveProfilSection', state.token, {
      section: 'keunggulan',
      title: 'Mengapa Memilih SMK Rifa Al Ghozali?',
      items: items
    }).then(function (res) {
      if (res && res.success) { state.profilData = res.data; toast('Keunggulan sekolah disimpan.'); }
      else toast((res && res.message) || 'Gagal menyimpan.', 'error');
    });
  });

  // Settings & Password forms
  byId('adm-settings-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = byId('adm-settings-save-btn');
    btn.disabled = true;
    var payload = {};
    document.querySelectorAll('[data-set-key]').forEach(function (el) {
      payload[el.getAttribute('data-set-key')] = el.value;
    });
    callGas('adminSaveSettings', state.token, payload).then(function (res) {
      btn.disabled = false;
      if (res && res.success) toast('Seluruh pengaturan website berhasil disimpan.');
      else toast((res && res.message) || 'Gagal menyimpan pengaturan.', 'error');
    }).catch(function (err) {
      btn.disabled = false;
      toast(err.message || 'Gagal menghubungi server.', 'error');
    });
  });

  byId('adm-password-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var oldP = byId('adm-old-pass').value;
    var newP = byId('adm-new-pass').value;
    var newP2 = byId('adm-new-pass2').value;
    if (newP !== newP2) {
      toast('Konfirmasi password baru tidak cocok.', 'warning');
      return;
    }
    callGas('adminChangePassword', state.token, oldP, newP).then(function (res) {
      if (res && res.success) {
        byId('adm-password-form').reset();
        toast('Password administrator berhasil diperbarui.');
      } else {
        toast((res && res.message) || 'Gagal memperbarui password.', 'error');
      }
    });
  });

  loadDashboard();

  }

  document.addEventListener('DOMContentLoaded', function () {
    refreshIcons();
    if (!window.SRG_API || !window.SRG_API.isConfigured()) {
      showLoginError('GAS_API_URL belum dikonfigurasi di js/config.js. Lihat PANDUAN_DEPLOY_VERCEL.md.');
    } else {
      window.SRG_API.get('bootstrap').then(function (res) {
        if (res && res.success && res.data && res.data.settings) {
          var s = res.data.settings;
          if (s.namaSekolah) {
            if (byId('login-school-name')) byId('login-school-name').textContent = s.namaSekolah;
            if (byId('adm-sidebar-school-name')) byId('adm-sidebar-school-name').textContent = s.namaSekolah;
          }
          if (s.logoUrl) {
            var li = byId('login-logo-img');
            var lf = byId('login-logo-fallback');
            if (li && lf) { li.src = s.logoUrl; li.classList.remove('hidden'); lf.classList.add('hidden'); }
            var si = byId('adm-sidebar-logo-img');
            var sf = byId('adm-sidebar-logo-fallback');
            if (si && sf) { si.src = s.logoUrl; si.classList.remove('hidden'); sf.classList.add('hidden'); }
          }
        }
      }).catch(function () {});
    }

    var form = byId('admin-login-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var u = byId('login-username').value.trim();
        var p = byId('login-password').value;
        if (!u || !p) { showLoginError('Username dan password wajib diisi.'); return; }
        var btn = byId('login-submit-btn');
        var orig = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span>Memverifikasi...</span>';
        byId('login-alert').classList.add('hidden');

        window.SRG_API.post('loginAdmin', { username: u, password: p }).then(function (res) {
          btn.disabled = false;
          btn.innerHTML = orig;
          refreshIcons();
          if (res && res.success && res.data && res.data.token) {
            sessionStorage.setItem(STORAGE_KEY, res.data.token);
            bootDashboard(res.data.token, res.data.username);
          } else {
            showLoginError((res && res.message) || 'Login gagal.');
          }
        }).catch(function (err) {
          btn.disabled = false;
          btn.innerHTML = orig;
          refreshIcons();
          showLoginError(err.message || 'Gagal terhubung ke server.');
        });
      });
    }

    var saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved && window.SRG_API && window.SRG_API.isConfigured()) {
      window.SRG_API.post('verifySession', {}, saved).then(function (res) {
        if (res && res.success && res.data && res.data.valid) {
          bootDashboard(saved, res.data.username);
        } else {
          sessionStorage.removeItem(STORAGE_KEY);
        }
      }).catch(function () {
        sessionStorage.removeItem(STORAGE_KEY);
      });
    }
  });
})();
