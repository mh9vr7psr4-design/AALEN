(() => {
  "use strict";

  // Also runs on published pages so text provided by contact.js can be restored.
  const textEntries = () => Array.from(document.querySelectorAll("[data-edit]"), (node, i) => ({
    node, key: node.dataset.edit || "text-" + i
  }));
  window.LEN_RESTORE_TEXT = () => {
    const texts = window.LEN_DATA?.texts;
    if (!texts) return;
    for (const {node, key} of textEntries()) {
      if (typeof texts[key] === "string") node.textContent = texts[key];
    }
  };
  document.addEventListener("DOMContentLoaded", window.LEN_RESTORE_TEXT, {once: true});

  const local = location.protocol === "file:" ||
    (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
      new URLSearchParams(location.search).get("edit") === "1");
  if (!local) return;

  // This deferred script runs before the gallery, contact sheet and intro mount.
  // An export must be bootable even when made with a gallery or the menu open.
  const template = document.documentElement.cloneNode(true);
  template.classList.remove("opening","arrived","viewing");
  const payload = template.querySelector("#len-owner-data");
  payload.textContent = "";
  const launch = document.createElement("button");
  launch.id = "len-editor-launch";
  launch.type = "button";
  launch.textContent = "编辑";
  launch.setAttribute("aria-haspopup", "dialog");
  launch.setAttribute("aria-label", "本地编辑");
  document.body.append(launch);

  const dialog = document.createElement("dialog");
  dialog.id = "len-editor";
  dialog.setAttribute("aria-labelledby", "le-title");
  const byId = id => dialog.querySelector("#le-" + id);
  let draft, groupIndex = 0, changed = false, busy = false;
  let timer, dbPromise, revision = 0;

  const current = () => draft.works[groupIndex];
  const report = text => { byId("status").textContent = text; };
  const pad = n => String(n).padStart(2, "0");
  const groupLabel = (work, i) =>
    pad(i + 1) + "　" + (work.title || "未命名") + (work.photos.length ? " · " + work.photos.length + " 张" : " · 空组");

  function mount() {
    dialog.innerHTML = `
      <header>
        <h2 id="le-title">本地编辑</h2>
        <button data-action="close" aria-label="关闭编辑并预览">完成</button>
      </header>
      <div class="le-tabs">
        <button data-tab="works" aria-pressed="true">作品</button>
        <button data-tab="texts" aria-pressed="false">页面文字</button>
        <button data-tab="backup" aria-pressed="false">备份与恢复</button>
      </div>
      <div id="le-scroll">
        <div id="le-works">
          <div class="le-row">
            <select id="le-group" aria-label="选择作品组"></select>
            <button data-action="new">新增组</button>
            <button id="le-up" data-action="group-prev">前移</button>
            <button id="le-down" data-action="group-next">后移</button>
            <button id="le-remove" class="le-warn" data-action="delete">删除组</button>
          </div>
          <div class="le-fields">
            <label>作品名<input id="le-title-field" data-field="title" type="text"></label>
            <label>分类或英文名<input id="le-category" data-field="category" type="text"></label>
            <label>作品说明<textarea id="le-note" data-field="note" rows="2"></textarea></label>
          </div>
          <div class="le-row">
            <button data-action="append">添加照片</button>
            <button data-action="cover" id="le-cover">替换封面</button>
            <small id="le-count"></small>
          </div>
          <input id="le-files" type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif">
          <div id="le-photos"></div>
        </div>
        <div id="le-texts" hidden></div>
        <div id="le-backup" hidden>
          <h3>本机草稿</h3>
          <p>修改后会自动备份在当前浏览器中。重新打开本地页面，可在这里找回上次的修改。清理浏览器数据会删除草稿。</p>
          <button data-action="restore">恢复本机草稿</button>
          <h3>备份文件</h3>
          <p>更换设备或大量改动前，先下载一份 JSON 备份。备份包含新导入的照片，原有图片仍需使用配套的 assets 文件夹。</p>
          <div class="le-row">
            <button data-action="backup">下载备份</button>
            <button data-action="import">导入备份</button>
          </div>
          <input id="le-json" type="file" hidden accept=".json,application/json">
          <h3>更新网站</h3>
          <p>点击「完成」预览修改。要保留新版网页，请导出 index.html，和原有的 assets 文件夹放在同一目录。此操作不会发布到网络。</p>
        </div>
      </div>
      <footer>
        <small role="status" id="le-status">修改只在本机生效，记得导出新版网页。</small>
        <button class="le-primary" data-action="export">导出 index.html</button>
      </footer>`;
    document.body.append(dialog);
    byId("group").onchange = e => {
      groupIndex = e.target.selectedIndex;
      drawGroup();
    };
    byId("files").onchange = e => importPhotos(e.target);
    byId("json").onchange = e => restore(e.target.files[0]);
    dialog.addEventListener("input", event => {
      const {field, textKey} = event.target.dataset;
      if (field) {
        current()[field] = event.target.value;
        byId("group").selectedOptions[0].text = groupLabel(current(), groupIndex);
      } else if (textKey) {
        draft.texts[textKey] = event.target.value;
      } else return;
      dirty();
    });
    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      if (!busy) finish();
    });
    for (const type of ["keydown", "keyup", "pointerdown", "wheel", "touchstart", "touchmove"]) {
      dialog.addEventListener(type, e => e.stopPropagation());
    }
    dialog.addEventListener("click", event => {
      event.stopPropagation();
      if (busy) return;
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.tab) return tab(button.dataset.tab);
      act(button.dataset.action, Number(button.dataset.index));
    });
  }

  function tab(name) {
    for (const button of dialog.querySelectorAll("[data-tab]")) {
      const isActive = button.dataset.tab === name;
      button.setAttribute("aria-pressed", String(isActive));
      byId(button.dataset.tab).hidden = !isActive;
    }
    byId("scroll").scrollTop = 0;
  }

  function drawTexts() {
    const labels = new Map();
    for (const {key, node} of textEntries()) {
      if (labels.has(key)) continue;
      const label = document.createElement("label");
      label.textContent = node.dataset.editLabel || node.getAttribute("aria-label") || node.textContent.trim().slice(0, 20);
      const input = document.createElement("textarea");
      input.dataset.textKey = key;
      input.value = draft.texts[key] ?? node.textContent.trim();
      input.rows = input.value.length > 30 ? 3 : 1;
      label.append(input);
      labels.set(key, label);
    }
    byId("texts").replaceChildren(...labels.values());
  }

  function drawGroup() {
    const work = current();
    const select = byId("group");
    select.replaceChildren(...draft.works.map((w, i) => new Option(groupLabel(w, i), w.id)));
    select.selectedIndex = groupIndex;
    byId("up").disabled = groupIndex === 0;
    byId("down").disabled = groupIndex === draft.works.length - 1;
    byId("remove").disabled = draft.works.length === 1;
    for (const field of dialog.querySelectorAll("[data-field]")) {
      field.value = work[field.dataset.field] || "";
    }
    byId("cover").disabled = !work.photos.length;
    byId("count").textContent = work.photos.length ?
      work.photos.length + " 张 · 第一张用作封面" : "空组不会展示给访客";
    byId("photos").replaceChildren(...work.photos.map((photo, index) => {
      const card = document.createElement("div");
      const image = new Image();
      image.src = photo.thumb || photo.src;
      image.alt = work.title + " " + (index + 1);
      image.loading = "lazy";
      const row = document.createElement("div");
      const action = (id, text, label, disabled) => {
        const button = document.createElement("button");
        button.dataset.action = id;
        button.dataset.index = index;
        button.textContent = text;
        button.title = label;
        button.setAttribute("aria-label", "第 " + (index + 1) + " 张 · " + label);
        button.disabled = disabled;
        row.append(button);
      };
      action("first", index ? "设封面" : "封面", "设为封面", index === 0);
      action("prev", "←", "前移", index === 0);
      action("next", "→", "后移", index === work.photos.length - 1);
      action("remove", "×", "移除", false);
      card.append(image, row);
      return card;
    }));
  }

  function move(list, from, to) {
    list.splice(to, 0, list.splice(from, 1)[0]);
  }

  function act(action, i) {
    const {works} = draft;
    const {photos} = current();
    switch (action) {
      case "close": return finish();
      case "export": return exportPage();
      case "backup":
        return download("LEN-" + Date.now() + ".json", "application/json", JSON.stringify(snapshot()));
      case "restore": return restore();
      case "import":
        byId("json").value = "";
        return byId("json").click();
      case "new": {
        const id = 1 + Math.max(...works.map(w => Number(w.id.slice(5))));
        works.push({id: "work-" + id, title: "未命名", category: "", note: "", photos: []});
        groupIndex = works.length - 1;
        break;
      }
      case "group-prev": draft.customOrder=true; move(works, groupIndex, --groupIndex); break;
      case "group-next": draft.customOrder=true; move(works, groupIndex, ++groupIndex); break;
      case "delete":
        if (works.length === 1 || !confirm("删除《" + current().title + "》和组内全部照片？")) return;
        works.splice(groupIndex, 1);
        groupIndex = Math.min(groupIndex, works.length - 1);
        break;
      case "append":
      case "cover": {
        const field = byId("files");
        field.value = "";
        field.multiple = action === "append";
        return field.click();
      }
      case "first": current().customCover=true;move(photos, i, 0); break;
      case "prev": move(photos, i, i - 1); break;
      case "next": move(photos, i, i + 1); break;
      case "remove":
        if (!confirm("从当前作品中移除第 " + (i + 1) + " 张照片？")) return;
        photos.splice(i, 1);
        break;
      default: return;
    }
    drawGroup();
    dirty();
    if (action === "new") byId("title-field").select();
  }

  function setBusy(value) {
    busy = value;
    byId("scroll").inert = value;
    dialog.querySelectorAll("header button,footer button,[data-tab]").forEach(el => el.disabled = value);
  }

  async function preparePhoto(file) {
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error("不支持的格式");
    const src = URL.createObjectURL(file);
    const image = new Image();
    const canvas = document.createElement("canvas");
    try {
      image.src = src;
      await image.decode();
      const resize = (edge, quality) => {
        const ratio = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL("image/webp", quality);
        if (!url.startsWith("data:image/")) throw new Error("图片处理失败");
        return url;
      };
      const full = resize(3200, .94);
      return {
        src: full, w: canvas.width, h: canvas.height,
        view: resize(1440, .86), thumb: resize(480, .82), tiny: resize(32, .6)
      };
    } finally {
      URL.revokeObjectURL(src);
      canvas.width = canvas.height = 1;
    }
  }

  async function importPhotos(field) {
    const files = [...field.files];
    if (!files.length) return;
    setBusy(true);
    const incoming = [], failures = [];
    try {
      for (const [i, file] of files.entries()) {
        report("正在处理 " + (i + 1) + " / " + files.length);
        try { incoming.push(await preparePhoto(file)); }
        catch { failures.push(file.name); }
      }
      if (incoming.length) {
        if (field.multiple) current().photos.push(...incoming);
        else {current().photos[0] = incoming[0];current().customCover=true;}
        drawGroup();
        dirty();
      }
      if (failures.length) {
        report("部分照片无法读取");
        alert("以下照片无法读取，请检查文件格式或内容。\n" + failures.join("\n"));
      }
    } finally {
      setBusy(false);
    }
  }

  // A same-directory draft lives in IndexedDB. JSON backups can travel with assets/.
  const snapshot = () => ({format: "LEN-V83", saved: Date.now(), data: draft});
  async function storage(record) {
    dbPromise ||= new Promise((resolve, reject) => {
      const request = indexedDB.open("len-v83-local", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("drafts");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const db = await dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction("drafts", record ? "readwrite" : "readonly");
      const store = tx.objectStore("drafts");
      const req = record ? store.put(record, location.pathname) : store.get(location.pathname);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  function dirty() {
    changed = true;
    revision++;
    report("有修改，正在备份…");
    clearTimeout(timer);
    timer = setTimeout(saveDraft, 450);
  }

  async function saveDraft() {
    clearTimeout(timer);
    timer = null;
    const atStart = revision;
    try {
      await storage(snapshot());
      if (revision === atStart) report("本机草稿已保存 · 尚未写入原文件");
    } catch {
      report("浏览器无法保存草稿，请下载备份或导出网页");
    }
  }

  function validBackup(record) {
    const {works, texts} = record?.data || {};
    const image = value => typeof value === "string" &&
      (/^assets\/[\w./-]+$/.test(value) && !value.includes("..") ||
       /^data:image\/(webp|jpeg|png|avif);base64,[\w+/]+=*$/.test(value));
    return record?.format === "LEN-V83" && Array.isArray(works) && works.length &&
      Object.values(texts || {}).every(v => typeof v === "string") &&
      new Set(works.map(w => w.id)).size === works.length &&
      works.every(w => /^work-\d+$/.test(w.id) && typeof w.title === "string" &&
        Array.isArray(w.photos) && w.photos.every(p => image(p.src) && image(p.view) && image(p.thumb) &&
          (p.tiny == null || image(p.tiny)) && p.w > 0 && p.h > 0));
  }

  async function restore(file) {
    setBusy(true);
    try {
      const record = file ? JSON.parse(await file.text()) : await storage();
      if (!record) return report("当前页面还没有本机草稿");
      if (!validBackup(record)) throw new Error("无效备份");
      if (!confirm("恢复 " + new Date(record.saved).toLocaleString() + " 的备份？当前修改和本机草稿将被替换。")) return;
      draft = window.LEN_ORGANIZE(record.data);
      draft.texts ||= {};
      groupIndex = 0;
      drawGroup();
      drawTexts();
      tab("works");
      dirty();
    } catch {
      report("无法读取备份，请检查是否为此版本的 JSON 文件");
    } finally {
      setBusy(false);
    }
  }

  function download(filename, type, content) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], {type: type + ";charset=utf-8"}));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  function exportPage() {
    try {
      // Never allow owner-authored copy to end the JSON script element.
      payload.textContent = JSON.stringify(draft).replace(/</g, "\\u003c");
      download("index.html", "text/html", "<!doctype html>\n" + template.outerHTML);
      report("已请求下载 · 请将 index.html 放在 assets 文件夹旁");
    } catch {
      report("导出失败，请先下载备份并检查图片大小");
    } finally {
      payload.textContent = "";
    }
  }

  function finish() {
    if (timer) saveDraft();
    dialog.close();
    if (!changed) return;
    const data = window.LEN_DATA;
    const {works, ...other} = structuredClone(draft);
    data.works.splice(0, data.works.length, ...works);
    Object.assign(data, other);
    window.LEN_REFRESH();
    window.LEN_RESTORE_TEXT();
    changed = false;
  }

  launch.addEventListener("click", event => {
    event.stopPropagation();
    if (!dialog.isConnected) mount();
    draft = structuredClone(window.LEN_DATA);
    draft.texts ||= {};
    drawGroup();
    drawTexts();
    tab("works");
    dialog.showModal();
  });
})();
