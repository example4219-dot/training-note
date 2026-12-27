(() => {
  "use strict";

  const STORAGE_KEY = "training-note.records.v1";
  const SAMPLE_KEY = "training-note.samples-hidden.v1";
  const recordTypes = {
    strength: {
      label: "筋トレ", icon: "✦", tip: "種目ごとに記録を追加できます。同じ日に複数の種目を登録しても大丈夫です。",
      fields: [
        { name: "exercise", label: "種目", type: "text", placeholder: "例：スクワット", required: true, full: true },
        { name: "weight", label: "重量", type: "number", placeholder: "60", suffix: "kg", required: true },
        { name: "reps", label: "回数", type: "number", placeholder: "10", suffix: "回", required: true, min: 1 },
        { name: "sets", label: "セット数", type: "number", placeholder: "3", suffix: "セット", required: true, min: 1 }
      ]
    },
    run: {
      label: "ラン", icon: "↗", tip: "距離と時間を入力すると、ペースを自動計算します。心拍数は任意です。",
      fields: [
        { name: "distance", label: "距離", type: "number", placeholder: "5.0", suffix: "km", required: true, min: 0.01, step: "0.01" },
        { name: "duration", label: "時間", type: "duration", placeholder: "例：28:30", required: true },
        { name: "pace", label: "ペース", type: "text", placeholder: "自動計算", suffix: "/km" },
        { name: "avgHr", label: "平均心拍", type: "number", placeholder: "145", suffix: "bpm" },
        { name: "maxHr", label: "最大心拍", type: "number", placeholder: "168", suffix: "bpm" }
      ]
    },
    bike: {
      label: "バイク", icon: "⌁", tip: "距離、時間、パワーを記録できます。心拍数やパワーの記録は任意です。",
      fields: [
        { name: "distance", label: "距離", type: "number", placeholder: "25.0", suffix: "km", required: true, min: 0.01, step: "0.01" },
        { name: "duration", label: "時間", type: "duration", placeholder: "例：60:00", required: true },
        { name: "avgPower", label: "平均パワー", type: "number", placeholder: "165", suffix: "W" },
        { name: "maxPower", label: "最大パワー", type: "number", placeholder: "320", suffix: "W" },
        { name: "avgHr", label: "平均心拍", type: "number", placeholder: "138", suffix: "bpm" }
      ]
    },
    weight: {
      label: "体重", icon: "◉", tip: "同じ時間帯に測ると、日ごとの変化を比べやすくなります。",
      fields: [{ name: "weight", label: "体重", type: "number", placeholder: "64.2", suffix: "kg", required: true, min: 0.1, step: "0.1", full: true }]
    },
    fatigue: {
      label: "疲労", icon: "♡", tip: "無理のない範囲で、今日の全体疲労度と脚の感覚を記録しましょう。",
      fields: [
        { name: "fatigue", label: "全体疲労度", type: "select", options: ["1 - とても元気", "2 - 元気", "3 - ふつう", "4 - 疲れ気味", "5 - とても疲れた"], required: true, full: true },
        { name: "legFatigue", label: "脚の疲労度", type: "select", options: ["A - とても軽い", "B - 軽い", "C - 重い", "D - とても重い"], required: true, full: true }
      ]
    }
  };

  const samples = [
    { id: "sample-1", type: "strength", date: daysAgo(1), exercise: "スクワット", weight: 60, reps: 10, sets: 3, sample: true },
    { id: "sample-2", type: "run", date: daysAgo(2), distance: 5, duration: 29, pace: "5:48", avgHr: 146, maxHr: 168, sample: true },
    { id: "sample-3", type: "bike", date: daysAgo(4), distance: 22.4, duration: 58, avgPower: 165, maxPower: 310, avgHr: 139, sample: true },
    { id: "sample-4", type: "weight", date: daysAgo(1), weight: 64.2, sample: true },
    { id: "sample-5", type: "fatigue", date: daysAgo(0), fatigue: "2 - 元気", legFatigue: "B - 軽い", sample: true }
  ];

  let records = loadRecords();
  let activeType = "strength";
  let period = "day";
  let samplesVisible = localStorage.getItem(SAMPLE_KEY) !== "true";
  let toastTimer;

  function daysAgo(amount) {
    const date = new Date();
    date.setDate(date.getDate() - amount);
    return localDateKey(date);
  }
  function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  function loadRecords() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed.filter(isValidRecord) : [];
    } catch (error) {
      console.error("保存データの読み込みに失敗しました。", error);
      return [];
    }
  }
  function isValidRecord(record) {
    return record && typeof record === "object" && typeof record.id === "string" &&
      Object.hasOwn(recordTypes, record.type) && /^\d{4}-\d{2}-\d{2}$/.test(record.date) && record.sample !== true;
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return true;
    } catch (error) {
      showToast("保存できませんでした。端末の空き容量をご確認ください。");
      console.error("記録の保存に失敗しました。", error);
      return false;
    }
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function formatDate(dateString, options = { month: "long", day: "numeric", weekday: "short" }) {
    const date = new Date(`${dateString}T12:00:00`);
    return new Intl.DateTimeFormat("ja-JP", options).format(date);
  }
  function showToast(message) {
    const toast = document.querySelector("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  function goTo(page) {
    document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
    document.querySelectorAll(".nav-item[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === page));
    if (page === "history") renderHistory();
    if (page === "home") renderHome();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function inputMarkup(field) {
    const id = `field-${field.name}`;
    const required = field.required ? "required" : "";
    if (field.type === "select") {
      return `<div class="field${field.full ? " field-full" : ""}"><label for="${id}">${field.label}</label><select id="${id}" name="${field.name}" ${required}><option value="">選択してください</option>${field.options.map(option => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join("")}</select></div>`;
    }
    const isDuration = field.type === "duration";
    return `<div class="field${field.full ? " field-full" : ""}"><label for="${id}">${field.label}</label><div class="input-with-suffix"><input id="${id}" name="${field.name}" type="${isDuration ? "text" : field.type}" ${field.step ? `step="${field.step}"` : ""} ${field.type === "number" ? `min="${field.min ?? 0}"` : ""} placeholder="${field.placeholder}" ${required} ${isDuration ? 'inputmode="numeric"' : ""}>${field.suffix ? `<span>${field.suffix}</span>` : ""}</div></div>`;
  }
  function renderForm() {
    const config = recordTypes[activeType];
    document.querySelectorAll(".record-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.type === activeType));
    document.querySelector("#dynamic-fields").innerHTML = `<div class="form-grid">${config.fields.map(inputMarkup).join("")}</div>`;
    document.querySelector("#record-tip-title").textContent = `${config.label}の記録`;
    document.querySelector("#record-tip").textContent = config.tip;
  }
  function durationMinutes(input) {
    const match = input.trim().match(/^(\d{1,3}):([0-5]\d)$/);
    if (match) return Number(match[1]) + Number(match[2]) / 60;
    const number = Number(input);
    return Number.isFinite(number) && number > 0 ? number : null;
  }
  function paceFrom(distance, minutes) {
    const totalSeconds = Math.round(minutes / distance * 60);
    return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
  }
  function createRecordId() {
    return globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `record-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  function handleRecordSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const record = { id: createRecordId(), type: activeType, date: formData.get("date"), createdAt: new Date().toISOString() };
    const config = recordTypes[activeType];
    for (const field of config.fields) {
      const raw = String(formData.get(field.name) || "").trim();
      if (!raw) continue;
      record[field.name] = field.type === "number" ? Number(raw) : raw;
    }
    if (activeType === "run" || activeType === "bike") {
      const minutes = durationMinutes(String(formData.get("duration") || ""));
      if (minutes === null) {
        showToast("時間は「分:秒」または分数で入力してください。");
        return;
      }
      record.duration = Math.round(minutes * 100) / 100;
      if (activeType === "run" && !record.pace) record.pace = paceFrom(record.distance, minutes);
    }
    records.push(record);
    if (!persist()) {
      records.pop();
      return;
    }
    event.currentTarget.reset();
    document.querySelector("#record-date").value = daysAgo(0);
    showToast(`${config.label}の記録を保存しました`);
    renderHome();
  }
  function recordDescription(record) {
    switch (record.type) {
      case "strength": return `${record.weight} kg · ${record.reps} 回 × ${record.sets} セット`;
      case "run": return `${record.distance} km · ${record.duration} 分 · ${record.pace || "—"} /km`;
      case "bike": return `${record.distance} km · ${record.duration} 分 · ${record.avgPower || "—"} W`;
      case "weight": return `${record.weight} kg`;
      case "fatigue": return `全体 ${record.fatigue?.split(" - ")[0] || "—"} · 脚 ${record.legFatigue?.split(" - ")[0] || "—"}`;
      default: return "";
    }
  }
  function activityMarkup(record, allowActions = false) {
    const type = recordTypes[record.type];
    return `<div class="activity-row">
      <span class="activity-icon ${record.type}">${type.icon}</span>
      <div class="activity-info"><strong>${escapeHtml(record.type === "strength" ? record.exercise : type.label)}${record.sample ? '<span class="activity-origin">サンプル</span>' : ""}</strong><span>${formatDate(record.date, { month: "short", day: "numeric", weekday: "short" })}${record.sample ? " · 画面表示例" : ""}</span></div>
      <span class="activity-value">${escapeHtml(recordDescription(record))}</span>
      ${allowActions && !record.sample ? `<span class="activity-actions"><button class="icon-button" data-delete="${escapeHtml(record.id)}" aria-label="記録を削除">×</button></span>` : ""}
    </div>`;
  }
  function allVisibleRecords() {
    return [...records, ...(samplesVisible ? samples : [])].sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }
  function startOfWeek(date) {
    const day = date.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const start = new Date(date);
    start.setDate(date.getDate() + mondayOffset);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  function renderHome() {
    const monday = startOfWeek(new Date());
    const weekRecords = records.filter(record => record.type !== "weight" && record.type !== "fatigue" && new Date(`${record.date}T12:00:00`) >= monday);
    document.querySelector("#condition-sessions").textContent = `${weekRecords.length} 回`;
    document.querySelector("#week-count").innerHTML = `${weekRecords.length}<span>回</span>`;
    const dailyTotals = Array(7).fill(0);
    weekRecords.forEach(record => {
      const date = new Date(`${record.date}T12:00:00`);
      const index = (date.getDay() + 6) % 7;
      dailyTotals[index] += record.duration || 0;
    });
    const max = Math.max(50, ...dailyTotals);
    document.querySelector("#week-minutes").textContent = dailyTotals.reduce((a, b) => a + b, 0);
    document.querySelector("#week-bars").innerHTML = ["月", "火", "水", "木", "金", "土", "日"].map((day, index) => {
      const height = dailyTotals[index] ? Math.max(8, dailyTotals[index] / max * 70) : 5;
      return `<div class="week-day"><div class="bar-track"><i class="bar${dailyTotals[index] ? " filled" : ""}${index === (new Date().getDay() + 6) % 7 ? " today" : ""}" style="height:${height}%"></i></div><span>${day}</span></div>`;
    }).join("");
    const list = allVisibleRecords().slice(0, 4);
    document.querySelector("#home-recent").innerHTML = list.length ? list.map(row => activityMarkup(row)).join("") : `<div class="empty-state"><strong>まだ記録がありません</strong>最初のトレーニングを記録してみましょう。</div>`;
    document.querySelector("#actual-week-label").textContent = records.length ? "実際の記録" : "実際の記録はまだありません";
  }
  function groupHeading(date, items) {
    return `<div class="history-date-heading"><span>${formatDate(date)}</span><small>${items.length} 件</small></div>`;
  }
  function renderHistory() {
    const list = allVisibleRecords();
    if (!list.length) {
      document.querySelector("#history-list").innerHTML = `<div class="empty-state"><strong>記録はまだありません</strong>記録したトレーニングがここに表示されます。</div>`;
      return;
    }
    const grouped = new Map();
    list.forEach(record => {
      const date = new Date(`${record.date}T12:00:00`);
      let key = record.date;
      let label = formatDate(record.date);
      if (period === "week") {
        const start = startOfWeek(date);
        key = localDateKey(start);
        label = `${formatDate(key, { month: "short", day: "numeric" })} の週`;
      } else if (period === "month") {
        key = record.date.slice(0, 7);
        label = new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long" }).format(date);
      }
      if (!grouped.has(key)) grouped.set(key, { label, records: [] });
      grouped.get(key).records.push(record);
    });
    document.querySelector("#history-list").innerHTML = [...grouped.values()].map(group => `<div class="history-date-heading"><span>${escapeHtml(group.label)}</span><small>${group.records.length} 件</small></div>${group.records.map(record => activityMarkup(record, true)).join("")}`).join("");
  }

  function chartSvg(values, color, id) {
    const width = 400, height = 100, left = 5, right = 395, top = 8, bottom = 88;
    const min = Math.min(...values), max = Math.max(...values), range = Math.max(1, max - min);
    const points = values.map((value, index) => `${left + index * (right - left) / (values.length - 1)},${bottom - (value - min) / range * (bottom - top)}`).join(" ");
    const first = points.split(" ")[0].split(","), last = points.split(" ").at(-1).split(",");
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="サンプルデータの推移"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".18"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="M ${points.replaceAll(" ", " L ")} L ${right},${bottom} L ${left},${bottom} Z" fill="url(#${id})"/><polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${first[0]}" cy="${first[1]}" r="3" fill="#fff" stroke="${color}" stroke-width="2"/><circle cx="${last[0]}" cy="${last[1]}" r="4" fill="${color}"/><path d="M 0 88 H 400 M 0 48 H 400 M 0 8 H 400" stroke="#f0f1f2" stroke-width="1"/></svg>`;
  }
  function renderCharts() {
    const charts = {
      "chart-strength": [[55, 57, 57, 58, 60, 60, 62.5], "#ff856d", "fill-strength"],
      "chart-run": [[350, 348, 342, 340, 338, 336, 332], "#58ae88", "fill-run"],
      "chart-bike": [[173, 174, 178, 176, 181, 182, 185], "#7771d8", "fill-bike"],
      "chart-weight": [[64.8, 64.6, 64.7, 64.4, 64.5, 64.3, 64.2], "#e790a4", "fill-weight"]
    };
    Object.entries(charts).forEach(([id, [values, color, gradient]]) => {
      document.getElementById(id).innerHTML = chartSvg(values, color, gradient);
    });
  }
  function deleteRecord(id) {
    const before = records;
    records = records.filter(record => record.id !== id);
    if (records.length === before.length) return;
    if (persist()) {
      renderHistory();
      renderHome();
      showToast("記録を削除しました");
    } else {
      records = before;
    }
  }
  function download(filename, contents, type) {
    const blob = new Blob([contents], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportJson() {
    download(`training-note-${daysAgo(0)}.json`, JSON.stringify({ app: "TRAINING NOTE", version: 1, exportedAt: new Date().toISOString(), records }, null, 2), "application/json");
    document.querySelector("#export-message").textContent = `${records.length} 件の実際の記録をJSONで書き出しました。`;
  }
  function exportCsv() {
    const columns = ["id", "date", "type", "exercise", "weight", "reps", "sets", "distance", "duration", "pace", "avgHr", "maxHr", "avgPower", "maxPower", "fatigue", "legFatigue"];
    const quote = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [columns.join(","), ...records.map(record => columns.map(column => quote(record[column])).join(","))].join("\r\n");
    download(`training-note-${daysAgo(0)}.csv`, `\uFEFF${csv}`, "text/csv;charset=utf-8");
    document.querySelector("#export-message").textContent = `${records.length} 件の実際の記録をCSVで書き出しました。`;
  }
  async function importJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const contents = JSON.parse(await file.text());
      const incoming = Array.isArray(contents) ? contents : contents.records;
      if (!Array.isArray(incoming) || !incoming.every(isValidRecord)) throw new Error("JSONに有効な記録一覧がありません。");
      const existingIds = new Set(records.map(record => record.id));
      const unique = incoming.filter(record => !existingIds.has(record.id));
      const previous = records;
      records = [...records, ...unique];
      if (!persist()) {
        records = previous;
        return;
      }
      document.querySelector("#export-message").textContent = `${unique.length} 件の記録を復元しました。`;
      renderHome();
      showToast(`${unique.length} 件の記録を復元しました`);
    } catch (error) {
      document.querySelector("#export-message").textContent = error.message || "JSONファイルを読み込めませんでした。";
    } finally {
      event.target.value = "";
    }
  }
  function init() {
    document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(new Date());
    document.querySelector("#record-date").value = daysAgo(0);
    document.querySelector("#toggle-samples").textContent = samplesVisible ? "サンプル表示をオフにする" : "サンプル表示をオンにする";
    renderForm();
    renderCharts();
    renderHome();

    document.addEventListener("click", event => {
      const nav = event.target.closest("[data-page]");
      if (nav) {
        event.preventDefault();
        goTo(nav.dataset.page);
        return;
      }
      const tab = event.target.closest(".record-tab");
      if (tab) {
        activeType = tab.dataset.type;
        renderForm();
        return;
      }
      const deleteButton = event.target.closest("[data-delete]");
      if (deleteButton) deleteRecord(deleteButton.dataset.delete);
      const periodButton = event.target.closest("[data-period]");
      if (periodButton) {
        period = periodButton.dataset.period;
        document.querySelectorAll("[data-period]").forEach(button => button.classList.toggle("active", button === periodButton));
        renderHistory();
      }
    });
    document.querySelector("#record-form").addEventListener("submit", handleRecordSubmit);
    document.querySelector("#export-json").addEventListener("click", exportJson);
    document.querySelector("#export-csv").addEventListener("click", exportCsv);
    document.querySelector("#import-json").addEventListener("change", importJson);
    document.querySelector("#toggle-samples").addEventListener("click", event => {
      samplesVisible = !samplesVisible;
      localStorage.setItem(SAMPLE_KEY, String(!samplesVisible));
      event.currentTarget.textContent = samplesVisible ? "サンプル表示をオフにする" : "サンプル表示をオンにする";
      renderHome();
      renderHistory();
      showToast(samplesVisible ? "サンプル表示をオンにしました" : "サンプル表示をオフにしました");
    });

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("./sw.js").catch(error => console.error("オフライン利用の設定に失敗しました。", error));
    }
  }

  init();
})();
