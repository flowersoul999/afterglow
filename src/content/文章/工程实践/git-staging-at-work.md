---
title: "改了两个文件，只想交一个：Git 工作笔记"
published: 2026-12-01
description: "用一次博客改稿走完建分支、挑改动、检查提交和推送，顺便弄明白 git status 里两个 M 是怎么来的。"
tags: ["Git", "版本控制", "工程实践"]
image: "/assets/images/posts/git-staging/stage.webp"
---

假设你帮同事改一篇文章。标题里的 Git 拼成了 Gti，三个字母换个位置就能交差。预览时又觉得正文挤，顺手把行高从 1.6 调到 1.8。过一会儿，同事来问：“错字改好了吗？排版我还想再看看。”

麻烦就这么小。文章可以交，样式想留着明天看。要是为了提交三个字母，还得先把行高改回去，交完再调一遍，那也太折腾了。

我在一个临时仓库里跑了一遍这个例子。文章叫 `article.md`，样式叫 `layout.css`。下面两张图用的都是这次演示的实际输出。

## 开工时，先看自己站在哪个分支

假设团队用 `main` 做主分支，远端叫 `origin`。在**还没动手改文件**、工作区干净时，从主分支开一条修标题的分支：

```bash
git status -sb
git switch main
git pull --ff-only
git switch -c fix/git-title
```

第一行会显示当前分支和本地改动。如果已经有昨天没做完的活，先认清那几个文件再切分支。`--ff-only` 让本地主分支只在能直接向前更新时跟上远端；如果两边各有提交，Git 会停下来，让你先看看分叉的历史。

## 两个文件都改了，先把文章挑出来

现在改完错字，也调了行高。先看文章究竟动了哪一行，再把它放进暂存区：

```bash
git diff -- article.md
git add -- article.md
git status --short
```

![终端实测。article.md 的 M 在第一列，layout.css 的 M 在第二列。列出已暂存的文件时，只有 article.md。](/assets/images/posts/git-staging/stage.webp)

图里两个 `M` 差了一个空格。这个空格有用。对这两个已跟踪文件，第一列表示暂存区相对上次提交的变化，第二列表示工作区相对暂存区的变化。文章的 `M` 靠左，已经选进下一次提交。样式的 `M` 靠右，行高还留在本地，刷新预览照样能看到。

如果手快敲了 `git add .`，让样式退出暂存区就行：

```bash
git restore --staged -- layout.css
```

这里的 `--staged` 要留着。少了它，`restore` 改的就是工作区里的文件。同一个文件里混着两件事，则可以用 `git add -p -- article.md` 一块一块挑，看到要交的差异按 `y`，想留下的按 `n`。

## 已经 add 过，怎么标题还少了半截？

继续做个小实验。刚才暂存的标题是「Git」，现在回到编辑器，把它补成「Git 工作笔记」，保存。再跑 `git status --short`，文章前面会变成 `MM`。这时候两边放着哪个标题？看这两条命令的最后两行就清楚了。

![两段差异的节选。git diff --cached 显示 Gti 改成 Git，git diff 显示 Git 又改成了 Git 工作笔记。](/assets/images/posts/git-staging/two-versions.webp)

此刻直接提交，读者看到的标题会是「Git」。`git add` 记住了你**敲命令当时**的文件内容。后来按的那次保存，还在编辑器这一边。想交完整版，再选一次，然后读一眼真正要交的差异：

```bash
git add -- article.md
git diff --cached
git commit -m "docs(posts): 修正文章标题"
git show --stat --oneline HEAD
```

最后一条只列出了 `article.md`。再看 `git status --short`，还剩一行 ` M layout.css`。到这里我才敢回复同事：“标题好了，行高还在我这儿。”

## 交给同事之前和之后

如果刚提交就看见标题还漏了一个字，而且最新这笔提交**只在自己本地**，改好文件后可以补进原来那一笔。先确认暂存区里只有这次要补的内容：

```bash
git add -- article.md
git diff --cached
git commit --amend --no-edit
```

`--no-edit` 保留提交说明，`--amend` 会替换最新提交，提交编号也会变。检查完，把工作分支发到远端：

```bash
git push -u origin fix/git-title
```

现在可以从 `fix/git-title` 向 `main` 发起合并请求，让同事看文件差异。那份还在试的行高不会跟过去，推送传的是提交记录。如果同事已经开始评审，你才发现漏字，就在同一分支补一笔普通提交，再运行 `git push`。原来的合并请求会收到更新，同事也能单独点开这一笔看你补了什么。

这套流程里，我最想留下的习惯是提交前的那次 `git diff --cached`。文件名只能告诉我“这次交了文章”，差异才会告诉我，交出去的标题究竟是「Git」还是「Git 工作笔记」。
