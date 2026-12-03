const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const seedPosts = [
  { id: 1, title: '给生活留一点空白', slug: 'life-space', summary: '忙碌的日子里，也别忘了给自己留一小块什么都不做的时间。', category: '生活', tags: ['生活', '随笔'], status: 'published', views: 1286, comments: 4, pinned: false, cover: '留白', content_md: '# 给生活留一点空白\n\n忙碌的日子里，也别忘了给自己留一小块什么都不做的时间。' },
  { id: 2, title: '我的 Astro 入门记录', slug: 'astro-start', summary: '从零开始搭建静态博客的组件与内容集合心得。', category: '技术', tags: ['Astro', '前端'], status: 'published', views: 984, comments: 2, pinned: false, cover: 'Astro', content_md: '# 我的 Astro 入门记录\n\nAstro 的内容集合和静态构建很适合个人博客。' },
  { id: 3, title: '把博客折腾成喜欢的样子', slug: 'blog-design', summary: '配色、排版和微交互的整理。', category: '建站', tags: ['设计', '博客'], status: 'draft', views: 0, comments: 0, pinned: true, cover: 'Design', content_md: '# 让博客有温度\n\n清晰的层级、合适的留白。' },
  { id: 4, title: '用 CSS 做柔和渐变背景', slug: 'css-gradient', summary: '纯代码实现轻量氛围感背景。', category: '技术', tags: ['CSS'], status: 'published', views: 742, comments: 1, pinned: false, cover: 'CSS', content_md: '# 柔和渐变背景\n\n```css\nbackground: linear-gradient(135deg, #eee, #ccc);\n```' }
];
const readJSON = (key, fallback) => {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch { return fallback; }
};
const state = {
  posts: readJSON('hxs-posts', seedPosts),
  categories: readJSON('hxs-categories', ['生活', '技术', '建站', '随笔']),
  tags: readJSON('hxs-tags', ['生活', '随笔', 'Astro', '前端', '设计', '博客', 'CSS']),
  comments: readJSON('hxs-comments', [
    { id: 1, name: '星空信使', article: '给生活留一点空白', content: '这篇文章让我想起需要慢下来。', status: 'pending', time: '12分钟前' },
    { id: 2, name: '小鹿', article: '我的 Astro 入门记录', content: '感谢分享，刚好在入门。', status: 'approved', time: '2小时前' },
    { id: 3, name: '访客', article: '用 CSS 做柔和渐变背景', content: '渐变效果很舒服。', status: 'pending', time: '昨天' }
  ]),
  users: readJSON('hxs-users', [
    { name: '花生', email: 'hello@hxs.blog', role: '管理员', articles: 14, status: '正常' },
    { name: '小明', email: 'xiaoming@example.com', role: '作者', articles: 3, status: '正常' },
    { name: '访客A', email: 'guest@example.com', role: '访客', articles: 0, status: '禁用' }
  ]),
  media: readJSON('hxs-media', [['春日来信', 'JPG', 'images.jpg'], ['傍晚散步', 'PNG', 'walk.png'], ['书架记录', 'WEBP', 'books.webp'], ['窗口植物', 'JPG', 'plant.jpg'], ['夜空与星', 'PNG', 'night.png']]),
  currentView: 'dashboard', editing: null, dirty: false, autoSaveTimer: null
};

function persist(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { console.error('保存失败', error); toast('浏览器存储不可用，请检查隐私设置'); } }
function save() { persist('hxs-posts', state.posts); }
function toast(text, success = false) {
  const el = $('#toast'); if (!el) return;
  el.textContent = text; el.className = `toast show${success ? ' success' : ''}`;
  window.setTimeout(() => { el.className = 'toast'; }, 2400);
}
function esc(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
// Render a deliberately small Markdown subset after escaping all source HTML.
function markdown(source = '') {
  let html = esc(source);
  html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code}</code></pre>`)
    .replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>')
    .replace(/^- (.*)$/gm, '<li>$1</li>').replace(/\n/g, '<br>');
  return html;
}
function navigate(view) {
  state.currentView = view;
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  $('.sidebar')?.classList.remove('open');
  const content = $('#content'); if (!content) return;
  content.className = 'content page-enter';
  const renderers = { dashboard: renderDashboard, posts: renderPosts, categories: renderCategories, tags: renderTags, comments: renderComments, media: renderMedia, users: renderUsers, settings: renderSettings };
  (renderers[view] || renderDashboard)(content);
}
function statCard(icon, title, value, view, bg = '#efefff', color = '#756bc8') {
  return `<article class="stat-card" onclick="navigate('${view}')"><div class="stat-top"><span class="stat-icon" style="--icon-bg:${bg};--icon:${color}">${icon}</span><h3>${title}</h3></div><strong>${value}</strong><a href="#" onclick="event.preventDefault();event.stopPropagation();navigate('${view}')">查看全部${title.replace('总数', '')} →</a></article>`;
}
function renderDashboard(content) {
  const drafts = state.posts.filter(post => post.status === 'draft').length;
  content.innerHTML = `<section class="welcome"><h1>欢迎回来，花生</h1><p>您的所有内容概览数据都在这里展示</p></section>
    <section class="stats-grid">${statCard('▤', '文章总数', state.posts.length, 'posts')}${statCard('▣', '草稿数量', drafts, 'posts', '#f1f2f4', '#92969f')}${statCard('◉', '评论总数', state.comments.length, 'comments', '#fff0ef', '#df7b70')}${statCard('♙', '用户总数', state.users.length, 'users', '#eaf7f1', '#55a57a')}</section>
    <h2 class="quick-title">快捷操作</h2><section class="quick-grid">
      <article class="quick-card"><span class="stat-icon">＋</span><button onclick="openEditor()"><h3>新建文章</h3><p>快速创建新的文章内容</p></button></article>
      <article class="quick-card"><span class="stat-icon">⌑</span><button onclick="navigate('categories')"><h3>分类管理</h3><p>管理文章分类目录</p></button></article>
      <article class="quick-card"><span class="stat-icon">⌗</span><button onclick="navigate('tags')"><h3>标签管理</h3><p>管理文章标签</p></button></article>
      <article class="quick-card"><span class="stat-icon">▧</span><button onclick="navigate('media')"><h3>媒体库</h3><p>上传和管理媒体文件</p></button></article>
    </section><div class="dashboard-actions"><button class="secondary" onclick="navigate('posts')">查看所有文章</button><button class="primary" onclick="openEditor()">新建文章</button></div>`;
}
function renderPosts(content) {
  content.innerHTML = `<div class="page-head"><div><h1>文章管理</h1><p>共 ${state.posts.length} 篇文章</p></div><button class="primary" onclick="openEditor()">＋ 新建文章</button></div>
    <div class="toolbar"><input id="postSearch" placeholder="搜索文章标题…"><select id="statusFilter"><option value="">全部状态</option><option value="published">已发布</option><option value="draft">草稿</option></select><select id="categoryFilter"><option value="">全部分类</option>${state.categories.map(item => `<option>${esc(item)}</option>`).join('')}</select><select id="sortFilter"><option value="new">最新创建</option><option value="old">最早创建</option><option value="views">浏览量</option></select></div>
    <div class="table-panel"><div class="table-wrap"><table><thead><tr><th><input id="selectAllPosts" type="checkbox" aria-label="全选"></th><th>标题</th><th>分类</th><th>标签</th><th>状态</th><th>浏览量</th><th>评论数</th><th>创建时间</th><th>更新时间</th><th>操作</th></tr></thead><tbody id="postRows"></tbody></table></div><div class="pagination"><span id="postTotal" style="margin-right:auto;color:#999;font-size:9px"></span><button aria-label="上一页">‹</button><button class="active">1</button><button aria-label="下一页">›</button></div></div>`;
  ['postSearch', 'statusFilter', 'categoryFilter', 'sortFilter'].forEach(id => $('#' + id).addEventListener('input', filterPosts));
  $('#selectAllPosts').onchange = event => $$('#postRows input[type=checkbox]').forEach(box => { box.checked = event.target.checked; });
  filterPosts();
}
function filterPosts() {
  const rows = $('#postRows'); if (!rows) return;
  const query = ($('#postSearch')?.value || '').toLowerCase();
  const status = $('#statusFilter')?.value || '', category = $('#categoryFilter')?.value || '', sort = $('#sortFilter')?.value || 'new';
  const posts = state.posts.filter(post => post.title.toLowerCase().includes(query) && (!status || post.status === status) && (!category || post.category === category));
  if (sort === 'views') posts.sort((a, b) => b.views - a.views);
  if (sort === 'old') posts.reverse();
  $('#postTotal').textContent = `共 ${posts.length} 条`;
  rows.innerHTML = posts.map(post => `<tr><td><input type="checkbox" aria-label="选择文章"></td><td><div class="post-title"><span class="cover-mini">${esc(post.cover || post.title[0])}</span><span><strong>${esc(post.title)}</strong><small>${esc(post.slug)}</small></span></div></td><td>${esc(post.category)}</td><td>${post.tags.map(tag => `<span class="tag">${esc(tag)}</span>`).join('')}</td><td><span class="status ${post.status}">${post.status === 'published' ? '已发布' : '草稿'}</span></td><td>${post.views || 0}</td><td>${post.comments || 0}</td><td>2026-06-18</td><td>刚刚</td><td class="row-actions"><button title="编辑" onclick="openEditor(${post.id})">✎</button><button title="预览" onclick="previewPost(${post.id})">◉</button><button title="置顶" onclick="togglePin(${post.id})">⌃</button><button title="删除" onclick="confirmDelete('文章',()=>deletePost(${post.id}))">×</button></td></tr>`).join('') || '<tr><td colspan="10"><div class="empty">还没有文章，点击新建文章开始创作</div></td></tr>';
}
function togglePin(id) { const post = state.posts.find(item => item.id === id); if (!post) return; post.pinned = !post.pinned; save(); toast(post.pinned ? '已置顶' : '已取消置顶', true); }
function deletePost(id) { state.posts = state.posts.filter(post => post.id !== id); save(); navigate('posts'); toast('文章已删除', true); }
function previewPost(id) {
  const post = state.posts.find(item => item.id === id); if (!post) return;
  $('#previewArticle').innerHTML = `<span class="tag">${esc(post.category)}</span><h1>${esc(post.title)}</h1><p>${esc(post.summary)}</p>${markdown(post.content_md || '')}`;
  $('#previewModal').showModal();
}
function openEditor(id) {
  state.editing = id ? state.posts.find(post => post.id === id) : null;
  const post = state.editing || { title: '', summary: '', cover: '', category: state.categories[0] || '生活', tags: [], status: 'draft', pinned: false, commentsEnabled: true, slug: '', seoTitle: '', seoDesc: '', content_md: '' };
  state.dirty = false;
  const content = $('#content'); content.className = 'content page-enter';
  content.innerHTML = `<div class="editor-page"><header class="editor-top"><div class="editor-left"><button class="back-btn" onclick="leaveEditor()">←</button><strong>${id ? '编辑文章' : '新建文章'}</strong><span id="saveState" class="save-state saved">已保存</span></div><div class="editor-actions"><button class="secondary" onclick="saveDraft()">存草稿</button><button class="secondary" onclick="previewEditor()">预览</button><button class="primary" onclick="publishPost()">发布</button></div></header>
    <div class="editor-body"><main class="editor-main"><input id="postTitle" class="title-input" value="${esc(post.title)}" placeholder="请输入文章标题…"><div class="editor-toolbar">
      <button onclick="wrapText('**','**')"><b>B</b></button><button onclick="wrapText('*','*')"><i>I</i></button><button onclick="wrapText('~~','~~')">S</button><span class="divider"></span><button onclick="insertText('# ')">H1</button><button onclick="insertText('## ')">H2</button><button onclick="insertText('### ')">H3</button><button onclick="insertText('> ')">“</button><button onclick="insertText('\\n```\\n\\n```')">&lt;/&gt;</button><button onclick="insertText('[链接](https://example.com)')">🔗</button><button onclick="document.getElementById('imageInput').click()">▧</button><button onclick="insertText('| 列1 | 列2 |\\n|---|---|\\n| 内容 | 内容 |')">▦</button><button onclick="insertText('- ')">☷</button><button onclick="insertText('1. ')">1.</button><button onclick="insertText('\\n---\\n')">—</button><input id="imageInput" type="file" accept="image/*" hidden><span class="divider"></span><button onclick="document.execCommand('undo')">↶</button><button onclick="document.execCommand('redo')">↷</button><span class="divider"></span><button id="editMode" class="active" onclick="setEditorMode('edit')">编辑</button><button id="splitMode" onclick="setEditorMode('split')">分屏</button><button id="previewMode" onclick="setEditorMode('preview')">预览</button></div>
      <div id="writePreview" class="write-preview"><textarea id="postContent" class="editor-textarea" spellcheck="false" placeholder="开始编写 Markdown…">${esc(post.content_md || '')}</textarea><div id="postPreview" class="preview-pane"></div></div></main>
      <aside class="settings-panel"><details class="setting-card" open><summary>封面图</summary><div class="cover-box">封面可在媒体库中管理</div><label>封面地址</label><input id="postCover" value="${esc(post.cover || '')}" placeholder="/images/cover.jpg"></details>
      <details class="setting-card" open><summary>发布设置</summary><label>摘要</label><textarea id="postSummary" placeholder="不填自动截取正文前 100 字">${esc(post.summary || '')}</textarea><label>分类</label><select id="postCategory">${state.categories.map(item => `<option ${post.category === item ? 'selected' : ''}>${esc(item)}</option>`).join('')}</select><label>标签（逗号分隔）</label><input id="postTags" value="${esc((post.tags || []).join(','))}"><label>状态</label><select id="postStatus"><option value="draft" ${post.status === 'draft' ? 'selected' : ''}>草稿</option><option value="published" ${post.status === 'published' ? 'selected' : ''}>已发布</option></select><label class="switch-row">置顶<input id="postPinned" type="checkbox" ${post.pinned ? 'checked' : ''}></label><label class="switch-row">允许评论<input id="postComments" type="checkbox" ${post.commentsEnabled !== false ? 'checked' : ''}></label><label>发布时间</label><input id="postPublishedAt" type="datetime-local" value="${esc(post.publishedAt || '')}"></details>
      <details class="setting-card" open><summary>URL 与 SEO</summary><label>URL 别名</label><input id="postSlug" value="${esc(post.slug || '')}"><label>SEO 标题</label><input id="seoTitle" value="${esc(post.seoTitle || '')}"><label>SEO 描述</label><textarea id="seoDesc">${esc(post.seoDesc || '')}</textarea></details></aside></div></div>`;
  bindEditor();
}
function bindEditor() {
  const editor = $('#postContent'), title = $('#postTitle'), stateLabel = $('#saveState');
  const changed = () => {
    state.dirty = true; stateLabel.className = 'save-state unsaved'; stateLabel.textContent = '未保存';
    clearTimeout(state.autoSaveTimer);
    state.autoSaveTimer = setTimeout(() => {
      try {
        localStorage.setItem('hxs-autosave', JSON.stringify({ title: title.value, content_md: editor.value, savedAt: new Date().toISOString() }));
        stateLabel.className = 'save-state saved'; stateLabel.textContent = `已自动保存 ${new Date().toLocaleTimeString()}`;
        state.dirty = false;
      } catch { stateLabel.textContent = '自动保存失败'; }
    }, 3000);
    if ($('#writePreview').classList.contains('split') || $('#writePreview').classList.contains('preview-only')) updatePreview();
  };
  editor.addEventListener('input', changed);
  title.addEventListener('input', () => {
    const slug = $('#postSlug');
    if (!state.editing && !slug.dataset.edited) slug.value = title.value.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '') || 'post-' + Date.now();
    changed();
  });
  $('#postSlug').addEventListener('input', event => { event.currentTarget.dataset.edited = 'true'; changed(); });
  $$('.settings-panel input, .settings-panel textarea, .settings-panel select').forEach(element => element.addEventListener('input', changed));
  $('#imageInput').addEventListener('change', event => {
    const file = event.target.files[0]; if (!file) return;
    if (!file.type.startsWith('image/')) { toast('请选择图片文件'); return; }
    const reader = new FileReader(); reader.onload = () => { const dataUrl = reader.result; insertText(`![${file.name}](${dataUrl})`); toast('图片已插入文章（仅保存在此浏览器）', true); }; reader.readAsDataURL(file);
  });
  editor.addEventListener('paste', event => {
    const file = [...(event.clipboardData?.files || [])].find(item => item.type.startsWith('image/'));
    if (file) { event.preventDefault(); const reader = new FileReader(); reader.onload = () => { insertText(`![粘贴图片](${reader.result})`); changed(); }; reader.readAsDataURL(file); }
  });
  editor.addEventListener('dragover', event => event.preventDefault());
  editor.addEventListener('drop', event => {
    event.preventDefault(); const file = [...(event.dataTransfer?.files || [])].find(item => item.type.startsWith('image/'));
    if (file) { const reader = new FileReader(); reader.onload = () => { insertText(`![${file.name}](${reader.result})`); changed(); }; reader.readAsDataURL(file); }
  });
  document.onkeydown = event => {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === 's') { event.preventDefault(); saveDraft(); }
    if (key === 'b') { event.preventDefault(); wrapText('**', '**'); }
    if (key === 'i') { event.preventDefault(); wrapText('*', '*'); }
    if (key === 'k') { event.preventDefault(); wrapText('[', '](https://example.com)'); }
  };
}
function updatePreview() { const pane = $('#postPreview'); if (pane) pane.innerHTML = markdown($('#postContent').value); }
function insertText(text) {
  const editor = $('#postContent'); if (!editor) return;
  const start = editor.selectionStart, end = editor.selectionEnd;
  editor.setRangeText(text, start, end, 'end'); editor.dispatchEvent(new Event('input', { bubbles: true })); editor.focus();
}
function wrapText(before, after) {
  const editor = $('#postContent'); if (!editor) return;
  const start = editor.selectionStart, end = editor.selectionEnd, selected = editor.value.slice(start, end);
  editor.setRangeText(before + selected + after, start, end, 'select'); editor.dispatchEvent(new Event('input', { bubbles: true })); editor.focus();
}
function setEditorMode(mode) {
  const box = $('#writePreview'); if (!box) return;
  box.className = `write-preview${mode === 'split' ? ' split' : mode === 'preview' ? ' preview-only' : ''}`;
  ['editMode', 'splitMode', 'previewMode'].forEach(id => $('#' + id)?.classList.toggle('active', id === mode + 'Mode'));
  updatePreview();
}
function previewEditor() { setEditorMode('preview'); }
function collectPost(status) {
  const title = $('#postTitle').value.trim(), content = $('#postContent').value;
  if (!title) { toast('请输入文章标题'); $('#postTitle').focus(); return null; }
  const current = state.editing;
  return { id: current?.id || Date.now(), title, slug: $('#postSlug').value.trim() || `post-${Date.now()}`, summary: $('#postSummary').value.trim() || content.replace(/[#*`>\-]/g, '').slice(0, 100), cover: $('#postCover').value.trim() || title[0], category: $('#postCategory').value, tags: $('#postTags').value.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 10), status, pinned: $('#postPinned').checked, commentsEnabled: $('#postComments').checked, views: current?.views || 0, comments: current?.comments || 0, content_md: content, publishedAt: $('#postPublishedAt').value, seoTitle: $('#seoTitle').value, seoDesc: $('#seoDesc').value };
}
function saveDraft() {
  const post = collectPost('draft'); if (!post) return;
  if (state.editing) Object.assign(state.editing, post); else { state.posts.unshift(post); state.editing = post; }
  save(); state.dirty = false; clearTimeout(state.autoSaveTimer);
  $('#saveState').className = 'save-state saved'; $('#saveState').textContent = `已保存 ${new Date().toLocaleTimeString()}`;
  toast('草稿已保存', true);
}
function publishPost() {
  const post = collectPost('published'); if (!post) return;
  if (state.editing) Object.assign(state.editing, post); else { state.posts.unshift(post); state.editing = post; }
  save(); state.dirty = false; clearTimeout(state.autoSaveTimer); toast('发布成功（已保存在此浏览器）', true);
  setTimeout(() => navigate('posts'), 650);
}
function leaveEditor() {
  if (state.dirty && !window.confirm('内容未保存，确定离开？')) return;
  state.dirty = false; clearTimeout(state.autoSaveTimer); document.onkeydown = null; navigate('posts');
}
function renderCategories(content) {
  content.innerHTML = `<div class="page-head"><div><h1>分类管理</h1><p>管理文章分类目录</p></div><button class="primary" onclick="addCategory()">＋ 新增分类</button></div><div class="table-panel"><table><thead><tr><th>名称</th><th>别名</th><th>文章数</th><th>排序</th><th>操作</th></tr></thead><tbody>${state.categories.map((name, index) => `<tr><td><strong>${esc(name)}</strong></td><td>category-${index + 1}</td><td>${state.posts.filter(post => post.category === name).length}</td><td>${index + 1}</td><td class="row-actions"><button onclick="renameCategory(${index})">✎</button><button onclick="confirmDelete('分类',()=>deleteCategory(${index}))">×</button></td></tr>`).join('')}</tbody></table></div>`;
}
function addCategory() { const name = prompt('请输入分类名称'); if (!name?.trim()) return; state.categories.push(name.trim()); persist('hxs-categories', state.categories); navigate('categories'); toast('分类已添加', true); }
function renameCategory(index) { const name = prompt('修改分类名称', state.categories[index]); if (!name?.trim()) return; state.categories[index] = name.trim(); persist('hxs-categories', state.categories); navigate('categories'); }
function deleteCategory(index) { state.categories.splice(index, 1); persist('hxs-categories', state.categories); navigate('categories'); toast('分类已删除', true); }
function renderTags(content) {
  content.innerHTML = `<div class="page-head"><div><h1>标签管理</h1><p>标签云与标签文章统计</p></div><button class="primary" onclick="addTag()">＋ 新增标签</button></div><div class="small-panel"><h3>标签云</h3>${state.tags.map(tag => `<span class="tag" style="font-size:${10 + (tag.length % 3) * 2}px;padding:7px 10px">${esc(tag)} <b>${state.posts.filter(post => post.tags.includes(tag)).length}</b> <button onclick="deleteTag('${esc(tag)}')">×</button></span>`).join('')}</div>`;
}
function addTag() { const tag = prompt('请输入标签名称'); if (!tag?.trim()) return; if (!state.tags.includes(tag.trim())) state.tags.push(tag.trim()); persist('hxs-tags', state.tags); navigate('tags'); }
function deleteTag(tag) { state.tags = state.tags.filter(item => item !== tag); persist('hxs-tags', state.tags); navigate('tags'); }
function renderComments(content) {
  content.innerHTML = `<div class="page-head"><div><h1>评论管理</h1><p>审核、回复和管理访客评论</p></div><button class="secondary" onclick="toast('请先选择评论')">批量操作</button></div><div class="table-panel"><table><thead><tr><th>作者</th><th>评论内容</th><th>所属文章</th><th>时间</th><th>状态</th><th>操作</th></tr></thead><tbody>${state.comments.map(item => `<tr><td><strong>${esc(item.name)}</strong></td><td>${esc(item.content)}</td><td>${esc(item.article)}</td><td>${esc(item.time)}</td><td><span class="status ${item.status === 'approved' ? 'published' : 'draft'}">${item.status === 'approved' ? '已通过' : '待审核'}</span></td><td class="row-actions"><button onclick="approveComment(${item.id})">✓</button><button onclick="confirmDelete('评论',()=>deleteComment(${item.id}))">×</button></td></tr>`).join('')}</tbody></table></div>`;
}
function approveComment(id) { const comment = state.comments.find(item => item.id === id); if (comment) comment.status = 'approved'; persist('hxs-comments', state.comments); navigate('comments'); toast('评论已通过', true); }
function deleteComment(id) { state.comments = state.comments.filter(item => item.id !== id); persist('hxs-comments', state.comments); navigate('comments'); toast('评论已删除', true); }
function renderMedia(content) {
  content.innerHTML = `<div class="page-head"><div><h1>媒体库</h1><p>图片和文件资源管理（静态演示）</p></div><label class="primary" style="display:inline-grid;place-items:center;cursor:pointer">＋ 上传文件<input id="mediaUpload" type="file" accept="image/*" multiple hidden></label></div><div class="toolbar"><input id="mediaSearch" placeholder="搜索媒体文件"><select id="mediaType"><option value="">全部类型</option><option>图片</option><option>文件</option></select></div><div id="mediaGrid" class="media-grid"></div>`;
  const draw = () => { const q = ($('#mediaSearch').value || '').toLowerCase(); $('#mediaGrid').innerHTML = state.media.filter(item => item[0].toLowerCase().includes(q) || item[2].toLowerCase().includes(q)).map((item, index) => `<article class="media-item"><div class="media-thumb">预览 ${index + 1}</div><small>${esc(item[0])} · ${esc(item[1])}</small></article>`).join('') || '<div class="empty">没有匹配的媒体文件</div>'; };
  $('#mediaSearch').oninput = draw;
  $('#mediaUpload').onchange = event => { [...event.target.files].forEach(file => { if (!file.type.startsWith('image/')) return; state.media.unshift([file.name.replace(/\.[^.]+$/, ''), file.type.split('/')[1].toUpperCase(), file.name]); }); persist('hxs-media', state.media); draw(); toast('文件名已加入媒体库（静态站点不会上传到服务器）', true); };
  draw();
}
function renderUsers(content) {
  content.innerHTML = `<div class="page-head"><div><h1>用户管理</h1><p>账号、角色与权限管理</p></div><button class="primary" onclick="addUser()">＋ 添加用户</button></div><div class="table-panel"><table><thead><tr><th>用户</th><th>邮箱</th><th>角色</th><th>文章数</th><th>状态</th><th>操作</th></tr></thead><tbody>${state.users.map((user, index) => `<tr><td><strong>${esc(user.name)}</strong></td><td>${esc(user.email)}</td><td><span class="tag">${esc(user.role)}</span></td><td>${user.articles}</td><td><span class="status ${user.status === '正常' ? 'published' : 'draft'}">${esc(user.status)}</span></td><td class="row-actions"><button onclick="toggleUser(${index})">${user.status === '正常' ? '禁' : '启'}</button><button onclick="confirmDelete('用户',()=>deleteUser(${index}))">×</button></td></tr>`).join('')}</tbody></table></div>`;
}
function addUser() { const name = prompt('用户名'); if (!name?.trim()) return; const email = prompt('邮箱') || ''; state.users.push({ name: name.trim(), email, role: '作者', articles: 0, status: '正常' }); persist('hxs-users', state.users); navigate('users'); }
function toggleUser(index) { state.users[index].status = state.users[index].status === '正常' ? '禁用' : '正常'; persist('hxs-users', state.users); navigate('users'); }
function deleteUser(index) { state.users.splice(index, 1); persist('hxs-users', state.users); navigate('users'); }
function renderSettings(content) {
  content.innerHTML = `<div class="page-head"><div><h1>系统设置</h1><p>站点信息、主题与功能配置</p></div><button class="primary" onclick="saveSettings()">保存设置</button></div><div class="simple-grid"><section class="small-panel"><h3>站点信息</h3><div class="setting-form"><label>站点名称<input id="settingName" value="${esc(localStorage.getItem('hxs-setting-name') || 'hxsの博客')}"></label><label>副标题<input id="settingSubtitle" value="${esc(localStorage.getItem('hxs-setting-subtitle') || '把日子过成喜欢的样子')}"></label><label>Logo 地址<input value="/logo.png"></label><label>Favicon<input value="/favicon.ico"></label></div></section><section class="small-panel"><h3>个人信息</h3><div class="setting-form"><label>昵称<input value="花生"></label><label>签名<input value="前端小白 / 大冤种博主"></label></div></section><section class="small-panel"><h3>主题与功能</h3><label class="switch-row">暗色默认模式 <input type="checkbox"></label><label class="switch-row">评论功能 <input type="checkbox" checked></label><label style="display:block;margin-top:12px;font-size:10px;color:#777">每页文章数 <input style="width:100%;height:38px;border:1px solid var(--line);border-radius:7px;margin-top:6px;padding:0 10px" value="10"></label></section></div>`;
}
function saveSettings() { localStorage.setItem('hxs-setting-name', $('#settingName').value); localStorage.setItem('hxs-setting-subtitle', $('#settingSubtitle').value); toast('设置已保存到此浏览器', true); }
function confirmDelete(name, callback) {
  $('#modalTitle').textContent = `确认删除${name}？`; $('#modalText').textContent = '删除后无法恢复，请确认此操作。'; $('#modal').classList.remove('hidden');
  $('#modalConfirm').onclick = () => { callback(); $('#modal').classList.add('hidden'); };
}

window.addEventListener('DOMContentLoaded', () => {
  $('#loginForm').addEventListener('submit', event => {
    event.preventDefault();
    const username = $('#username').value.trim(), password = $('#password').value;
    if (username !== 'admin' || password !== 'admin123') { $('#loginError').textContent = '用户名或密码错误'; return; }
    const button = $('.login-submit'); button.disabled = true; button.textContent = '登录中…'; $('#loginError').textContent = '';
    setTimeout(() => { sessionStorage.setItem('hxs-admin-login', '1'); $('#login').classList.add('hidden'); $('#admin').classList.remove('hidden'); button.disabled = false; button.textContent = '登 录'; navigate('dashboard'); }, 250);
  });
  if (sessionStorage.getItem('hxs-admin-login') === '1') { $('#login').classList.add('hidden'); $('#admin').classList.remove('hidden'); navigate('dashboard'); }
  $$('.nav-item').forEach(item => item.addEventListener('click', () => navigate(item.dataset.view)));
  $('#logout').addEventListener('click', () => { sessionStorage.removeItem('hxs-admin-login'); $('#admin').classList.add('hidden'); $('#login').classList.remove('hidden'); });
  $('#mobileMenu').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
  $('#modalCancel').addEventListener('click', () => $('#modal').classList.add('hidden'));
  $('.preview-close').addEventListener('click', () => $('#previewModal').close());
  window.addEventListener('beforeunload', event => { if (state.dirty) { event.preventDefault(); event.returnValue = ''; } });
});
