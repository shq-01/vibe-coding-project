const STORAGE_KEY = "expression-universe-demo-v1";
const dimensions = ["清晰度", "逻辑性", "简洁度", "完整性", "说服力", "受众适配"];
const rolePresets = [
  { id:"eq", name:"提升情商", icon:"♡", description:"识别情绪、照顾分寸，也守住自己的边界", fields:[["people","你通常和谁沟通？","例如同事、朋友，或容易让你紧张的人"],["situations","哪些场景最容易卡住？","例如被质疑、发生冲突、需要拒绝时"],["reaction","你通常会怎么反应？","沉默、解释过多、语气变硬……"],["goal","你希望自己有什么变化？","例如坚定但不攻击，理解别人但不过度讨好"],["boundaries","你的边界是什么？","哪些话或结果是你不能接受的"],["style","希望呈现的表达风格","温和、真诚、清醒、有力量……"]] },
  { id:"interview", name:"面试准备", icon:"↗", description:"让经历有结构，让优势和岗位真正对得上", fields:[["target","目标岗位与行业","例如 AI 产品经理 / 企业服务"],["experience","你的工作年限与经历","可以概括，也可以在下方粘贴简历"],["projects","最想讲好的项目","你的职责、行动与结果"],["strengths","希望突出哪些优势？","例如用户洞察、推进能力、数据意识"],["weaknesses","哪些部分最没把握？","空窗期、转行、项目结果不突出……"],["company","目标公司或职位要求","可粘贴 JD 中最重要的要求"]] },
  { id:"romance", name:"恋爱沟通", icon:"♥", description:"说清感受和需求，减少猜测与情绪拉扯", fields:[["relationship","你们目前是什么关系？","关系阶段、相处时长等"],["conflict","最近主要在为什么困扰？","尽量描述事实，而不是只下结论"],["feeling","你真实的感受是什么？","失落、担心、委屈、不确定……"],["other","你觉得对方在意什么？","不知道也可以直接写不知道"],["goal","你希望沟通后发生什么？","被理解、形成约定、确认关系……"],["boundaries","不能妥协的边界","你不希望接受的表达或结果"]] },
  { id:"family", name:"家庭关系", icon:"⌂", description:"处理代际差异、责任边界和长期关系", fields:[["members","涉及哪些家庭成员？","你和他们分别是什么关系"],["issue","现在发生了什么？","事情经过和当前分歧"],["history","以前发生过类似情况吗？","过去通常如何结束"],["patterns","家人习惯怎样沟通？","回避、指责、替对方做决定……"],["goal","你希望改善什么？","这次沟通最现实的目标"],["boundaries","责任与边界","什么可以协商，什么不能妥协"]] },
  { id:"work", name:"职场沟通", icon:"□", description:"汇报、协作、拒绝与向上沟通更有章法", fields:[["position","你的岗位与职责","目前主要负责什么"],["people","你要和谁沟通？","领导、同事、客户或跨部门伙伴"],["issue","当前事情的前因后果","已发生的事实与当前卡点"],["resources","你有哪些资源和权限？","时间、人力、决策权限等"],["goal","希望达成什么结果？","对方需要做出什么决定或行动"],["rules","需要注意的组织规则","汇报习惯、利益关系或敏感信息"]] },
  { id:"public", name:"公开表达", icon:"✦", description:"让分享、演讲与观点输出更清楚、更抓人", fields:[["topic","你常表达的主题","工作分享、知识科普、观点输出……"],["audience","你的主要听众","他们知道什么、关心什么"],["occasion","常见表达场合","会议、演讲、视频或线下分享"],["problem","目前最大的困难","紧张、啰嗦、缺少重点、感染力弱……"],["goal","希望听众记住什么？","一句话写下你的核心目标"],["style","希望形成的个人风格","真诚、幽默、专业、故事感……"]] }
];
const bubblePalettes = [
  ["#f6bdad", "#ff8e73", "#ee5d43", "#b93428"],
  ["#f8eab0", "#f3d551", "#d4a91c", "#8f6b00"],
  ["#c4d3ff", "#7695ef", "#4f6fcf", "#2c4392"],
  ["#d4efc5", "#8ed16f", "#56a43b", "#2f6c23"],
  ["#ded0f5", "#aa8ae3", "#7956c5", "#4d328f"],
  ["#bde9e5", "#67c6bd", "#29938a", "#17625d"]
];
const bubbleShapes = ["round", "blob", "pebble", "capsule", "ticket"];
const bubbleHues = [[8,82], [47,84], [224,75], [105,52], [263,62], [175,55]];
const seed = {
  questions: [],
  records: []
};

let state = loadState();
let activeQuestion = null;
let answerMode = "text";
let activeRoleId = "general";
let editingProfileRoleId = null;
let pendingAnswer = "";
let currentFeedbackRecord = null;
let refinementDraft = null;
let matchedPreferences = [];
let useMatchedPreferences = true;
let speechRecognition = null;
let speechIsRunning = false;
let worldSize = { width:2600, height:1800 };
let camera = { x:0, y:0 };
let panState = null;
let worldInitialized = false;
const toSimplifiedChinese = window.OpenCC?.Converter
  ? window.OpenCC.Converter({ from: "tw", to: "cn" })
  : text => text;

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const refs = {
  bubbleField: $("#bubbleField"), emptyState: $("#emptyState"), searchEmpty: $("#searchEmpty"), search: $("#searchInput"),
  questionDrawer: $("#questionDrawer"), answerDrawer: $("#answerDrawer"), questionForm: $("#questionForm"), answerStage: $("#answerStage"), toast: $("#toast"),
  launcher: $("#questionLauncher"), quickQuestion: $("#quickQuestion"), birthLayer: $("#birthLayer"), space: $("#spaceWrap"), world: $("#universeWorld")
};

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(seed);
    stored.questions ||= []; stored.records ||= [];
    stored.profile ||= { selectedRoleIds:[], roles:{}, customRoles:[] };
    stored.profile.selectedRoleIds ||= []; stored.profile.roles ||= {}; stored.profile.customRoles ||= [];
    stored.preferences ||= [];
    return stored;
  } catch { return { ...structuredClone(seed), profile:{ selectedRoleIds:[], roles:{}, customRoles:[] }, preferences:[] }; }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function escapeHtml(value = "") { const node = document.createElement("div"); node.textContent = value; return node.innerHTML; }
function showToast(message) { refs.toast.textContent = message; refs.toast.classList.add("show"); setTimeout(() => refs.toast.classList.remove("show"), 1800); }
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function bubbleLevel(count) { return count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : 3; }
function hashString(value) { return [...value].reduce((sum, char) => ((sum << 5) - sum + char.charCodeAt(0)) | 0, 0); }
function allRoles() {
  return [...rolePresets, ...state.profile.customRoles.map(role => ({ ...role, icon:"＋", description:"你自己定义的表达训练方向", fields:[["people","主要沟通对象","你通常和谁沟通"],["situations","常见场景与问题","发生了什么，你通常卡在哪里"],["goal","希望达成的结果","练习后希望有什么变化"],["style","希望的表达风格","AI 应该怎样调整建议的方向和语气"],["boundaries","限制与边界","哪些做法不适合你"],["notes","其他背景","还有什么需要 AI 了解"]] }))];
}
function getRole(roleId) { return allRoles().find(role => role.id === roleId); }
function getRoleContext(roleId) {
  const role = getRole(roleId); const values = state.profile.roles[roleId] || {};
  if (!role) return "";
  return role.fields.map(([key,label]) => values[key]?.trim() ? `${label}：${values[key].trim()}` : "").filter(Boolean).join("\n");
}
function detectRole(question) {
  const selected = state.profile.selectedRoleIds;
  if (!selected.length) return "general";
  const text = `${question.text} ${question.scene || ""} ${question.audience || ""}`;
  const rules = { interview:/面试|求职|岗位|简历|招聘|offer|自我介绍/i, romance:/恋爱|对象|男友|女友|伴侣|约会|感情|分手|喜欢/i, family:/父母|妈妈|爸爸|家人|家庭|孩子|婆婆|岳父|亲戚/i, work:/领导|同事|职场|汇报|客户|工作|项目|加班|老板/i, public:/演讲|分享|发言|观众|直播|视频|公开|舞台/i, eq:/情商|冲突|拒绝|道歉|情绪|尴尬|批评|关系/i };
  return selected.find(id => rules[id]?.test(text)) || selected[0];
}
function preferenceTokens(text = "") {
  const normalized = text.toLowerCase().replace(/[\s，。！？、；：,.!?;:'"“”‘’（）()\-_]/g, "");
  const tokens = new Set();
  for (let index=0; index<normalized.length-1; index++) tokens.add(normalized.slice(index,index+2));
  return tokens;
}
function matchPreferences(question, roleId) {
  const source = preferenceTokens(`${question.text}${question.scene || ""}${question.audience || ""}`);
  return state.preferences.filter(item => item.roleId === roleId || (roleId === "general" && item.roleId === "general")).map(item => {
    const target = preferenceTokens(`${item.sourceQuestion || ""}${item.scene || ""}${item.audience || ""}`);
    const overlap = [...source].filter(token => target.has(token)).length;
    return { ...item, matchScore:overlap + (item.scene && item.scene === question.scene ? 3 : 0) };
  }).sort((a,b) => b.matchScore-a.matchScore || b.createdAt-a.createdAt).slice(0,2);
}
function activePreferencePayload() {
  return useMatchedPreferences ? matchedPreferences.map(item => ({ id:item.id, direction:item.direction, example:item.example })) : [];
}
function bubbleStyle(question) {
  const hash = Math.abs(hashString(question.id));
  const [hue, saturation] = bubbleHues[hash % bubbleHues.length];
  const lightness = Math.max(28, 84 - question.count * 5.5);
  const color = `hsl(${hue} ${saturation}% ${lightness}%)`;
  return { color, shape: bubbleShapes[Math.floor(hash / 7) % bubbleShapes.length], ink: lightness < 53 ? "#fff7e7" : "#17191d" };
}

function renderBubbles() {
  const query = refs.search.value.trim().toLowerCase();
  const questions = state.questions
    .filter(question => `${question.text}${question.scene}${question.audience}`.toLowerCase().includes(query))
    .sort((a,b) => b.createdAt-a.createdAt);
  refs.emptyState.classList.toggle("hidden", state.questions.length > 0 || Boolean(query));
  refs.searchEmpty.classList.toggle("show", Boolean(query) && questions.length === 0);
  $("#questionCount").textContent = `${state.questions.length} 颗问题正在漂浮`;
  refs.bubbleField.innerHTML = questions.map((q, index) => {
    const visual = bubbleStyle(q);
    const width = 155 + Math.min(q.text.length, 30) * 1.9;
    const heightRatio = visual.shape === "capsule" ? 1.05 : visual.shape === "ticket" ? .68 : .82;
    return `<div class="question-bubble shape-${visual.shape}" data-question="${q.id}" role="button" tabindex="0" style="left:${q.x}%;top:${q.y}%;width:${width}px;height:${width*heightRatio}px;--bubble-color:${visual.color};--bubble-ink:${visual.ink};--drift-speed:${7 + index%5 * 1.7}s;--ring-rotate:${-13 + index*7}deg;animation-delay:${index * -1.3}s">
      <span class="bubble-actions"><button data-edit="${q.id}" title="编辑">✎</button><button data-delete="${q.id}" title="删除">×</button></span>
      <strong>${escapeHtml(q.text)}</strong>
    </div>`;
  }).join("");
}

function startInlineQuestionEdit(questionId, bubble) {
  const question = state.questions.find(item => item.id === questionId);
  if (!question || bubble.classList.contains("editing")) return;
  bubble.classList.add("editing");
  bubble.innerHTML = `<textarea class="bubble-inline-input" maxlength="160" aria-label="修改问题文字">${escapeHtml(question.text)}</textarea>
    <div class="inline-edit-actions"><button data-save-inline="${questionId}" title="保存修改">✓</button><button data-cancel-inline title="取消修改">↩</button></div>`;
  const input = $(".bubble-inline-input", bubble);
  input.focus(); input.select();
}

function saveInlineQuestionEdit(questionId, bubble) {
  const value = $(".bubble-inline-input", bubble)?.value.trim();
  if (!value) return showToast("问题文字不能为空");
  const question = state.questions.find(item => item.id === questionId);
  question.text = value;
  saveState(); renderBubbles(); showToast("问题已经改好了");
}

function openQuestionDrawer(question = null) {
  $("#drawerEyebrow").textContent = question ? "EDIT QUESTION / 编辑问题" : "NEW QUESTION / 新问题";
  $("#drawerTitle").innerHTML = question ? "换一种问法<br />也许更接近答案" : "把一个问题<br />放进宇宙";
  $("#questionId").value = question?.id || "";
  $("#questionText").value = question?.text || "";
  $("#questionScene").value = question?.scene || "";
  $("#questionAudience").value = question?.audience || "";
  refs.questionDrawer.classList.add("open"); refs.questionDrawer.setAttribute("aria-hidden", "false");
  setTimeout(() => $("#questionText").focus(), 350);
}

function toggleLauncher(forceOpen) {
  const open = typeof forceOpen === "boolean" ? forceOpen : !refs.launcher.classList.contains("open");
  refs.launcher.classList.toggle("open", open);
  if (open) setTimeout(() => refs.quickQuestion.focus(), 360);
}

function chooseOpenPosition() {
  const rect = refs.space.getBoundingClientRect();
  const left = clamp((-camera.x + 90) / worldSize.width * 100, 2, 92);
  const right = clamp((-camera.x + rect.width - 270) / worldSize.width * 100, left + 2, 96);
  const top = clamp((-camera.y + 100) / worldSize.height * 100, 2, 90);
  const bottom = clamp((-camera.y + rect.height - 220) / worldSize.height * 100, top + 2, 95);
  let best = { x:(left+right)/2, y:(top+bottom)/2, score:-1 };
  for (let attempt = 0; attempt < 42; attempt++) {
    const candidate = { x:left + Math.random()*(right-left), y:top + Math.random()*(bottom-top) };
    const nearest = state.questions.length ? Math.min(...state.questions.map(question => {
      const dx = (candidate.x - question.x) * worldSize.width / 100;
      const dy = (candidate.y - question.y) * worldSize.height / 100;
      return Math.hypot(dx, dy);
    })) : 1000;
    const score = nearest;
    if (score > best.score) best = { ...candidate, score };
  }
  return best;
}

function launchQuestion(text) {
  const id = crypto.randomUUID();
  const target = chooseOpenPosition();
  const targetX = target.x;
  const targetY = target.y;
  const question = { id, text, scene:"", audience:"", count:0, createdAt:Date.now(), x:targetX, y:targetY };
  const spaceRect = $("#spaceWrap").getBoundingClientRect();
  const launcherRect = refs.launcher.getBoundingClientRect();
  const startX = launcherRect.left + launcherRect.width / 2 - spaceRect.left;
  const startY = launcherRect.top + 20 - spaceRect.top;
  const worldRect = refs.world.getBoundingClientRect();
  const targetCenterX = worldRect.left - spaceRect.left + worldSize.width * targetX / 100 + 105;
  const targetCenterY = worldRect.top - spaceRect.top + worldSize.height * targetY / 100 + 78;
  const palette = bubblePalettes[Math.abs(hashString(id)) % bubblePalettes.length];
  const particles = [];
  for (let index = 0; index < 16; index++) {
    const particle = document.createElement("i");
    const size = 5 + Math.random() * 11;
    particle.className = "birth-particle";
    particle.style.cssText = `left:${startX-size/2}px;top:${startY-size/2}px;width:${size}px;height:${size}px;background:${palette[index%2]}`;
    refs.birthLayer.appendChild(particle);
    const dx = targetCenterX - startX;
    const dy = targetCenterY - startY;
    const swing = (index % 2 ? 1 : -1) * (38 + Math.random() * 105);
    const delay = index * 50;
    particle.animate([
      { transform:"translate(0,0) scale(.08)", opacity:0 },
      { transform:`translate(${dx*.22+swing}px,${dy*.18-55-Math.random()*65}px) scale(.48)`, opacity:.72, offset:.28 },
      { transform:`translate(${dx*.62-swing*.38}px,${dy*.58+25-Math.random()*40}px) scale(1.05)`, opacity:.9, offset:.67 },
      { transform:`translate(${dx*.92+swing*.08}px,${dy*.9}px) scale(1.65)`, opacity:1, offset:.91 },
      { transform:`translate(${dx}px,${dy}px) scale(.2)`, opacity:0 }
    ], { duration:1900+Math.random()*400, delay, easing:"cubic-bezier(.25,.55,.25,1)", fill:"forwards" });
    particles.push(particle);
  }
  toggleLauncher(false);
  refs.quickQuestion.value = "";
  setTimeout(() => {
    state.questions.push(question); saveState(); renderBubbles();
    const born = refs.bubbleField.querySelector(`[data-question="${id}"]`);
    born?.classList.add("bubble-born");
    showToast("你的问题汇聚成形了");
  }, 3000);
  setTimeout(() => particles.forEach(particle => particle.remove()), 3400);
}

refs.launcher.addEventListener("submit", event => {
  event.preventDefault();
  const text = refs.quickQuestion.value.trim();
  if (!text) return showToast("先写下一个想说清楚的问题");
  launchQuestion(text);
});
$("#launcherPlus").addEventListener("click", () => toggleLauncher());
function closeDrawer(drawer) { if (drawer === refs.answerDrawer) stopSpeechRecognition(); drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); }

refs.questionForm.addEventListener("submit", event => {
  event.preventDefault();
  const id = $("#questionId").value;
  const payload = { text: $("#questionText").value.trim(), scene: $("#questionScene").value.trim(), audience: $("#questionAudience").value.trim() };
  if (!payload.text) return;
  if (id) Object.assign(state.questions.find(q => q.id === id), payload);
  else { const position = chooseOpenPosition(); state.questions.push({ id: crypto.randomUUID(), ...payload, count: 0, createdAt: Date.now(), x:position.x, y:position.y }); }
  saveState(); renderBubbles(); closeDrawer(refs.questionDrawer); showToast(id ? "问题已经改好了" : "一颗新问题正在漂起来");
});

function renderSettings() {
  const roles = allRoles();
  renderPreferenceLibrary();
  $("#roleGrid").innerHTML = roles.map(role => {
    const active = state.profile.selectedRoleIds.includes(role.id);
    const values = state.profile.roles[role.id] || {};
    const filled = role.fields.filter(([key]) => values[key]?.trim()).length;
    return `<button class="role-card ${active ? "active" : ""}" data-role-toggle="${role.id}" type="button"><span class="role-check">${active ? "✓" : "＋"}</span><strong>${role.icon} ${escapeHtml(role.name)}</strong><p>${escapeHtml(role.description)}${active && filled ? `<br><b>${filled}/${role.fields.length} 项背景已填写</b>` : ""}</p></button>`;
  }).join("");
  if (!state.profile.selectedRoleIds.length) {
    editingProfileRoleId = null;
    $("#profileSection").innerHTML = `<div class="profile-empty"><div><div class="empty-planet">✦<span></span></div><h2>先定义这片宇宙</h2><p>选择一个或多个训练方向。问题仍然自由漂浮，AI 只在评分时自动调用最相关的背景。</p></div></div>`;
    return;
  }
  if (!state.profile.selectedRoleIds.includes(editingProfileRoleId)) editingProfileRoleId = state.profile.selectedRoleIds[0];
  renderProfileEditor(editingProfileRoleId);
}

function renderPreferenceLibrary() {
  const node = $("#preferenceLibrary"); if (!node) return;
  node.innerHTML = `<div class="preference-library-head"><div><p class="eyebrow">EXPRESSION MEMORY / 越练越像你</p><h2>我的表达偏好</h2><p>只有你确认保存的方向，才会用于之后的相似问题。</p></div><span class="memory-count">${state.preferences.length}</span></div>${state.preferences.length ? `<div class="preference-list">${state.preferences.map(item => `<article class="preference-card"><button class="preference-delete" data-delete-preference="${item.id}" title="删除偏好">×</button><small>${escapeHtml(item.role || "通用表达")} · 已使用 ${item.useCount || 0} 次</small><b>${escapeHtml(item.direction)}</b><p>来自：${escapeHtml(item.sourceQuestion || "一次表达练习")}</p></article>`).join("")}</div>` : `<div class="preference-empty">还没有保存的表达偏好。<br><small>采用 AI 重写版本后，可以把调整方向留在这里。</small></div>`}`;
}

$("#preferenceLibrary").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-preference]"); if (!button) return;
  if (!confirm("删除这条表达偏好？之后的回答将不再自动采用它。")) return;
  state.preferences = state.preferences.filter(item => item.id !== button.dataset.deletePreference); saveState(); renderPreferenceLibrary(); showToast("表达偏好已删除");
});

function renderProfileEditor(roleId) {
  const role = getRole(roleId); if (!role) return;
  const values = state.profile.roles[roleId] || {};
  const filled = role.fields.filter(([key]) => values[key]?.trim()).length;
  const percent = Math.round(filled / role.fields.length * 100);
  $("#profileSection").innerHTML = `<div class="section-title"><span>STEP 02</span><h2>补充真实背景</h2><small>${percent}%</small></div>
    <div class="profile-tabs">${state.profile.selectedRoleIds.map(id => `<button type="button" class="profile-tab ${id===roleId?"active":""}" data-profile-role="${id}">${escapeHtml(getRole(id)?.name || "自定义")}</button>`).join("")}</div>
    <div class="profile-tip"><b>${role.icon} 正在设置：${escapeHtml(role.name)}</b>先填“沟通对象、事情背景、希望结果”即可开始；其他信息可以在练习中慢慢补充。</div>
    <div class="profile-progress"><i style="width:${percent}%"></i></div>
    <form id="profileForm" data-role="${roleId}"><div class="profile-fields">${role.fields.map(([key,label,placeholder],index) => `<label class="profile-field ${index >= 4 ? "full" : ""}"><span>${escapeHtml(label)}</span><textarea name="${key}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(values[key] || "")}</textarea></label>`).join("")}</div>
    <div class="paste-context"><h3>或者，直接把资料贴进来</h3><p>可以粘贴简历、聊天背景、人物关系或事情经过。AI 会先整理到上面的栏目中，由你确认后再保存。</p><textarea id="rawContext" placeholder="把现有资料完整粘贴到这里……">${escapeHtml(values.rawContext || "")}</textarea><div class="paste-actions"><button type="button" id="organizeContext">AI 帮我整理 ↗</button><small>整理结果不会自动覆盖<br>你已经保存的内容</small></div></div>
    <button class="save-context" type="submit">保存这份背景资料 ✓</button></form>`;
}

$("#customRoleForm").addEventListener("submit", event => {
  event.preventDefault(); const input = $("#customRoleName"); const name = input.value.trim();
  if (!name) return showToast("先写下训练方向的名称");
  const id = `custom-${crypto.randomUUID()}`;
  state.profile.customRoles.push({ id, name }); state.profile.selectedRoleIds.push(id); editingProfileRoleId = id;
  input.value = ""; saveState(); renderSettings(); showToast("新的训练方向已加入宇宙");
});

$("#roleGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-role-toggle]"); if (!button) return;
  const id = button.dataset.roleToggle; const index = state.profile.selectedRoleIds.indexOf(id);
  if (index >= 0) state.profile.selectedRoleIds.splice(index,1); else { state.profile.selectedRoleIds.push(id); editingProfileRoleId = id; }
  saveState(); renderSettings();
});

$("#profileSection").addEventListener("click", async event => {
  const tab = event.target.closest("[data-profile-role]");
  if (tab) { editingProfileRoleId = tab.dataset.profileRole; renderProfileEditor(editingProfileRoleId); return; }
  if (!event.target.closest("#organizeContext")) return;
  const form = $("#profileForm"); const rawContext = $("#rawContext").value.trim();
  if (!rawContext) return showToast("先粘贴一些资料");
  const button = event.target.closest("#organizeContext"); button.disabled = true; button.textContent = "正在整理……";
  try {
    const role = getRole(form.dataset.role);
    const response = await fetch("/.netlify/functions/evaluate-answer", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ action:"organize-context", role:role.name, rawContext, fields:role.fields.map(([key,label]) => ({key,label})) }) });
    const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || "整理失败");
    Object.entries(result.fields || {}).forEach(([key,value]) => { const field = form.elements.namedItem(key); if (field && value && !field.value.trim()) field.value = value; });
    showToast("已经整理好了，请确认后保存");
  } catch (error) { showToast(error.message || "暂时无法整理资料"); }
  finally { button.disabled = false; button.textContent = "AI 帮我整理 ↗"; }
});

$("#profileSection").addEventListener("submit", event => {
  if (!event.target.matches("#profileForm")) return; event.preventDefault();
  const form = event.target; const role = getRole(form.dataset.role); const values = state.profile.roles[role.id] || {};
  role.fields.forEach(([key]) => values[key] = form.elements.namedItem(key).value.trim()); values.rawContext = $("#rawContext").value.trim();
  state.profile.roles[role.id] = values; saveState(); renderSettings(); showToast("背景资料已保存");
});

function renderAnswerForm(question) {
  activeQuestion = question; answerMode = "text"; activeRoleId = detectRole(question);
  matchedPreferences = matchPreferences(question, activeRoleId); useMatchedPreferences = true;
  pendingAnswer = "";
  const history = state.records.filter(record => record.questionId === question.id);
  const attemptNumber = question.count + 1;
  refs.answerStage.innerHTML = `<p class="eyebrow">SAY IT YOUR WAY / 先说出你的版本</p>
    <div class="answer-question"><h2>${escapeHtml(question.text)}</h2>${question.scene || question.audience ? `<p>${escapeHtml(question.scene || "自由场景")} · 说给 ${escapeHtml(question.audience || "一般听众")}</p>` : ""}</div>
    ${state.profile.selectedRoleIds.length ? `<div class="role-detect"><b>AI 判断本题更接近</b><select id="answerRole"><option value="general">仅做通用表达评价</option>${state.profile.selectedRoleIds.map(id => `<option value="${id}" ${id===activeRoleId?"selected":""}>${escapeHtml(getRole(id)?.name || "自定义方向")}</option>`).join("")}</select></div>` : `<div class="role-detect"><b>当前使用通用表达评价</b><span>可在“宇宙设定”中添加训练方向</span></div>`}
    <div id="preferenceHint">${preferenceHintHtml()}</div>
    <div class="answer-tools"><div class="input-switch"><button class="mode-button active" data-mode="text">✎ 文字回答</button><button class="mode-button" data-mode="voice">◉ 语音输入</button></div>
    <button class="history-peek" id="toggleHistory" ${history.length ? "" : "disabled"}>↶ ${history.length ? `快速查看过往作答 · ${history.length}` : "还没有过往作答"}</button></div>
    <div class="answer-history" id="answerHistory">${history.slice(0,5).map((record,index) => `<article><b>第 ${question.count-index} 次 · ${record.total} 分</b><small>${new Date(record.createdAt).toLocaleDateString("zh-CN")}</small><p>${escapeHtml(record.answer)}</p></article>`).join("")}</div>
    <div class="attempt-label">这是你回答这个问题的 <b>第 ${attemptNumber} 次</b></div>
    <div id="inputArea"><textarea class="answer-editor" id="answerText" placeholder="第 ${attemptNumber} 次回答：不用急着说得完美，先把真实的想法写下来……"></textarea></div>
    <button class="rough-button coral wide" id="submitAnswer">交给 AI 看看 ↗</button>`;
}
function preferenceHintHtml() {
  if (!matchedPreferences.length) return "";
  return `<div class="preference-hint ${useMatchedPreferences ? "" : "disabled"}"><span>✦</span><div><b>找到 ${matchedPreferences.length} 条相似表达偏好</b><p>${matchedPreferences.map(item => escapeHtml(item.direction)).join(" · ")}</p></div><button type="button" id="togglePreferences">${useMatchedPreferences ? "本次使用 ✓" : "本次不使用"}</button></div>`;
}
function openAnswer(question) { renderAnswerForm(question); refs.answerDrawer.classList.add("open"); refs.answerDrawer.setAttribute("aria-hidden", "false"); }

refs.answerStage.addEventListener("change", event => {
  if (!event.target.matches("#answerRole")) return;
  activeRoleId = event.target.value; matchedPreferences = matchPreferences(activeQuestion, activeRoleId); useMatchedPreferences = true;
  $("#preferenceHint").innerHTML = preferenceHintHtml();
});

refs.answerStage.addEventListener("click", event => {
  const mode = event.target.closest("[data-mode]");
  if (mode) {
    stopSpeechRecognition();
    answerMode = mode.dataset.mode; $$(".mode-button", refs.answerStage).forEach(b => b.classList.toggle("active", b === mode));
    const attemptNumber = activeQuestion.count + 1;
    $("#inputArea").innerHTML = answerMode === "text" ? `<textarea class="answer-editor" id="answerText" placeholder="第 ${attemptNumber} 次回答：不用急着说得完美，先把真实的想法写下来……"></textarea>` : `<div class="voice-box"><button class="voice-pulse" id="recordButton" aria-label="开始语音输入">●</button><b id="voiceStatus">点击开始说话</b><p id="voiceHint">首次使用时，浏览器会请求麦克风权限</p></div><textarea class="answer-editor" id="answerText" placeholder="第 ${attemptNumber} 次回答：语音转写会实时出现在这里，你可以继续修改……"></textarea>`;
    return;
  }
  if (event.target.closest("#recordButton")) {
    toggleSpeechRecognition();
  }
  if (event.target.closest("#toggleHistory")) {
    const panel = $("#answerHistory");
    panel.classList.toggle("open");
    event.target.closest("#toggleHistory").classList.toggle("active", panel.classList.contains("open"));
  }
  if (event.target.closest("#togglePreferences")) { useMatchedPreferences = !useMatchedPreferences; $("#preferenceHint").innerHTML = preferenceHintHtml(); }
  if (event.target.closest("#submitAnswer")) submitAnswer();
  if (event.target.closest("#retryScore")) submitAnswer(pendingAnswer);
  if (event.target.closest("#practiceAgain")) renderAnswerForm(activeQuestion);
  if (event.target.closest("#practiceFromRecord") && activeQuestion) renderAnswerForm(activeQuestion);
  if (event.target.closest("#copyAnswer")) { navigator.clipboard?.writeText($("#optimizedText").textContent); showToast("优化表达已复制"); }
  if (event.target.closest("#refineAnswer")) refineAnswer();
  if (event.target.closest("#keepOriginalVersion")) { refinementDraft = null; renderResult(currentFeedbackRecord); }
  if (event.target.closest("#continueRefining")) { $("#refineDirection")?.focus(); }
  if (event.target.closest("#adoptRefinement")) adoptRefinement();
  if (event.target.closest("#savePreference")) saveCurrentPreference();
  if (event.target.closest("#skipPreference")) { refinementDraft = null; renderResult(currentFeedbackRecord); showToast("已采用新版，本次不保存偏好"); }
});

function setVoiceState(status, hint, running = false) {
  const button = $("#recordButton");
  const statusNode = $("#voiceStatus");
  const hintNode = $("#voiceHint");
  if (!button || !statusNode || !hintNode) return;
  button.textContent = running ? "■" : "●";
  button.setAttribute("aria-label", running ? "停止语音输入" : "开始语音输入");
  button.classList.toggle("recording", running);
  statusNode.textContent = status;
  hintNode.textContent = hint;
}

function stopSpeechRecognition() {
  if (speechRecognition && speechIsRunning) {
    speechIsRunning = false;
    try { speechRecognition.stop(); } catch {}
  }
}

function toggleSpeechRecognition() {
  if (speechIsRunning) {
    stopSpeechRecognition();
    setVoiceState("转写已停止", "你可以修改文字，或再次点击继续说", false);
    return;
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    setVoiceState("当前浏览器不支持语音识别", "请使用最新版 Chrome 或 Edge，也可以直接输入文字", false);
    showToast("当前浏览器不支持语音识别");
    return;
  }
  const textarea = $("#answerText");
  let committedText = textarea.value.trim();
  speechRecognition = new Recognition();
  speechRecognition.lang = "zh-CN";
  speechRecognition.continuous = true;
  speechRecognition.interimResults = true;
  speechRecognition.maxAlternatives = 1;
  speechRecognition.onstart = () => {
    speechIsRunning = true;
    setVoiceState("正在听你说……", "点击方块停止；转写文字会实时出现在下方", true);
  };
  speechRecognition.onresult = event => {
    let interimText = "";
    for (let index = event.resultIndex; index < event.results.length; index++) {
      const transcript = event.results[index][0].transcript.trim();
      const simplified = toSimplifiedChinese(transcript);
      if (event.results[index].isFinal) committedText = `${committedText}${committedText ? "，" : ""}${simplified}`;
      else interimText += simplified;
    }
    textarea.value = `${committedText}${interimText ? `${committedText ? "，" : ""}${interimText}` : ""}`;
    textarea.scrollTop = textarea.scrollHeight;
  };
  speechRecognition.onerror = event => {
    speechIsRunning = false;
    const messages = {
      "not-allowed": ["没有获得麦克风权限", "请在浏览器地址栏允许麦克风后重试"],
      "service-not-allowed": ["语音服务不可用", "请检查浏览器语音识别权限"],
      "no-speech": ["暂时没有听到声音", "靠近麦克风，再点击一次试试"],
      "audio-capture": ["找不到可用麦克风", "请检查电脑的麦克风设备"],
      "network": ["语音识别网络异常", "请检查网络后重试"]
    };
    const [status, hint] = messages[event.error] || ["语音识别中断", "请点击按钮重新开始"];
    setVoiceState(status, hint, false);
  };
  speechRecognition.onend = () => {
    const wasRunning = speechIsRunning;
    speechIsRunning = false;
    if (wasRunning) setVoiceState("转写完成，可以修改", "继续点击可以接着说", false);
  };
  try { speechRecognition.start(); }
  catch { setVoiceState("无法启动语音识别", "请刷新页面或检查麦克风权限", false); }
}

async function submitAnswer(answerOverride = "") {
  const text = answerOverride || $("#answerText")?.value.trim();
  if (!text) return showToast("先写下一点你的想法吧");
  activeRoleId = $("#answerRole")?.value || activeRoleId || "general";
  const activeRole = getRole(activeRoleId);
  const roleContext = activeRole ? getRoleContext(activeRoleId) : "";
  const preferences = activePreferencePayload();
  pendingAnswer = text;
  refs.answerStage.innerHTML = `<div class="loading-score"><div class="orbit-loader"></div><h2>正在听懂你的表达</h2><p>DeepSeek 正结合${activeRole ? `“${escapeHtml(activeRole.name)}”背景` : "六个通用维度"}阅读这段话……</p></div>`;
  try {
    const response = await fetch("/.netlify/functions/evaluate-answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: activeQuestion.text, answer: text, scene: activeQuestion.scene, audience: activeQuestion.audience, roleId: activeRoleId, role: activeRole?.name || "通用表达", roleContext, preferences })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "评分服务暂时不可用");
    const record = { id: crypto.randomUUID(), questionId: activeQuestion.id, question: activeQuestion.text, scene:activeQuestion.scene, audience:activeQuestion.audience, answer: text, optimized: result.optimized, strengths: result.strengths, improvement: result.improvement, roleInsight: result.roleInsight, roleId: activeRoleId, role: activeRole?.name || "通用表达", appliedPreferenceIds:preferences.map(item=>item.id), total: result.total, scores: result.scores, createdAt: Date.now() };
    preferences.forEach(applied => { const stored = state.preferences.find(item => item.id === applied.id); if (stored) stored.useCount = (stored.useCount || 0)+1; });
    state.records.unshift(record); activeQuestion.count += 1; activeQuestion.lastPracticed = Date.now(); saveState(); renderBubbles(); renderResult(record);
    pendingAnswer = "";
  } catch (error) {
    renderScoreError(error.message || "评分失败，请稍后重试");
  }
}

function renderResult(record) {
  currentFeedbackRecord = record; refinementDraft = null;
  const appliedDirections = (record.appliedPreferenceIds || []).map(id => state.preferences.find(item => item.id === id)?.direction).filter(Boolean);
  refs.answerStage.innerHTML = `<p class="eyebrow">AI FEEDBACK / 这一次，你说得怎么样</p>
    <span class="role-badge">本次方向 · ${escapeHtml(record.role || "通用表达")}</span>
    ${appliedDirections.length ? `<div class="applied-memory"><b>✦ 本次已参考你的表达偏好</b><p>${appliedDirections.map(escapeHtml).join(" · ")}</p></div>` : ""}
    <div class="result-header"><div class="big-score">${record.total}</div><div><h2>${record.total >= 80 ? "已经很有力量了" : "意思到了，再清楚一点"}</h2><p>综合六个表达维度得出</p></div></div>
    <div class="mini-scores">${record.scores.map(s => `<div class="mini-score">${s.name}<b>${s.value}/10</b></div>`).join("")}</div>
    <div class="feedback-block"><h3>✓ 做得好的地方</h3><p>${escapeHtml(record.strengths || "核心意思明确，表达中已经形成了可追踪的思路。")}</p></div>
    <div class="feedback-block"><h3>○ 最值得改进的一点</h3><p>${escapeHtml(record.improvement || "可以补充更具体的例子，并进一步压缩重复信息。")}</p></div>
    ${record.roleInsight ? `<div class="feedback-block"><h3>◎ 针对“${escapeHtml(record.role)}”的提醒</h3><p>${escapeHtml(record.roleInsight)}</p></div>` : ""}
    <div class="feedback-block highlight"><h3>更清楚的表达方式</h3><p id="optimizedText">${escapeHtml(record.optimized)}</p></div>
    <div class="refine-panel"><div class="refine-title"><span>↻</span><div><h3>这版还可以怎么调整？</h3><p>只说方向，AI 会保留事实和原意重新表达。</p></div></div><textarea id="refineDirection" maxlength="500" placeholder="例如：语气更坚定，不要解释太多；先表示理解，再说明自己的边界。"></textarea><button class="refine-submit" id="refineAnswer">按这个方向重新生成 ↗</button></div>
    <div class="result-actions"><button class="rough-button yellow" id="copyAnswer">复制优化表达</button><button class="rough-button coral" id="practiceAgain">再说一次 ↗</button></div>`;
}

async function refineAnswer() {
  const direction = $("#refineDirection")?.value.trim();
  if (!direction) return showToast("先写下你希望调整的方向");
  const record = currentFeedbackRecord; if (!record) return;
  const button = $("#refineAnswer"); button.disabled = true; button.textContent = "正在按你的方向重写……";
  try {
    const response = await fetch("/.netlify/functions/evaluate-answer", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ action:"refine-answer", question:record.question, answer:record.answer, currentOptimized:record.optimized, direction, roleId:record.roleId, role:record.role, roleContext:getRoleContext(record.roleId), preferences:activePreferencePayload() }) });
    const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || "重新生成失败");
    refinementDraft = { direction, optimized:result.optimized, changeSummary:result.changeSummary || "已根据你的方向重新调整表达" };
    renderRefinementComparison(record, refinementDraft);
  } catch (error) { showToast(error.message || "暂时无法重新生成"); button.disabled = false; button.textContent = "按这个方向重新生成 ↗"; }
}

function renderRefinementComparison(record, draft) {
  refs.answerStage.innerHTML = `<p class="eyebrow">YOUR DIRECTION / 按你的方向再来一版</p><span class="role-badge">${escapeHtml(record.role || "通用表达")}</span>
    <div class="refine-note"><b>你希望：</b>${escapeHtml(draft.direction)}<small>${escapeHtml(draft.changeSummary)}</small></div>
    <div class="version-stack"><article><header><b>原优化版本</b><span>VERSION A</span></header><p>${escapeHtml(record.optimized)}</p></article><article class="preferred-version"><header><b>按建议生成</b><span>VERSION B ✦</span></header><p id="optimizedText">${escapeHtml(draft.optimized)}</p></article></div>
    <div class="refine-panel compact"><h3>还想继续调整？</h3><textarea id="refineDirection" maxlength="500" placeholder="继续补充方向……">${escapeHtml(draft.direction)}</textarea><button class="refine-submit" id="refineAnswer">继续重新生成 ↗</button></div>
    <div class="result-actions three"><button class="rough-button" id="keepOriginalVersion">保留原版</button><button class="rough-button yellow" id="continueRefining">继续调整</button><button class="rough-button coral" id="adoptRefinement">采用新版 ✓</button></div>`;
}

function adoptRefinement() {
  if (!currentFeedbackRecord || !refinementDraft) return;
  currentFeedbackRecord.optimized = refinementDraft.optimized;
  currentFeedbackRecord.refinementDirection = refinementDraft.direction;
  saveState(); renderRecords();
  refs.answerStage.innerHTML = `<div class="preference-confirm"><div class="memory-mark">✦</div><p class="eyebrow">MAKE IT YOURS / 新版已采用</p><h2>要让 AI 记住<br>这个表达方向吗？</h2><div class="remember-card"><b>${escapeHtml(refinementDraft.direction)}</b><p>以后遇到与“${escapeHtml(currentFeedbackRecord.role || "通用表达")}”相关的相似问题时，AI 会优先参考它。</p></div><div class="result-actions"><button class="rough-button" id="skipPreference">仅本次采用</button><button class="rough-button coral" id="savePreference">保存为表达偏好 ✓</button></div></div>`;
}

function saveCurrentPreference() {
  if (!currentFeedbackRecord || !refinementDraft) return;
  state.preferences.unshift({ id:crypto.randomUUID(), roleId:currentFeedbackRecord.roleId || "general", role:currentFeedbackRecord.role || "通用表达", direction:refinementDraft.direction, sourceQuestion:currentFeedbackRecord.question, scene:currentFeedbackRecord.scene || "", audience:currentFeedbackRecord.audience || "", example:refinementDraft.optimized, useCount:0, createdAt:Date.now() });
  saveState(); const record=currentFeedbackRecord; refinementDraft=null; renderResult(record); showToast("已经记住，下次相似问题会自动采用");
}

function renderScoreError(message) {
  refs.answerStage.innerHTML = `<div class="score-error"><div class="error-mark">!</div><p class="eyebrow">SOMETHING WENT WRONG / 评分没有丢</p><h2>这次没评上，回答还在</h2><p>${escapeHtml(message)}</p><div class="result-actions"><button class="rough-button yellow" id="retryScore">重新评分</button><button class="rough-button coral" id="practiceAgain">返回修改</button></div></div>`;
}

function renderRecords() {
  const avg = state.records.length ? Math.round(state.records.reduce((s,r)=>s+r.total,0)/state.records.length) : 0;
  $("#recordSummary").innerHTML = `<div class="summary-chip">共练习 ${state.records.length} 次</div><div class="summary-chip">平均 ${avg || "--"} 分</div><div class="summary-chip">练过 ${new Set(state.records.map(r=>r.questionId)).size} 个问题</div>`;
  $("#recordList").innerHTML = state.records.length ? state.records.map(r => `<article class="record-card" data-record="${r.id}" role="button" tabindex="0"><div class="record-score">${r.total}</div><small>${new Date(r.createdAt).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</small><span class="role-badge">${escapeHtml(r.role || "通用表达")}</span><h3>${escapeHtml(r.question)}</h3><p>${escapeHtml(r.answer)}</p><footer><span>清晰 ${r.scores[0].value}/10</span><span class="record-link">查看完整反馈 ↗</span></footer></article>`).join("") : `<div class="empty-list">还没有练习记录。<br />去宇宙里选一个问题，说出第一遍吧。</div>`;
}

function openRecordDetail(record) {
  activeQuestion = state.questions.find(question => question.id === record.questionId) || null;
  currentFeedbackRecord = record; refinementDraft = null; activeRoleId = record.roleId || "general";
  matchedPreferences = matchPreferences({ text:record.question, scene:record.scene || "", audience:record.audience || "" }, activeRoleId); useMatchedPreferences = true;
  const appliedDirections = (record.appliedPreferenceIds || []).map(id => state.preferences.find(item => item.id === id)?.direction).filter(Boolean);
  refs.answerStage.innerHTML = `<p class="eyebrow">PRACTICE DETAIL / 完整作答反馈</p>
    <span class="role-badge">本次方向 · ${escapeHtml(record.role || "通用表达")}</span>
    ${appliedDirections.length ? `<div class="applied-memory"><b>✦ 本次参考的表达偏好</b><p>${appliedDirections.map(escapeHtml).join(" · ")}</p></div>` : ""}
    <div class="record-detail-heading"><div><small>${new Date(record.createdAt).toLocaleString("zh-CN")}</small><h2>${escapeHtml(record.question)}</h2></div><div class="big-score">${record.total}</div></div>
    <div class="mini-scores">${record.scores.map(score => `<div class="mini-score">${score.name}<b>${score.value}/10</b></div>`).join("")}</div>
    <div class="feedback-block original-answer"><h3>你的原回答</h3><p>${escapeHtml(record.answer)}</p></div>
    <div class="feedback-block"><h3>✓ 做得好的地方</h3><p>${escapeHtml(record.strengths || "核心意思明确，表达中已经形成了可追踪的思路，听众能够理解你想传递的主要观点。")}</p></div>
    <div class="feedback-block"><h3>○ 最值得改进的一点</h3><p>${escapeHtml(record.improvement || "可以补充更具体的例子，并进一步压缩重复信息，让重点更早出现。")}</p></div>
    ${record.roleInsight ? `<div class="feedback-block"><h3>◎ 针对“${escapeHtml(record.role)}”的提醒</h3><p>${escapeHtml(record.roleInsight)}</p></div>` : ""}
    <div class="feedback-block highlight"><h3>更清楚的表达方式</h3><p>${escapeHtml(record.optimized)}</p></div>
    <div class="refine-panel"><div class="refine-title"><span>↻</span><div><h3>对这版提出调整方向</h3><p>历史回答也可以继续调优，并沉淀成表达偏好。</p></div></div><textarea id="refineDirection" maxlength="500" placeholder="例如：更简洁；语气坚定一点；先共情再提出要求。"></textarea><button class="refine-submit" id="refineAnswer">按这个方向重新生成 ↗</button></div>
    ${activeQuestion ? `<button class="rough-button coral wide" id="practiceFromRecord">再练习这个问题 ↗</button>` : ""}`;
  refs.answerDrawer.classList.add("open"); refs.answerDrawer.setAttribute("aria-hidden","false");
}
function renderAbility() {
  const avg = state.records.length ? Math.round(state.records.reduce((s,r)=>s+r.total,0)/state.records.length) : null;
  $("#averageScore").textContent = avg ?? "--";
  const values = dimensions.map((name,i) => ({name, value: state.records.length ? (state.records.reduce((s,r)=>s+r.scores[i].value,0)/state.records.length).toFixed(1) : 0}));
  $("#abilityBars").innerHTML = `<h2>六维表达观察</h2>${values.map(v=>`<div class="ability-row"><span>${v.name}</span><div class="bar-track"><div class="bar-fill" style="width:${v.value*10}%"></div></div><b>${v.value}</b></div>`).join("")}`;
  const practiced = new Set(state.records.map(r=>r.questionId)).size;
  $("#practiceStats").innerHTML = `<div class="stat-note"><strong>${state.records.length}</strong><span>累计练习次数</span></div><div class="stat-note"><strong>${practiced}</strong><span>练过的问题</span></div><div class="stat-note"><strong>${state.questions.length}</strong><span>宇宙里的问题</span></div>`;
}

function cameraBounds() {
  const rect = refs.space.getBoundingClientRect();
  return { minX:Math.min(-80, rect.width-worldSize.width-80), maxX:80, minY:Math.min(-80, rect.height-worldSize.height-80), maxY:80 };
}
function applyCamera(animate = false) {
  const bounds = cameraBounds();
  camera.x = clamp(camera.x, bounds.minX, bounds.maxX);
  camera.y = clamp(camera.y, bounds.minY, bounds.maxY);
  refs.world.style.transition = animate ? "transform .65s cubic-bezier(.2,.8,.2,1)" : "none";
  refs.world.style.transform = `translate3d(${camera.x}px,${camera.y}px,0)`;
  if (animate) setTimeout(() => refs.world.style.transition = "none", 700);
}
function recenterUniverse(animate = true) {
  const rect = refs.space.getBoundingClientRect();
  camera.x = rect.width/2 - worldSize.width*.4;
  camera.y = rect.height/2 - worldSize.height*.34;
  applyCamera(animate);
  state.camera = { ...camera }; saveState();
}
function centerQuestionInView(question, animate = true) {
  const rect = refs.space.getBoundingClientRect();
  camera.x = rect.width/2 - worldSize.width*question.x/100 - 100;
  camera.y = rect.height/2 - worldSize.height*question.y/100 - 75;
  applyCamera(animate); state.camera = { ...camera }; saveState();
}
function setupUniversePan() {
  const resizeWorld = () => {
    const rect = refs.space.getBoundingClientRect();
    worldSize = { width:Math.max(2400, Math.round(rect.width*3)), height:Math.max(1600, Math.round(rect.height*2.5)) };
    refs.world.style.width = `${worldSize.width}px`; refs.world.style.height = `${worldSize.height}px`;
    if (!worldInitialized && state.camera) camera = { x:Number(state.camera.x)||0, y:Number(state.camera.y)||0 };
    else if (!worldInitialized) { camera.x = rect.width/2-worldSize.width*.4; camera.y = rect.height/2-worldSize.height*.34; }
    worldInitialized = true;
    applyCamera();
  };
  resizeWorld();
  window.addEventListener("resize", resizeWorld);
  refs.space.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.target.closest(".question-bubble,.question-launcher,.pan-guide,.empty-state,.search-empty")) return;
    panState = { startX:event.clientX, startY:event.clientY, cameraX:camera.x, cameraY:camera.y, moved:false, pointerId:event.pointerId };
    refs.space.classList.add("panning"); refs.space.setPointerCapture?.(event.pointerId);
  });
  window.addEventListener("pointermove", event => {
    if (!panState) return;
    const dx = event.clientX-panState.startX, dy = event.clientY-panState.startY;
    if (Math.hypot(dx,dy)>4) panState.moved = true;
    camera.x = panState.cameraX+dx; camera.y = panState.cameraY+dy; applyCamera();
  });
  window.addEventListener("pointerup", () => {
    if (!panState) return;
    refs.space.classList.remove("panning");
    if (panState.moved) { state.camera = { ...camera }; saveState(); }
    panState = null;
  });
  $("#recenterUniverse").addEventListener("click", () => recenterUniverse(true));
  refs.space.addEventListener("keydown", event => {
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
    event.preventDefault(); const step = event.shiftKey ? 220 : 90;
    if (event.key === "ArrowLeft") camera.x += step;
    if (event.key === "ArrowRight") camera.x -= step;
    if (event.key === "ArrowUp") camera.y += step;
    if (event.key === "ArrowDown") camera.y -= step;
    applyCamera(); state.camera = { ...camera }; saveState();
  });
}

let dragState = null;
refs.bubbleField.addEventListener("pointerdown", event => {
  const bubble = event.target.closest("[data-question]");
  if (!bubble || bubble.classList.contains("editing") || event.target.closest("button,textarea,.bubble-actions")) return;
  const fieldRect = refs.bubbleField.getBoundingClientRect();
  dragState = { bubble, id: bubble.dataset.question, startX: event.clientX, startY: event.clientY, left: bubble.offsetLeft, top: bubble.offsetTop, fieldRect, moved: false };
  bubble.classList.add("dragging");
  bubble.setPointerCapture?.(event.pointerId);
});
window.addEventListener("pointermove", event => {
  if (!dragState) return;
  const dx = event.clientX - dragState.startX;
  const dy = event.clientY - dragState.startY;
  if (Math.hypot(dx, dy) > 5) dragState.moved = true;
  const maxLeft = dragState.fieldRect.width - dragState.bubble.offsetWidth - 10;
  const maxTop = dragState.fieldRect.height - dragState.bubble.offsetHeight - 10;
  const left = Math.max(10, Math.min(maxLeft, dragState.left + dx));
  const top = Math.max(10, Math.min(maxTop, dragState.top + dy));
  dragState.bubble.style.left = `${left}px`;
  dragState.bubble.style.top = `${top}px`;
});
window.addEventListener("pointerup", () => {
  if (!dragState) return;
  const { bubble, id, fieldRect, moved } = dragState;
  bubble.classList.remove("dragging");
  if (moved) {
    bubble.dataset.justDragged = "true";
    const question = state.questions.find(q => q.id === id);
    question.x = bubble.offsetLeft / fieldRect.width * 100;
    question.y = bubble.offsetTop / fieldRect.height * 100;
    saveState();
    setTimeout(() => delete bubble.dataset.justDragged, 80);
  }
  dragState = null;
});

function setupTrailEffect() {
  const canvas = $("#trailCanvas");
  const context = canvas.getContext("2d");
  const waves = [];
  let lastPoint = null;
  function resize() { const rect = canvas.getBoundingClientRect(); const ratio = Math.min(devicePixelRatio || 1, 2); canvas.width = rect.width * ratio; canvas.height = rect.height * ratio; context.setTransform(ratio,0,0,ratio,0,0); }
  function addWave(event) {
    const rect = canvas.getBoundingClientRect();
    const point = { x:event.clientX-rect.left, y:event.clientY-rect.top };
    if (!lastPoint || Math.hypot(point.x-lastPoint.x, point.y-lastPoint.y) > 18) {
      waves.push({ ...point, age:0, size:4, bend:(Math.random()-.5)*16 });
      lastPoint = point;
      if (waves.length > 46) waves.shift();
    }
  }
  function draw() {
    const rect = canvas.getBoundingClientRect();
    context.clearRect(0,0,rect.width,rect.height);
    waves.forEach((wave, index) => {
      wave.age += .018; wave.size += .55;
      const alpha = Math.max(0, .52-wave.age);
      context.strokeStyle = `rgba(255,255,255,${alpha})`;
      context.lineWidth = 1.4;
      context.beginPath();
      context.arc(wave.x, wave.y, wave.size, Math.PI*.12, Math.PI*1.25);
      context.stroke();
      if (index % 4 === 0) { context.fillStyle=`rgba(255,216,61,${alpha*.8})`; context.fillRect(wave.x+wave.size*.65,wave.y-wave.size*.45,2.4,2.4); }
    });
    for (let i=waves.length-1;i>=0;i--) if(waves[i].age>.55) waves.splice(i,1);
    requestAnimationFrame(draw);
  }
  resize(); window.addEventListener("resize", resize); $("#spaceWrap").addEventListener("pointermove", addWave); draw();
}

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-view]");
  if (nav) { const name = nav.dataset.view; $$(".view").forEach(v=>v.classList.toggle("active",v.id===`${name}View`)); $$(".nav-tab").forEach(t=>t.classList.toggle("active",t.dataset.view===name)); closeSideNav(); if(name==="records")renderRecords(); if(name==="ability")renderAbility(); if(name==="settings")renderSettings(); }
  if (event.target.closest("#emptyAddBtn")) toggleLauncher(true);
  if (event.target.matches("[data-close-drawer]")) closeDrawer(refs.questionDrawer);
  if (event.target.matches("[data-close-answer]")) closeDrawer(refs.answerDrawer);
  const edit = event.target.closest("[data-edit]");
  const saveInline = event.target.closest("[data-save-inline]"); if(saveInline){event.stopPropagation();saveInlineQuestionEdit(saveInline.dataset.saveInline,saveInline.closest("[data-question]"));}
  const cancelInline = event.target.closest("[data-cancel-inline]"); if(cancelInline){event.stopPropagation();renderBubbles();}
  const del = event.target.closest("[data-delete]"); if(del){event.stopPropagation(); if(confirm("删除这个问题？历史练习记录会继续保留。")){state.questions=state.questions.filter(q=>q.id!==del.dataset.delete);saveState();renderBubbles();showToast("问题已删除，历史记录仍然保留");}}
  if(edit){event.stopPropagation();startInlineQuestionEdit(edit.dataset.edit,edit.closest("[data-question]"));}
  const bubble = event.target.closest("[data-question]"); if(bubble && !edit && !del && !saveInline && !cancelInline && !bubble.classList.contains("editing") && !bubble.dataset.justDragged) openAnswer(state.questions.find(q=>q.id===bubble.dataset.question));
});
function openSideNav() { $("#sideNav").classList.add("open"); $("#sideScrim").classList.add("open"); $("#sideNav").setAttribute("aria-hidden","false"); }
function closeSideNav() { $("#sideNav").classList.remove("open"); $("#sideScrim").classList.remove("open"); $("#sideNav").setAttribute("aria-hidden","true"); }
$("#menuTrigger").addEventListener("click", openSideNav);
$("#collapseNav").addEventListener("click", closeSideNav);
$("#sideScrim").addEventListener("click", closeSideNav);
$("#recordList").addEventListener("click", event => {
  const card = event.target.closest("[data-record]");
  if (card) openRecordDetail(state.records.find(record => record.id === card.dataset.record));
});
$("#recordList").addEventListener("keydown", event => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-record]")) {
    event.preventDefault(); openRecordDetail(state.records.find(record => record.id === event.target.dataset.record));
  }
});
refs.search.addEventListener("input", () => {
  renderBubbles();
  const query = refs.search.value.trim().toLowerCase();
  const match = query && state.questions.find(question => `${question.text}${question.scene}${question.audience}`.toLowerCase().includes(query));
  if (match) centerQuestionInView(match, true);
});
document.addEventListener("keydown", e => { if(e.key === "Escape"){closeDrawer(refs.questionDrawer);closeDrawer(refs.answerDrawer);} });
refs.bubbleField.addEventListener("keydown", event => {
  if (event.target.matches(".bubble-inline-input")) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      const bubble = event.target.closest("[data-question]");
      saveInlineQuestionEdit(bubble.dataset.question, bubble);
    }
    if (event.key === "Escape") { event.preventDefault(); renderBubbles(); }
    return;
  }
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-question]")) {
    event.preventDefault();
    openAnswer(state.questions.find(q => q.id === event.target.dataset.question));
  }
});
setupUniversePan();
renderBubbles();
setupTrailEffect();
