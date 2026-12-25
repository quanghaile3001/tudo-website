// TUDO EDU, trang public. Trang vẫn đọc và gửi form được khi JavaScript bị tắt.
(() => {
  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Menu điện thoại */
  const burger = $('.burger'), menu = $('#menu');
  if (burger && menu) {
    burger.hidden = false;
    const set = (open) => {
      burger.setAttribute('aria-expanded', open);
      menu.classList.toggle('open', open);
    };
    burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); burger.focus(); }
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.top')) set(false); });
    // Rời khỏi menu bằng phím Tab thì đóng lại, để menu không che phần đang chọn
    $('.top').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) set(false); });
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  }

  /* Danh sách khóa học trong menu: bấm Escape để đóng */
  const sub = $('.has-sub');
  if (sub) {
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !sub.matches(':hover, :focus-within')) return;
      const inside = sub.contains(document.activeElement);
      sub.classList.add('shut');
      if (inside) $('a', sub).focus();
    });
    sub.addEventListener('mouseleave', () => sub.classList.remove('shut'));
    sub.addEventListener('focusout', (e) => { if (!sub.contains(e.relatedTarget)) sub.classList.remove('shut'); });
  }

  /* Bảng thử thanh điệu */
  const tones = $('#tones');
  if (tones) {
    const line = $('#t-line'), synth = window.speechSynthesis;
    const zhVoice = () => synth && synth.getVoices().find((v) => /^zh[-_]?(CN|Hans)|^cmn/i.test(v.lang));
    if (synth) synth.getVoices(); // một số trình duyệt chỉ nạp giọng sau lần gọi đầu
    $$('button', tones).forEach((b) => b.addEventListener('click', () => {
      $$('button', tones).forEach((x) => x.setAttribute('aria-pressed', x === b));
      $('#t-char').textContent = b.dataset.c;
      $('#t-pinyin').textContent = b.dataset.p;
      $('#t-mean').textContent = b.dataset.m;
      $('#t-tip').textContent = b.dataset.t;
      $('#t-ghost').setAttribute('d', b.dataset.d);
      line.setAttribute('d', b.dataset.d);
      line.classList.remove('draw');
      line.getBoundingClientRect(); // buộc trình duyệt chạy lại hiệu ứng vẽ
      line.classList.add('draw');
      const voice = zhVoice();
      if (voice) {
        const u = new SpeechSynthesisUtterance(b.dataset.c);
        u.voice = voice; u.lang = voice.lang; u.rate = 0.7;
        synth.cancel(); synth.speak(u);
      }
    }));
  }

  /* Bản xuất ra file tĩnh không tự bỏ được lớp đã khai giảng và ưu đãi hết hạn, nên bỏ ngay trên trình duyệt, theo giờ Việt Nam */
  const today = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  $$('[data-until]').forEach((x) => { if (x.dataset.until < today) x.remove(); });
  $$('.classes').forEach((ul) => {
    if (ul.children.length) return;
    if (!ul.dataset.empty) { ul.closest('section').remove(); return; }
    const p = document.createElement('p'); p.className = 'lead-p'; p.textContent = ul.dataset.empty;
    ul.replaceWith(p); $('#filter')?.remove();
  });

  /* Lọc lịch khai giảng */
  const filter = $('#filter');
  if (filter) {
    filter.hidden = false;
    const items = $$('.classes li');
    const run = () => {
      const f = filter.elements.format?.value || '', s = filter.elements.shift?.value || '';
      let n = 0;
      items.forEach((li) => {
        const ok = (!f || li.dataset.format === f) && (!s || li.dataset.shift === s);
        li.hidden = !ok; n += ok;
      });
      $('.classes').hidden = !n;
      $('#filter-count').textContent = !f && !s ? '' : n ? `${n} lớp phù hợp` : 'Chưa có lớp phù hợp. Để lại số điện thoại, TUDO báo khi có lịch.';
    };
    filter.addEventListener('change', run);
    filter.addEventListener('submit', (e) => e.preventDefault());
    run();
  }

  /* Ghi nhớ nguồn quảng cáo trong phiên xem trang, để biết đăng ký đến từ chiến dịch nào */
  let utm = '';
  try {
    const p = new URLSearchParams(location.search);
    const found = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].filter((k) => p.get(k)).map((k) => `${k.slice(4)}=${p.get(k)}`);
    if (!found.length && p.get('fbclid')) found.push('source=facebook');
    if (found.length) sessionStorage.setItem('tudo_utm', found.join('; ').slice(0, 300));
    utm = sessionStorage.getItem('tudo_utm') || '';
  } catch { /* trình duyệt chặn sessionStorage thì bỏ qua */ }

  /* Bản tĩnh: tìm bài viết trong file danh sách, vì không có máy chủ để hỏi */
  const find = $('form[data-index]');
  if (find) {
    const fold = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
    const box = $('#bai-viet'), was = [...box.children];
    let list;
    const run = async (term) => {
      if (!term) { box.replaceChildren(...was); return; }
      const say = document.createElement('p'); say.className = 'found'; say.setAttribute('role', 'status');
      try { list ??= await (await fetch(find.dataset.index)).json(); } catch { say.textContent = 'Chưa tìm được. Bạn kiểm tra mạng rồi thử lại.'; box.replaceChildren(say); return; }
      const hit = list.filter((x) => x.text.includes(fold(term))), ul = document.createElement('ul');
      say.textContent = `${hit.length} bài có “${term}”. `;
      const back = document.createElement('a'); back.href = find.getAttribute('action'); back.textContent = 'Bỏ tìm kiếm'; say.append(back);
      ul.className = 'posts';
      hit.forEach((x) => {
        const li = document.createElement('li'), h = document.createElement('h3'), a = document.createElement('a'), d = document.createElement('p'), m = document.createElement('p');
        a.href = x.url; a.textContent = x.title; h.append(a); d.textContent = x.summary; m.className = 'post-meta'; m.textContent = x.date; li.append(m, h, d); ul.append(li);
      });
      box.replaceChildren(say, ul);
    };
    find.addEventListener('submit', (e) => { e.preventDefault(); run(find.elements.q.value.trim()); });
    const q = new URLSearchParams(location.search).get('q');
    if (q) { find.elements.q.value = q; run(q.trim()); }
  }

  /* Form đăng ký */
  $$('form.lead').forEach((form) => {
    const el = form.elements, btn = $('button[type=submit]', form), btnText = btn.textContent, opened = Date.now();
    if (utm && !el.utm.value) el.utm.value = utm;
    // Bấm "Giữ chỗ" ở một lớp thì chọn sẵn khóa đó (bản tĩnh không có máy chủ làm việc này)
    const want = form.dataset.endpoint && new URLSearchParams(location.search).get('khoa');
    if (want) {
      if (![...el.course.options].some((o) => o.text === want)) el.course.add(new Option(want.slice(0, 120)));
      [...el.course.options].forEach((o) => { if (o.text === want.slice(0, 120)) o.selected = true; });
    }
    const phone = (v) => {
      const d = v.replace(/\D/g, ''), vn = d.replace(/^(?:00)?840?(?=(?:[35789]\d{8}|2\d{9})$)/, '0');
      if (vn !== d || !/^[\s(]*(\+|00)/.test(v)) return vn;
      const x = d.replace(/^00/, '');
      return /^[35789]\d{8}$/.test(x) ? '0' + x : '+' + x;
    };
    const rules = {
      name: (i) => i.value.trim() ? '' : 'Bạn nhập họ tên để tư vấn viên tiện xưng hô.',
      phone: (i) => /^(?:0(?:[35789]\d{8}|2\d{9})|\+(?!84|0)\d{8,14})$/.test(phone(i.value)) ? '' : 'Số điện thoại chưa đúng. Ví dụ 0912 345 678; số nước ngoài thì thêm mã nước, như +886 912 345 678.',
      email: (i) => !i.value.trim() || /^\S+@\S+\.\S+$/.test(i.value.trim()) ? '' : 'Email chưa đúng dạng, ví dụ ten@gmail.com. Bạn cũng có thể để trống.',
      consent: (i) => i.checked ? '' : 'Cần bạn đồng ý thì TUDO mới được phép gọi tư vấn.',
    };
    const check = (k) => {
      const i = el[k], text = rules[k](i), box = i.closest('.f'), id = `loi-${k}`;
      let m = document.getElementById(id);
      if (!text) { m?.remove(); i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); return true; }
      if (!m) {
        m = document.createElement('span');
        m.className = 'err'; m.id = id;
        if (k === 'consent') box.append(m); else i.after(m);
      }
      m.textContent = text;
      i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', id);
      return false;
    };
    Object.keys(rules).forEach((k) => {
      el[k].addEventListener('change', () => check(k));
      el[k].addEventListener('input', () => { if (el[k].getAttribute('aria-invalid')) check(k); });
    });
    form.addEventListener('submit', (e) => {
      const bad = Object.keys(rules).filter((k) => !check(k));
      if (bad.length) {
        e.preventDefault();
        if (bad[0] === 'email') el.email.closest('details').open = true;
        el[bad[0]].focus();
        return;
      }
      btn.disabled = true; btn.textContent = 'Đang gửi';
      try { sessionStorage.setItem('tudo_sent', '1'); } catch { /* không đo được thì thôi */ }
      if (form.dataset.endpoint) { e.preventDefault(); send(); }
    });
    // Quay lại bằng nút Back thì mở khóa nút gửi
    const unlock = () => { btn.disabled = false; btn.textContent = btnText; };
    addEventListener('pageshow', unlock);

    /* Bản tĩnh gửi thẳng sang Google Sheet. Tên trường giống khi CMS gửi, để một Apps Script nhận được cả hai */
    const newUid = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    let uid = newUid(); // gửi lỗi rồi gửi lại thì giữ mã cũ, để Sheet không có hai dòng
    const send = async () => {
      const kind = $('input[name=format]:checked', form), mode = kind?.value ? kind.closest('label').textContent.trim() : '';
      const body = new URLSearchParams({
        fullName: el.name.value.trim(), phone: phone(el.phone.value), email: el.email.value.trim(), interest: el.course.value + (mode ? ` (${mode})` : ''),
        message: el.message.value.trim(), context: `website: ${el.page.value}`, utm: el.utm.value, uid, course: el.course.value, format: kind?.value || '',
        consent: '1', company: el.company.value, age: Math.round((Date.now() - opened) / 1000), js: '1',
      });
      try {
        const stop = new AbortController(); setTimeout(() => stop.abort(), 25000);
        const r = await fetch(form.dataset.endpoint, { method: 'POST', body, signal: stop.signal }), text = await r.text();
        // Google trả trang HTML khi script lỗi, kể cả lúc mã trạng thái là 200
        if (!r.ok || /^\s*<(!doctype|html)/i.test(text) || /"ok"\s*:\s*false/.test(text)) throw new Error(text.slice(0, 200));
        uid = newUid(); // bấm Back rồi đăng ký cho người khác là một đăng ký mới
        location.href = form.dataset.thanks;
      } catch {
        unlock();
        let m = $('.form-err', form);
        if (!m) { m = document.createElement('p'); m.className = 'form-err'; m.setAttribute('role', 'alert'); form.prepend(m); }
        const tel = $('.dock a[href^="tel:"]') || $('a[href^="tel:"]'), a = tel.cloneNode(false);
        a.removeAttribute('class'); a.textContent = $('.bar-tel')?.textContent.trim() || 'hotline';
        m.replaceChildren('Chưa gửi được đăng ký. Bạn thử lại, hoặc gọi ', a, ' để TUDO tư vấn ngay.');
        m.scrollIntoView({ block: 'center' });
      }
    };
  });
  $('.form-err')?.scrollIntoView({ block: 'center' });
})();
