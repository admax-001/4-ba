# hxs博客后台管理系统

基于原生 HTML、CSS 和 JavaScript 的静态后台管理界面，包含仪表盘、文章管理、在线 Markdown 编辑器及常用管理模块。

## 本地预览

```bash
python -m http.server 8000
```

访问：

- 前台：`http://localhost:8000/`
- 后台：`http://localhost:8000/admin.html`

## 登录信息

- 用户名：`admin`
- 密码：`admin123`

## 功能

- 仪表盘、文章表格、分类、标签、评论、媒体库、用户与系统设置
- 新建/编辑文章、草稿与发布、Markdown 工具栏、编辑/分屏/预览模式
- 自动保存提示、快捷键、未保存离开拦截、预览与删除确认
- 发布和草稿保存在浏览器 `localStorage`

后台为静态演示，生产环境需要接入登录认证、数据库、文件上传与真实发布 API。
