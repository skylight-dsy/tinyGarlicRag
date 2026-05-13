# Vim编辑器+python shell

1. 在**vim编辑器**中，输入`:q`可以正常退出，而输入`:q!`（强制退出且不保存更改）、`:wq`（保存更改后退出）或`:wq!`（强制保存更改后退出）同样能够退出编辑器。

2. pkill -9 vim  # 强制终止所有 vim 进程

3. ps aux | grep vim  # 查看所有 vim 进程及其 PID

4. `grep` 是 Linux/Unix 系统中一个强大的 **文本搜索工具**，用于在文件或输入流中查找匹配指定模式（正则表达式）的行。它的名字来源于 **Global Regular Expression Print**（全局正则表达式打印）。

4. ``:set mouse=a``临时配置鼠标，就可以在终端使用外部的鼠标了

5. 在 Vim 编辑器中，**如果未主动保存并退出**，直接关闭终端或按 `Ctrl+C` 强制退出会导致 **修改未保存**！以下是详细解答：
   （1）检查文件是否已保存
   **查看 Vim 是否仍在运行**
   
   - 在终端输入：
     
     ```
     jobs  # 查看后台任务
     ```
     
     - 如果显示 `[1]+ Stopped vim file.json`，说明 Vim 仍在后台挂起（未退出）。
     
       crtl+z，返回终端，就会造成 Vim在后台挂起
     
     - 恢复 Vim 会话：
     
       ```
       fg  # 将挂起的 Vim 切回前台
       ```

    （2）确认文件状态

   - 重新打开文件，检查修改是否保存：

     ```
     vim file.json
     ```
     
     - 如果看到 `[已修改]` 提示，说明上次编辑未保存。【这个我从来没看见过】

   ------

  **7. 如何输入 `:wq` 保存并退出**
   在 Vim 的 **命令模式** 下操作：

  （1）**按 `Esc` 键**
  确保退出插入模式（左下角不应显示 `-- INSERT --`）。

  （2）**输入 `:wq`**
  在底部命令行输入 `:wq`（注意英文冒号）。

  （3）**按 `Enter` 键**
  文件会保存并退出 Vim，返回终端。



8. 当你从 Windows 剪切板（`Win+V`）粘贴内容到终端（如 PowerShell 或 Linux Shell）时出现类似 `^[[200~...~` 的符号，这是 **终端转义序列**，通常由以下原因导致：
   
   （1）**剪切板内容包含终端控制字符**
   - `^[[200~` 和结尾的 `~` 是 **Bracketed Paste Mode** 的标记符，用于告诉终端"这是一次粘贴操作"。
   - 正常情况下终端会隐藏这些标记，但若解析失败则显示为可见字符。
   
   （2）**终端兼容性问题**
   - Windows 终端（如旧版 cmd/PowerShell）可能无法正确解析 Linux 风格的转义序列。
   
   （3）**从富文本编辑器复制**
   - 如果复制自 VS Code/Word 等编辑器，可能携带隐藏格式。

设计初衷：让终端区分手动输入和粘贴内容，避免恶意粘贴攻击

**解决办法：**

（1）在终端中运行：【运行后还是没什么效果】

```
printf '\e[?2004l'  # 临时关闭（当前会话有效）
```

（2）快捷键

| 快捷键        | 功能说明                       | 适用 Shell               |
| :------------ | :----------------------------- | :----------------------- |
| **`↑`**       | 逐条向上查看历史命令           | Bash/Zsh/Fish/PowerShell |
| **`Ctrl+P`**  | 等同于 `↑`                     | Bash/Zsh                 |
| **`history`** | 查看全部历史命令（需回车执行） | 所有 Shell               |

9. **出现 `NEW` 提示的原因**

   - **文件是新建的**：
     当 Vim 打开一个 **不存在的文件路径** 时，会显示 `"case_crun_task_with_input.json" [NEW FILE]`，表示这是一个新创建的文件，尚未保存到磁盘。

   - **文件路径拼写错误**：
     可能是您输入的路径不正确，Vim 自动创建了新文件而非打开目标文件。

 **10`.swp` 文件的作用**

- **交换文件（Swap File）**：
  Vim 在编辑文件时会生成 `.filename.swp` 的临时文件（如 `.case_crun_task_with_input.json.swp`），用途包括：
  
  - 崩溃后恢复未保存的修改。
  
  - 防止多个 Vim 实例同时编辑同一文件。
  
  - 保存文件后.swp文件会自动删除
  
  - 默认保存在原文件同级目录，文件名以 `.` 开头（隐藏文件）
  

在 Vim 编辑器中，`.swo` 文件和 `.swp` 文件类似，都是 **交换文件（Swap File）** 的变体，用于保护编辑会话的安全。当 Vim 检测到已有同名 `.swp` 文件存在时（例如多个 Vim 实例同时编辑同一文件），会自动创建 `.swo`、`.swn` 等文件

| 场景               | 输入  | 输出结果     | 规则说明                  |
| :----------------- | :---- | :----------- | :------------------------ |
| **常规字符串**     | `\\`  | `\`          | 第一个 `\` 转义第二个     |
| **格式化字符串**   | `%%`  | `%`          | 第一个 `%` 转义第二个     |
| **换行符**         | `\n`  | 实际换行     | 特殊转义序列              |
| **用户名占位符**   | `%u`  | 解析为用户名 | 格式化规则（如 `printf`） |
| **阻止占位符解析** | `%%u` | `%u`         | 第一个 `%` 转义第二个     |

11.  ``ls``:显示所有文件，不包含隐藏文件

    ``ls -s`` :显示所有文件，包含隐藏文件

12. ``rm -f 文件名``: 强制删除某个文件    

13. ```
    hostname：查询主机名，如127.0.0.1自定义为localhost
    sleep 时间（秒）：休眠
    脚本.sh就相当于执行的命令
    
    命令行，先分配资源，分配之后再执行命令
    {
          "command": "crun -A SubTestAccount -J test_job_name -w crnd1 -p CPU --debug-level trace hostname",
          "operator": "TestNoneUser",
          "user_defined": true,
          "judger": {
            "path": "src/runner/asserts/string.py",
            "func": "contains_all_substrings",
            "params": {
              "substrings": [
                "Task id allocated: 1, waiting resources.",
                "Allocated craned nodes: crnd1",
                "crnd1" 
              ]
            }
          },
          "err_judger": "Sending Task Req to Cfored"
        },
    
    "Task id allocated: 1, waiting resources.",
    "Allocated craned nodes: crnd1",
    "crnd1" ：执行hostname返回的节点名称
    ```

14. 
