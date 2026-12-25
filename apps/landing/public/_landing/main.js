(() => {
  const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.documentElement
  let lang = 'ar'; const say = (pair) => pair[lang === 'en' ? 1 : 0]
  const money = (n) => (lang === 'en' ? `${n.toLocaleString('en')} IQD` : `${n.toLocaleString('en')} د.ع`)
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e }
  const svg = (box, inner) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', box); e.setAttribute('aria-hidden', 'true'); e.innerHTML = inner; return e }
  const bars = (seed, width = 190) => { let x = 0, n = seed, s = ''; while (x < width) { n = (n * 16807) % 2147483647; const w = 1 + n % 3, g = 1 + (n >> 5) % 3; s += `<path d="M${x} 0h${w}v40h-${w}z"/>`; x += w + g } const e = svg(`0 0 ${x} 40`, s); e.setAttribute('preserveAspectRatio', 'none'); return e }

  /* ---- the till ---- */
  const LOOK = { pulse: ['#f0ece4', '#ffffff', '#161616', '#625d55', '#ddd7cc', '#ff4f0d', '#161616', '14px'], olive: ['#f8f2e4', '#fffaf0', '#1f3a2d', '#59654f', '#ddd3b8', '#234d38', '#fffaf0', '7px'], orbit: ['#1e2128', '#16181e', '#f5f6f3', '#b0b5bf', '#363b47', '#c6fb50', '#14161b', '10px'], neon: ['#130d30', '#1b143c', '#f2f3ff', '#b4b2d8', '#3d3470', '#3fe9d2', '#06131b', '10px'], glass: ['#dfe4fb', '#f9f9ff', '#15204a', '#39436b', '#c3c9ea', '#4144b9', '#ffffff', '18px'] }
  // name, shop, look, what the till adds for this trade, goods [ar, en, price, what the receipt says about it], drawings
  const TRADES = [
    { name: ['مطعم', 'Restaurant'], shop: ['مطعم دجلة', 'Tigris Kitchen'], look: 'glass', tool: ['طاولة 4، والمطبخ يرى الطلب', 'Table 4, and the kitchen sees it'], head: ['طاولة 4', 'Table 4'], goods: [['كباب عراقي', 'Iraqi kebab', 12000, ['+ خبز تنور، بدون بصل', '+ tandoor bread, no onion']], ['قوزي على تمن', 'Lamb quzi with rice', 22000, ['', '']], ['حمص بطحينة', 'Hummus', 4000, ['زيت زيتون إضافي', 'Extra olive oil']]], art: ['M130 40a85 85 0 100 170 85 85 0 000-170zm0 26a59 59 0 110 118 59 59 0 010-118z', 'M50 125h160a80 80 0 01-160 0zM74 108a56 50 0 01112 0z', 'M60 150h140l-18 46H78zM80 140a50 34 0 01100 0z'] },
    { name: ['مقهى', 'Cafe'], shop: ['مقهى الشابندر الصغير', 'Little Corner Cafe'], look: 'olive', tool: ['إضافات بأسعارها', 'Add-ons with their prices'], head: ['سفري', 'Takeaway'], goods: [['لاتيه', 'Latte', 5000, ['حليب شوفان', 'Oat milk']], ['موكا مثلجة', 'Iced mocha', 5500, ['سكر قليل', 'Less sugar']], ['كيك التمر', 'Date cake', 5000, ['', '']]], art: ['M70 80h100v70a50 50 0 01-100 0zM170 92h16a24 24 0 010 48h-16v-16h14a9 9 0 000-17h-14zM60 206h130v12H60z', 'M84 60h92l-14 156H98zM122 26h12v34h-12z', 'M60 120h140v80H60zM60 108l70-40 70 40z'] },
    { name: ['ملابس', 'Clothing'], shop: ['دار النخيل', 'Palm House'], look: 'pulse', tool: ['جدول المقاسات والألوان', 'A grid of sizes and colours'], goods: [['قميص كتان واسع', 'Loose linen shirt', 35000, ['أسود / L', 'Black / L']], ['فستان طويل بأكمام', 'Long-sleeved dress', 55000, ['برتقالي / M', 'Orange / M']], ['معطف صوف خفيف', 'Light wool coat', 120000, ['رمادي / XL', 'Grey / XL']]], art: ['M70 60l35-18c10 14 40 14 50 0l35 18 22 42-28 14-9-14v98H85v-98l-9 14-28-14z', 'M100 40h60l-6 46 40 124H66l40-124z', 'M80 46l32-10 18 26 18-26 32 10 18 150h-32V210h-72v-14H62z'] },
    { name: ['موبايلات', 'Phones'], shop: ['نقطة تقنية', 'Tech Point'], look: 'neon', tool: ['رقم الجهاز والضمان على الوصل', 'IMEI and warranty on the receipt'], goods: [['هاتف 256 غيغابايت', 'Phone, 256 GB', 890000, ['رقم الجهاز 356938035643809، ضمان سنة', 'IMEI 356938035643809, 1-year warranty']], ['سماعة عازلة للضوضاء', 'Noise-cancelling headphones', 119000, ['ضمان 6 أشهر', '6-month warranty']], ['شاحن سريع 65 واط', '65 W fast charger', 32000, ['', '']]], art: ['M90 34h80a12 12 0 0112 12v158a12 12 0 01-12 12H90a12 12 0 01-12-12V46a12 12 0 0112-12zm4 18v132h72V52z', 'M50 140a80 80 0 01160 0v62h-36v-58h18a62 62 0 00-124 0h18v58H50z', 'M88 80h84v100a20 20 0 01-20 20h-44a20 20 0 01-20-20zM104 44h12v36h-12zM144 44h12v36h-12z'] },
    { name: ['مكياج', 'Cosmetics'], shop: ['ورد جوري', 'Damask Rose'], look: 'glass', tool: ['تنبيه قبل انتهاء الصلاحية', 'A warning before goods expire'], goods: [['أحمر شفاه مخملي', 'Velvet lipstick', 18000, ['درجة 12', 'Shade 12']], ['سيروم ماء الورد', 'Rose water serum', 26000, ['30 مل', '30 ml']], ['عطر العنبر', 'Amber perfume', 75000, ['50 مل', '50 ml']]], art: ['M108 110h44v100h-44zM114 60l32-18v68h-32z', 'M104 90h52v120h-52zM118 60h24v30h-24zM112 48h36v12h-36z', 'M84 100h92v108H84zM114 66h32v34h-32zM106 48h48v18h-48z'] },
    { name: ['إكسسوارات', 'Accessories'], shop: ['صائغ الكاظمية', 'Kadhimiya Jeweller'], look: 'olive', tool: ['مدة الضمان على الوصل', 'The warranty on the receipt'], goods: [['خاتم عقيق', 'Agate ring', 45000, ['مقاس 18', 'Size 18']], ['ساعة جلد بني', 'Brown leather watch', 79000, ['ضمان سنة', '1-year warranty']], ['قلادة هلال', 'Crescent necklace', 38000, ['', '']]], art: ['M130 84a62 62 0 100 124 62 62 0 000-124zm0 20a42 42 0 110 84 42 42 0 010-84zM112 52h36l12 20-30 22-30-22z', 'M106 30h48v44h-48zM106 176h48v44h-48zM130 72a53 53 0 100 106 53 53 0 000-106zm-4 22h9v36h26v9h-35z', 'M60 40c0 80 30 118 62 124v18a22 22 0 1016 0v-18c32-6 62-44 62-124h-12c0 72-28 108-58 112-30-4-58-40-58-112z'] },
    { name: ['نشاط عام', 'General shop'], shop: ['سوق الحي', 'Corner Market'], look: 'orbit', tool: ['بيع سريع بالباركود', 'Fast selling by barcode'], goods: [['طقم أكواب', 'Set of cups', 18000, ['', '']], ['سلة منسوجة', 'Woven basket', 19000, ['', '']], ['دفتر ملاحظات', 'Notebook', 5000, ['', '']]], art: ['M62 90h136l-14 122H76zM96 90a34 40 0 0168 0h-14a20 26 0 00-40 0z', 'M56 110h148l-20 96H76zM56 96h148v14H56z', 'M80 40h104v176H80zM66 60h10v14H66zM66 100h10v14H66zM66 140h10v14H66zM66 180h10v14H66z'] },
  ]
  let trade = TRADES[0], bill = [], number = 1041, timers = [], shown = null
  const later = (fn, ms) => timers.push(setTimeout(fn, ms)), stop = () => { timers.forEach(clearTimeout); timers = [] }
  const total = (b) => b.reduce((s, l) => s + trade.goods[l.i][2] * l.n, 0)
  function lines() {
    $('lines').replaceChildren(...bill.map((l) => { const g = trade.goods[l.i], li = make('li'); li.append(make('span', l.n > 1 ? `${say(g)} × ${l.n}` : say(g)), make('b', money(g[2] * l.n))); if (say(g[3])) li.append(make('small', say(g[3]))); return li }))
    $('empty').hidden = bill.length > 0; $('charge').disabled = !bill.length; $('charge').textContent = bill.length ? `${say(['تحصيل', 'Charge'])} ${money(total(bill))}` : say(['تحصيل', 'Charge'])
  }
  function add(i) {
    const b = $('goods').children[i]; b.classList.remove('scan'); void b.offsetWidth; b.classList.add('scan')
    later(() => { const l = bill.find((x) => x.i === i); if (l) l.n++; else bill.push({ i, n: 1 }); lines() }, still ? 0 : 300)
  }
  function receipt(sale) {
    const p = $('paper'), row = (a, b, cls) => { const r = make('div', undefined, `r ${cls ?? ''}`); r.append(make('span', a), make('b', b)); return r }, hr = () => make('hr'), sum = total(sale.bill), note = sum % 25000 ? Math.ceil(sum / 25000) * 25000 : sum
    const code = bars(sale.no * 7919), logo = svg('45.7 36.2 311.9 126', '<use href="#logo"/>'); logo.setAttribute('class', 'l')
    p.replaceChildren(make('h4', say(trade.shop), 'c'), row(say([`فاتورة ${sale.no}`, `Bill ${sale.no}`]), trade.head ? say(trade.head) : ''), hr())
    for (const l of sale.bill) { const g = trade.goods[l.i]; p.append(row(l.n > 1 ? `${say(g)} ×${l.n}` : say(g), money(g[2] * l.n))); if (say(g[3])) p.append(make('small', say(g[3]))) }
    p.append(hr(), row(say(['المجموع', 'Total']), money(sum), 't'), row(say(['نقد مستلم', 'Cash received']), money(note)), row(say(['الباقي', 'Change']), money(note - sum)), code, make('div', say(['نتشرف بزيارتكم', 'Thank you for your visit']), 'c'), logo)
  }
  function charge() {
    if (!bill.length) return; shown = { no: ++number, bill: bill.map((l) => ({ ...l })) }; const p = $('paper'); p.classList.remove('out'); void p.offsetWidth
    receipt(shown); requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('out'))); bill = []; lines()
  }
  function draw() {
    const l = LOOK[trade.look], s = $('bench').style; ['g', 's', 'i', 'm', 'l', 'a', 'o', 'rad'].forEach((k, i) => s.setProperty(`--${k}`, l[i]))
    $('shop').textContent = say(trade.shop); $('tool').textContent = say(trade.tool)
    $('goods').replaceChildren(...trade.goods.map((g, i) => { const b = make('button'), tint = [[l[4], l[2]], [l[5], l[6]], [l[0], l[5]]][i]; b.type = 'button'; b.append(svg('0 0 260 290', `<path fill="${tint[0]}" d="M0 0h260v290H0z"/><path fill="${tint[1]}" fill-rule="evenodd" transform="translate(26 41) scale(.8)" d="${trade.art[i]}"/>`), make('em', say(g)), make('span', money(g[2]))); b.onclick = () => { if (auto) { stop(); auto = false } add(i) }; return b }))
    all('#trades button').forEach((b, i) => b.setAttribute('aria-pressed', String(TRADES[i] === trade))); lines(); if (shown) receipt(shown)
  }
  let auto = false
  function play() { stop(); auto = true; bill = []; lines(); if (still) { bill = [{ i: 0, n: 1 }, { i: 1, n: 1 }]; return charge() } later(() => { add(0); later(() => { add(1); later(() => { charge(); auto = false }, 1300) }, 800) }, 500) }
  function pickTrade(t) { trade = t; shown = null; $('paper').classList.remove('out'); draw(); play() }
  $('charge').onclick = () => { stop(); auto = false; charge() }

  /* ---- the five looks ---- */
  const LOOKS = [
    { key: 'pulse', kind: 'fashion', name: ['نبض', 'Pulse'], line: ['أبيض وأسود وزر برتقالي. واضح وسريع.', 'White, black and an orange button. Clear and quick.'], c: ['#f0ece4', '#161616', '#ff4f0d'] },
    { key: 'olive', kind: 'cafe', name: ['زيتون', 'Olive'], line: ['أخضر زيتوني على عاجي بخط نسخي. هادئ ودافئ.', 'Deep olive on ivory with a Naskh typeface. Calm and warm.'], c: ['#dfe3cb', '#1f3a2d', '#234d38'] },
    { key: 'orbit', kind: 'general', name: ['مدار', 'Orbit'], line: ['رمادي داكن مع ليموني مضيء. مريح في الدوام الطويل.', 'Dark grey with bright lime. Easy on the eyes through a long shift.'], c: ['#2b2f39', '#f5f6f3', '#c6fb50'] },
    { key: 'neon', kind: 'technology', name: ['نيون', 'Neon'], line: ['ليلي بخطوط مضيئة. يناسب محلات الأجهزة.', 'Night colours with lit lines. Made for gadget shops.'], c: ['#1a0f3d', '#f2f3ff', '#3fe9d2'] },
    { key: 'glass', kind: 'cosmetics', name: ['زجاج', 'Glass'], line: ['ألوان ناعمة وسطوح شفافة. خفيف على العين.', 'Soft colours and clear surfaces. Light on the eye.'], c: ['#cddcfa', '#15204a', '#4144b9'] },
  ]
  let look = null, turn = 0
  const shot = (l, size) => `_landing/shots/${l.key}-${size}.webp`
  function words(l) { $('lookline').textContent = say(l.line); all('#names button').forEach((b, i) => { b.textContent = say(LOOKS[i].name); b.setAttribute('aria-pressed', String(LOOKS[i] === l)) }) }
  const hide = () => { all('.next').forEach((n) => { n.style.clipPath = '' }); $('stage').querySelector('.beam').style.opacity = '0' }
  async function wear(l) {
    if (l === look) return; const first = !look, mine = ++turn; look = l; words(l); $('live').href = `/preview/sanad-${l.key}.${l.kind}`
    const s = $('looks').style; ['g', 'i', 'a'].forEach((k, i) => s.setProperty(`--${k}`, l.c[i]))
    const stage = $('stage'), pairs = [['desk', 'desk2'], ['phone', 'phone2']]; hide()
    if (first || still) return pairs.forEach(([a]) => { $(a).src = shot(l, a) })
    for (const [a, b] of pairs) { $(b).loading = 'eager'; $(b).src = shot(l, a) }
    await Promise.all(pairs.map(([, b]) => $(b).decode().catch(() => 0))); if (mine !== turn) return
    // one line of light crosses both screens, and each shows the new look exactly as far as the line has reached
    const beam = stage.querySelector('.beam'), area = stage.getBoundingClientRect(), rtl = document.dir === 'rtl', nexts = pairs.map(([, n]) => [$(n), $(n).parentElement]), start = performance.now()
    const cross = (now) => {
      if (mine !== turn) return; const t = Math.min(Math.max((now - start) / 1000, 0), 1), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, done = 1.04 * e, x = area.width * (rtl ? 1.02 - done : done - .02)
      beam.style.left = `${x}px`; beam.style.opacity = String(Math.min(t * 12, (1 - t) * 12, 1))
      for (const [img, frame] of nexts) { const from = frame.offsetLeft + frame.clientLeft, at = Math.min(Math.max((x - from) / frame.clientWidth, 0), 1); img.style.clipPath = rtl ? `inset(0 0 0 ${at * 100}%)` : `inset(0 ${(1 - at) * 100}% 0 0)` }
      if (t < 1) return requestAnimationFrame(cross)
      pairs.forEach(([a]) => { $(a).src = shot(l, a) }); Promise.all(pairs.map(([a]) => $(a).decode().catch(() => 0))).then(() => { if (mine === turn) hide() })
    }
    requestAnimationFrame(cross)
  }
  $('names').append(...LOOKS.map((l) => { const b = make('button', l.name[0]); b.type = 'button'; b.onclick = () => { clearInterval(cycle); wear(l) }; return b }))
  let cycle = 0
  if (!still && matchMedia('(hover:hover)').matches) $('stage').addEventListener('pointermove', (e) => { const r = e.currentTarget.getBoundingClientRect(), s = e.currentTarget.style; s.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 9}deg`); s.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 6}deg`) })
  $('stage').addEventListener('pointerleave', (e) => { e.currentTarget.style.setProperty('--ry', '0deg'); e.currentTarget.style.setProperty('--rx', '0deg') })
  let x0 = null; $('stage').addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX }, { passive: true })
  $('stage').addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) < 45) return; clearInterval(cycle); const dir = (dx > 0) === (document.dir === 'rtl') ? 1 : -1; wear(LOOKS[(LOOKS.indexOf(look) + dir + LOOKS.length) % LOOKS.length]) }, { passive: true })

  /* ---- labels, road, doors ---- */
  all('#labels li').forEach((li, i) => { li.append(bars(6291041 + i * 5003, li.classList.contains('wide') ? 420 : 190)); if (!still) li.classList.add('off') })
  const watch = (el, fn, at = .3, once = true) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting || !once) fn(e.isIntersecting); if (e.isIntersecting && once) o.disconnect() }, { threshold: at }); o.observe(el) }
  all('#labels li').forEach((li, i) => watch(li, () => setTimeout(() => li.classList.remove('off'), (i % 4) * 90), .15))
  watch($('bench'), play, .35); watch($('stage'), () => { if (still) return; let i = 0; cycle = setInterval(() => { if (++i > 4) { clearInterval(cycle); return wear(LOOKS[0]) } wear(LOOKS[i]) }, 3200) }, .4)
  watch($('doors'), () => setTimeout(() => $('doors').classList.add('open'), 250), .45)
  const steps = [...$('road').children]
  const scroll = () => {
    root.querySelector('.top').classList.toggle('on', scrollY > innerHeight * .5); root.querySelector('.dock').classList.toggle('on', scrollY > innerHeight * .7 && $('doors').getBoundingClientRect().top > innerHeight * .75)
    const r = $('road').getBoundingClientRect(), tall = r.height > innerHeight * .75, p = still ? 1 : Math.min(Math.max(tall ? (innerHeight * .6 - r.top) / r.height : (innerHeight * .88 - r.top) / (innerHeight * .62), 0), 1)
    $('road').style.setProperty('--p', p.toFixed(3)); steps.forEach((li, i) => li.classList.toggle('on', p >= (tall ? li.offsetTop / r.height - .02 : i / 4 - .06)))
  }
  let due = 0; addEventListener('scroll', () => { due ||= requestAnimationFrame(() => { due = 0; scroll() }) }, { passive: true }); addEventListener('resize', scroll)

  /* ---- language ---- */
  const texts = all('[data-en]').map((e) => [e, e.textContent, e.dataset.en]), names = all('[data-en-label]').map((e) => [e, e.getAttribute('aria-label'), e.dataset.enLabel]), title = document.title
  function speak(to) {
    lang = to; root.lang = to; root.dir = document.dir = to === 'en' ? 'ltr' : 'rtl'; document.title = to === 'en' ? 'Sanad: till, stock and online store for shops in Iraq' : title
    texts.forEach(([e, ar, en]) => { e.textContent = to === 'en' ? en : ar }); names.forEach(([e, ar, en]) => e.setAttribute('aria-label', to === 'en' ? en : ar))
    $('lang').textContent = to === 'en' ? 'عربي' : 'English'; $('lang').lang = to === 'en' ? 'ar' : 'en'; all('#trades button').forEach((b, i) => { b.textContent = say(TRADES[i].name) }); draw(); if (look) words(look); scroll()
  }
  $('trades').append(...TRADES.map((t) => { const b = make('button'); b.type = 'button'; b.onclick = () => { pickTrade(t); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }) }; return b }))
  $('lang').onclick = () => { const to = lang === 'en' ? 'ar' : 'en'; speak(to); try { localStorage.setItem('lang', to) } catch { /* private window */ } }
  let kept = 'ar'; try { kept = localStorage.getItem('lang') ?? 'ar' } catch { /* private window */ }

  /* ---- install ---- */
  const agent = navigator.userAgent, os = /iPhone|iPad|iPod/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(agent) ? 'android' : 'desktop'
  document.querySelector(`[data-os=${os}]`).classList.add('mine')
  let ask = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e })
  all('[data-install]').forEach((b) => { b.onclick = async () => {
    if (ask) { const mine = ask; ask = null; await mine.prompt(); return }
    $('install').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); $('said').textContent = document.querySelector('.mine p').textContent } })
  addEventListener('appinstalled', () => { $('said').textContent = say(['تم التثبيت. ستجد سند على شاشتك.', 'Installed. You will find Sanad on your screen.']) })
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone) root.classList.add('app')
  if (!$('whatsapp').getAttribute('href').startsWith('https://')) $('whatsapp').remove()
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => 0)

  speak(kept === 'en' ? 'en' : 'ar'); wear(LOOKS[0])
})()
