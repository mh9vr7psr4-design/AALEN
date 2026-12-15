/* Public contact, pricing and studio notes. No external service is required. */
(() => {
  'use strict';
  const root = document.getElementById('contact');
  if (!root) return;

  // Each editable leaf has a stable key. Copy actions read the rendered value.
  const edit = (id, text) => `<span data-edit="contact-${id}">${text}</span>`;
  const sign = '<span class="contact-sign" aria-hidden="true"></span>';
  const notes = (id, items) => `<ul class="contact-notes">${items.map((line, i) =>
    `<li>${edit(id + '-' + i, line)}</li>`).join('')}</ul>`;
  const offer = (key, title, prices, facts, lines) => `
    <details class="contact-offer">
      <summary>
        <span class="contact-offer-title">${edit(key, title)}</span>
        <span class="contact-prices">${prices.map((v, i) => edit(key + '-price-' + i, v)).join('')}</span>
        <span class="contact-facts">${edit(key + '-facts', facts)}</span>
        ${sign}
      </summary>
      ${notes(key + '-item', lines)}
    </details>`;
  const copyRow = (key, label, value) => `
    <div class="contact-row">
      ${label ? `<span class="contact-network">${label}</span>` : ''}
      <span class="contact-selectable">${value ? edit(key, value) : ''}</span>
      <button type="button" class="contact-copy" aria-label="复制${label || '咨询内容'}">复制</button>
    </div>`;

  root.innerHTML = `
    <div class="contact-layout">
      <div class="contact-column" id="about">
        <div class="contact-portrait">
          <img data-contact-src="assets/img/alan.webp" alt="摄影师阿兰手持相机" decoding="async" loading="lazy">
          <div class="contact-profile">
            <h2>${edit('name', '阿兰')}</h2>
            <p>${edit('city', '南京 · 独立摄影师')}</p>
            <button class="contact-letter-button" type="button" aria-expanded="false" aria-controls="contact-letter">
              摄影师来信 ${sign}
            </button>
          </div>
        </div>
        <div id="contact-letter" class="contact-letter" hidden>
          <p>${edit('letter-1', '你好，我是阿兰，05 年生。\n本科就读于南京工程学院动画专业。')}</p>
          <p>${edit('letter-2', '我喜欢捕捉自然的光影与故事的画面，\n也乐于改造素人，发现他们不同的状态。')}</p>
          <p>${edit('letter-4', '欢迎带着一个模糊的想法来找我。\n我们可以从一首歌，一段文案，一部电影，\n或某个你想记住的瞬间开始。')}</p>
          <button class="contact-audio" type="button" aria-pressed="false">播放音乐</button>
        </div>
        <div class="contact-social">
          ${copyRow('wechat', '微信号', 'Sheyingshisiyan')}
          ${copyRow('douyin', '抖音名称', '摄影师阿兰')}
        </div>
        <p class="contact-response">${edit('response', '工作日 12 小时内回复')}</p>
        <div class="contact-inquiry" hidden>${copyRow('chosen', '', '')}</div>
        <details class="contact-message">
          <summary>预约咨询 ${sign}</summary>
          ${copyRow('ask-dates', '', '阿兰你好，请问最近有哪些档期？')}
          ${copyRow('ask-style', '', '阿兰你好，我有一个初步的想法，想和你聊聊拍摄风格、地点和费用。')}
          ${copyRow('ask-brief', '', '阿兰你好，我想在【日期】到【地点】拍一组【主题】写真，预算约【金额】，请问有档期吗？')}
        </details>
      </div>
      <div class="contact-column" id="service-intro">
        <h2>${edit('service', '拍摄服务')}</h2>
        ${offer('light', '纯粹光影', ['室内外 ¥699'], '1.5–2 小时 · 6 张精修 · 30+ 张有效底片', [
          '室内或外景拍摄，全程沟通引导。',
          '有效底片至少 30 张，全部交付。'
        ])}
        ${offer('creative', '轻度创意', ['室内 ¥999', '外景 ¥1199'], '2 小时 · 9 张精修 · 80+ 张有效底片', [
          '简版策划 PPT，含妆容、穿搭与地点建议。妆造另计，也可自备。',
          '拍摄全程沟通引导。摄影师选片，精修含调色与美颜。',
          '有效底片至少 80 张，全部交付。'
        ])}
        ${offer('custom', '深度定制', ['室内 ¥1899', '外景 ¥2099'], '3–4 小时 · 12 张精修 · 150+ 张有效底片', [
          '资深化妆师定制妆发，完整定制策划 PPT，含妆容、穿搭与地点建议。',
          '如拍摄主题需要助理协助，套餐已包含助理费用。',
          '拍摄全程沟通引导。摄影师选片，精修含调色与美颜。',
          '有效底片至少 150 张，全部交付。所有成片 1 个月内接受 1 次调整。'
        ])}
        ${offer('project', '项目拍摄', ['面议'], '商业 · 婚礼 · 活动 · 长期项目', [
          '请提供项目简介、参考图、日期和预算。报价综合考虑拍摄日期、时长、地点、后期与使用范围。',
          '按项目需求确定拍摄时长、人员和设备配置，单独确认成片数量、底片交付与精修标准。'
        ])}
        <details class="contact-addons">
          <summary>${edit('extras', '增值服务与妆造')}${sign}</summary>
          <div class="contact-breakdown">
            ${[['两天内交片', '¥300'], ['增加后期精修', '¥50 / 张'], ['第三视角拍摄花絮', '¥200'], ['双人或夜间拍摄', '加收 ¥400']].map(([item, fee], i) =>
              `<p>${edit('extra-' + i, item)}${edit('fee-' + i, fee)}</p>`).join('')}
          </div>
          <p class="contact-small-print">${edit('makeup', '轻度创意拍摄不含妆造，可另选化妆老师根据脸型与五官设计妆容，单独收费 ¥188 / 位，也可以自备妆造。深度定制已含妆容与发型。暂不接三人及以上拍摄。')}</p>
          <div class="contact-makeup">
            <img data-contact-src="assets/img/makeup-01.webp" width="640" height="480" alt="化妆师妆造示例一" loading="lazy" decoding="async">
            <img data-contact-src="assets/img/makeup-02.webp" width="640" height="480" alt="化妆师妆造示例二" loading="lazy" decoding="async">
          </div>
        </details>
        <details id="booking">
          <summary>${edit('terms', '预约与交付')}${sign}</summary>
          ${notes('booking', [
            '建议提前 10 天预约。确认日期后支付 30% 定金，定金不退。',
            '两天内临时约拍属于加急，各服务价格乘以二。二次约拍优惠 ¥100。',
            '服装和场地需自备自费，我会提前协助判断颜色、款式、配饰与整体氛围。',
            '常规返图为 14 个工作日。车马费、道具费与场地费由客人承担。',
            '咨询档期 → 定金留档 → 沟通策划 → 拍摄 → 付尾款 → 交付成片。',
            '作品可用于摄影师宣传。如需保密，版权费为拍摄费用的 30%。'
          ])}
        </details>
      </div>
    </div>
    <footer class="contact-foot">
      <button type="button" class="contact-replay">重映开场</button>
      <a href="#top">返回顶部 ↑</a>
    </footer>
    <span class="contact-status" role="status" aria-live="polite" aria-atomic="true"></span>`;

  const find = selector => root.querySelector(selector);
  const showImage = img => { if (!img.getAttribute('src')) img.src = img.dataset.contactSrc; };
  const portrait = find('.contact-portrait img');
  if (window.IntersectionObserver) {
    const preparing = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        showImage(portrait);
        preparing.disconnect();
      }
    }, { rootMargin: '320px 0px' });
    preparing.observe(portrait);
  } else showImage(portrait);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep the native panel visible through collapse. Read its current size once
  // per tap, including a tap that reverses a running transition.
  function disclosure(control, panel, details, onClose) {
    const inner = document.createElement('div');
    inner.className = 'contact-inner';
    inner.append(...panel.childNodes);
    panel.append(inner);
    panel.classList.add('contact-panel');
    control.setAttribute('aria-controls', panel.id);
    let expanded = details ? details.open : !panel.hidden;
    control.setAttribute('aria-expanded', String(expanded));
    let animation;
    function change(open, instant = false) {
      if (expanded === open && !animation) return;
      // Closed details may expose the inner layout height even before opening.
      const from = expanded || animation ? panel.getBoundingClientRect().height : 0;
      animation?.cancel();
      animation = null;
      expanded = open;
      control.setAttribute('aria-expanded', String(open));
      panel.inert = !open;
      if (open) {
        if (details) details.open = true;
        else panel.hidden = false;
        panel.querySelectorAll('img[data-contact-src]').forEach(showImage);
      } else onClose?.();
      function settle() {
        if (details) details.open = expanded;
        else panel.hidden = !expanded;
        animation = null;
      }
      if (instant || reduce.matches || !panel.animate) return settle();
      const full = inner.getBoundingClientRect().height;
      const to = open ? full : 0;
      if (!full || Math.abs(from - to) < 1) return settle();
      const fraction = Math.min(1, Math.abs(to - from) / full);
      const duration = Math.max(100, (open ? 265 : 195) * Math.sqrt(fraction));
      const motion = panel.animate(
        [{height: from + 'px'}, {height: to + 'px'}],
        {duration, fill: 'both', easing: open ? 'cubic-bezier(.2,.73,.26,1)' : 'cubic-bezier(.38,0,.18,1)'}
      );
      animation = motion;
      motion.onfinish = () => {
        if (animation !== motion) return;
        settle();
        motion.cancel();
      };
    }
    control.addEventListener('click', event => {
      event.preventDefault();
      change(!expanded);
    });
    return change;
  }

  let closeGeneral;
  root.querySelectorAll('details').forEach((details, i) => {
    const control = details.querySelector('summary');
    const panel = document.createElement('div');
    panel.id = 'contact-content-' + i;
    while (control.nextSibling) panel.append(control.nextSibling);
    details.append(panel);
    const change = disclosure(control, panel, details);
    if (details.classList.contains('contact-message')) closeGeneral = () => change(false, true);
  });

  const inquiry = find('.contact-inquiry');
  const general = find('.contact-message');
  window.LEN_CONTACT = title => {
    const work = typeof title === 'string' ? title.trim() : '';
    inquiry.hidden = !work;
    general.hidden = Boolean(work);
    if (work) closeGeneral();
    inquiry.querySelector('.contact-selectable').textContent =
      work ? `阿兰你好，我喜欢《${work}》，想咨询拍摄档期和费用。` : '';
  };

  async function copy(node) {
    try {
      await navigator.clipboard.writeText(node.textContent.trim());
      return true;
    } catch (_) {
      // Keep the real text selected when WeChat does not grant clipboard access.
      try {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
        if (document.execCommand('copy')) {
          selection.removeAllRanges();
          return true;
        }
      } catch (_) { /* The original visible value still supports a long press. */ }
      return false;
    }
  }
  const status = find('.contact-status');
  root.querySelectorAll('.contact-copy').forEach(button => {
    let timer;
    button.addEventListener('click', async () => {
      const ok = await copy(button.closest('.contact-row').querySelector('.contact-selectable'));
      button.textContent = ok ? '已复制' : '请长按';
      status.textContent = ok ? '已复制' : '请长按文字，选择复制';
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = '复制'; }, ok ? 1800 : 4800);
    });
  });

  const music = find('.contact-audio');
  let player;
  const pauseMusic = () => player?.pause();
  music.addEventListener('click', async () => {
    if (!player) {
      player = new Audio('assets/possible-dreams-web.mp3');
      player.onplay = () => {
        music.textContent = '暂停音乐';
        music.setAttribute('aria-pressed', 'true');
      };
      player.onpause = () => {
        music.textContent = '播放音乐';
        music.setAttribute('aria-pressed', 'false');
      };
    }
    if (!player.paused) return pauseMusic();
    try { await player.play(); } catch (_) {
      if (!player.paused) return;
      music.textContent = '重新播放';
      music.setAttribute('aria-pressed', 'false');
    }
  });
  const letter = find('#contact-letter');
  disclosure(find('.contact-letter-button'), letter, null, pauseMusic);
  find('.contact-replay').addEventListener('click', () => {
    pauseMusic();
    window.LEN_REPLAY?.();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseMusic(); });
  window.addEventListener('pagehide', pauseMusic);
})();
