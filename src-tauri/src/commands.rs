use serde::{Deserialize, Serialize};
use std::process::Stdio;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, State};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::{Child, Command};

// ── 共享进程状态 ───────────────────────────────────────────
pub struct ClaudeProcess(pub Arc<Mutex<Option<Child>>>);

// ── 前端事件结构 ───────────────────────────────────────────
#[derive(Clone, Serialize)]
pub struct StreamChunk {
    pub r#type: String,
    pub content: String,
    pub meta: Option<serde_json::Value>,
}

// ── 命令：检测 claude CLI ──────────────────────────────────
#[tauri::command]
pub async fn check_claude_cli() -> Result<String, String> {
    let output = Command::new("which")
        .arg("claude")
        .output()
        .await
        .map_err(|e| e.to_string())?;

    if output.status.success() {
        let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
        let ver = Command::new("claude")
            .arg("--version")
            .output()
            .await
            .ok()
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
            .unwrap_or_default();
        Ok(format!("{} ({})", path, ver))
    } else {
        Err("claude CLI 未安装".to_string())
    }
}

// ── 命令：通用 AI 对话（支持多服务商）────────────────────────
#[tauri::command]
pub async fn send_message(
    app: AppHandle,
    process_state: State<'_, ClaudeProcess>,
    project_path: String,
    message: String,
    provider: String,
    api_key: String,
    model: String,
    base_url: Option<String>,
) -> Result<(), String> {
    // 终止旧进程
    {
        let mut guard = process_state.0.lock().map_err(|e| e.to_string())?;
        if let Some(mut child) = guard.take() {
            let _ = child.start_kill();
        }
    }

    // 根据服务商选择调用方式
    if provider == "anthropic" {
        // 使用 Claude CLI（如果可用）
        send_via_claude_cli(app, process_state, project_path, message, api_key).await
    } else {
        // 使用通用 OpenAI 兼容 API
        send_via_openai_api(app, message, provider, api_key, model, base_url).await
    }
}

// Claude CLI 方式（保留原逻辑）
async fn send_via_claude_cli(
    app: AppHandle,
    process_state: State<'_, ClaudeProcess>,
    project_path: String,
    message: String,
    api_key: String,
) -> Result<(), String> {
    let mut cmd = Command::new("claude");
    cmd.arg("--print")
        .arg("--output-format")
        .arg("stream-json")
        .arg("--max-turns")
        .arg("20")
        .arg(&message)
        .current_dir(&project_path)
        .env("ANTHROPIC_API_KEY", &api_key)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);

    let mut child = cmd.spawn().map_err(|e| format!("启动 Claude 失败: {}", e))?;
    let stdout = child.stdout.take().ok_or("无法获取 stdout")?;

    {
        let mut guard = process_state.0.lock().map_err(|e| e.to_string())?;
        *guard = Some(child);
    }

    let app_clone = app.clone();
    tokio::spawn(async move {
        let reader = BufReader::new(stdout);
        let mut lines = reader.lines();

        while let Ok(Some(line)) = lines.next_line().await {
            if line.is_empty() {
                continue;
            }

            if let Ok(json) = serde_json::from_str::<serde_json::Value>(&line) {
                let event_type = json.get("type").and_then(|v| v.as_str()).unwrap_or("text");

                match event_type {
                    "assistant" => {
                        if let Some(content_arr) = json
                            .get("message")
                            .and_then(|m| m.get("content"))
                            .and_then(|c| c.as_array())
                        {
                            for item in content_arr {
                                if item.get("type").and_then(|t| t.as_str()) == Some("text") {
                                    if let Some(text) = item.get("text").and_then(|t| t.as_str()) {
                                        let _ = app_clone.emit("claude-stream", StreamChunk {
                                            r#type: "text".to_string(),
                                            content: text.to_string(),
                                            meta: None,
                                        });
                                    }
                                }
                                if item.get("type").and_then(|t| t.as_str()) == Some("tool_use") {
                                    let tool_name = item.get("name").and_then(|n| n.as_str()).unwrap_or("");
                                    let _ = app_clone.emit("claude-stream", StreamChunk {
                                        r#type: "step".to_string(),
                                        content: format!("执行: {}", tool_name),
                                        meta: Some(item.clone()),
                                    });
                                }
                            }
                        }
                    }
                    "result" => {
                        let _ = app_clone.emit("claude-stream", StreamChunk {
                            r#type: "done".to_string(),
                            content: String::new(),
                            meta: Some(json),
                        });
                    }
                    _ => {
                        let _ = app_clone.emit("claude-stream", StreamChunk {
                            r#type: event_type.to_string(),
                            content: line.clone(),
                            meta: None,
                        });
                    }
                }
            } else {
                let _ = app_clone.emit("claude-stream", StreamChunk {
                    r#type: "text".to_string(),
                    content: line,
                    meta: None,
                });
            }
        }

        let _ = app_clone.emit("claude-stream", StreamChunk {
            r#type: "done".to_string(),
            content: String::new(),
            meta: None,
        });
    });

    Ok(())
}

// OpenAI 兼容 API 方式（支持 OpenAI、Kimi、豆包、DeepSeek、通义千问等）
async fn send_via_openai_api(
    app: AppHandle,
    message: String,
    provider: String,
    api_key: String,
    model: String,
    base_url: Option<String>,
) -> Result<(), String> {
    use reqwest::Client;

    let url = format!(
        "{}/chat/completions",
        base_url.unwrap_or_else(|| match provider.as_str() {
            "openai" => "https://api.openai.com/v1".to_string(),
            "kimi" => "https://api.moonshot.cn/v1".to_string(),
            "doubao" => "https://ark.cn-beijing.volces.com/api/v3".to_string(),
            "deepseek" => "https://api.deepseek.com/v1".to_string(),
            "qwen" => "https://dashscope.aliyuncs.com/compatible-mode/v1".to_string(),
            _ => "https://api.openai.com/v1".to_string(),
        })
    );

    let client = Client::new();
    let payload = serde_json::json!({
        "model": model,
        "messages": [{"role": "user", "content": message}],
        "stream": true,
    });

    let response = client
        .post(&url)
        .header("Authorization", format!("Bearer {}", api_key))
        .header("Content-Type", "application/json")
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("请求失败: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("API 返回错误: {}", response.status()));
    }

    let app_clone = app.clone();
    tokio::spawn(async move {
        use futures_util::StreamExt;

        let mut stream = response.bytes_stream();
        let mut buffer = String::new();

        while let Some(chunk) = stream.next().await {
            if let Ok(bytes) = chunk {
                buffer.push_str(&String::from_utf8_lossy(&bytes));

                for line in buffer.lines() {
                    if line.starts_with("data: ") {
                        let data = &line[6..];
                        if data == "[DONE]" {
                            let _ = app_clone.emit("claude-stream", StreamChunk {
                                r#type: "done".to_string(),
                                content: String::new(),
                                meta: None,
                            });
                            return;
                        }

                        if let Ok(json) = serde_json::from_str::<serde_json::Value>(data) {
                            if let Some(delta) = json
                                .get("choices")
                                .and_then(|c| c.get(0))
                                .and_then(|c| c.get("delta"))
                                .and_then(|d| d.get("content"))
                                .and_then(|c| c.as_str())
                            {
                                let _ = app_clone.emit("claude-stream", StreamChunk {
                                    r#type: "text".to_string(),
                                    content: delta.to_string(),
                                    meta: None,
                                });
                            }
                        }
                    }
                }
                buffer.clear();
            }
        }

        let _ = app_clone.emit("claude-stream", StreamChunk {
            r#type: "done".to_string(),
            content: String::new(),
            meta: None,
        });
    });

    Ok(())
}

// ── 命令：取消当前任务 ────────────────────────────────────
#[tauri::command]
pub fn cancel_message(process_state: State<'_, ClaudeProcess>) -> Result<(), String> {
    let mut guard = process_state.0.lock().map_err(|e| e.to_string())?;
    if let Some(child) = guard.as_mut() {
        let _ = child.start_kill();
    }
    *guard = None;
    Ok(())
}

// ── 命令：读取目录文件树 ───────────────────────────────────
#[derive(Serialize, Deserialize)]
pub struct FileNodeRs {
    pub id: String,
    pub name: String,
    pub path: String,
    pub is_directory: bool,
    pub children: Option<Vec<FileNodeRs>>,
}

#[tauri::command]
pub async fn read_file_tree(root: String) -> Result<Vec<FileNodeRs>, String> {
    read_dir_recursive(&root, 0)
}

fn read_dir_recursive(dir: &str, depth: usize) -> Result<Vec<FileNodeRs>, String> {
    if depth > 6 {
        return Ok(vec![]);
    }

    let entries = std::fs::read_dir(dir).map_err(|e| e.to_string())?;
    let mut nodes: Vec<FileNodeRs> = Vec::new();
    let skip = ["node_modules", ".next", "dist", "target", ".DS_Store", "__pycache__"];

    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if skip.iter().any(|s| name == *s) {
            continue;
        }
        if name.starts_with('.') && depth == 0 {
            continue;
        }

        let path = entry.path();
        let path_str = path.to_string_lossy().to_string();
        let is_dir = path.is_dir();

        let children = if is_dir {
            read_dir_recursive(&path_str, depth + 1).ok()
        } else {
            None
        };

        nodes.push(FileNodeRs {
            id: path_str.clone(),
            name,
            path: path_str,
            is_directory: is_dir,
            children,
        });
    }

    nodes.sort_by(|a, b| {
        b.is_directory
            .cmp(&a.is_directory)
            .then(a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });

    Ok(nodes)
}

// ── 命令：读取文件内容 ────────────────────────────────────
#[tauri::command]
pub async fn read_file_content(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|e| e.to_string())
}

// ── 命令：写入文件内容 ────────────────────────────────────
#[tauri::command]
pub async fn write_file_content(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content).map_err(|e| e.to_string())
}

// ── 命令：打开系统目录选择器 ─────────────────────────────
#[tauri::command]
pub async fn open_directory(app: AppHandle) -> Result<Option<String>, String> {
    use std::sync::mpsc;
    use tauri_plugin_dialog::DialogExt;

    let (tx, rx) = mpsc::channel::<Option<tauri_plugin_dialog::FilePath>>();

    app.dialog()
        .file()
        .set_title("选择项目目录")
        .pick_folder(move |result| {
            let _ = tx.send(result);
        });

    let result = rx.recv().map_err(|e| e.to_string())?;
    Ok(result.map(|p| p.to_string()))
}

// ── 命令：在系统中显示文件 ───────────────────────────────
#[tauri::command]
pub async fn reveal_in_finder(path: String) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg("-R")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(format!("/select,{}", path))
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ── 命令：创建新文件 ──────────────────────────────────────
#[tauri::command]
pub async fn create_file(path: String, content: Option<String>) -> Result<(), String> {
    std::fs::write(&path, content.unwrap_or_default()).map_err(|e| e.to_string())
}

// ── 命令：创建新文件夹 ────────────────────────────────────
#[tauri::command]
pub async fn create_directory(path: String) -> Result<(), String> {
    std::fs::create_dir_all(&path).map_err(|e| e.to_string())
}

// ── 命令：重命名文件/文件夹 ───────────────────────────────
#[tauri::command]
pub async fn rename_file(old_path: String, new_path: String) -> Result<(), String> {
    std::fs::rename(&old_path, &new_path).map_err(|e| e.to_string())
}

// ── 命令：删除文件/文件夹 ─────────────────────────────────
#[tauri::command]
pub async fn delete_file(path: String, is_directory: bool) -> Result<(), String> {
    if is_directory {
        std::fs::remove_dir_all(&path).map_err(|e| e.to_string())
    } else {
        std::fs::remove_file(&path).map_err(|e| e.to_string())
    }
}
