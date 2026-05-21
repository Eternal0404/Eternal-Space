use reqwest::Client;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};
use futures_util::StreamExt;

/// Message in the AI conversation
#[derive(Serialize, Deserialize, Clone)]
pub struct Message {
    pub role: String,
    pub content: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tool_calls: Option<Vec<ToolCall>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tool_call_id: Option<String>,
}

/// A tool call from the AI
#[derive(Serialize, Deserialize, Clone)]
pub struct ToolCall {
    pub id: String,
    #[serde(rename = "type")]
    pub call_type: String,
    pub function: ToolFunction,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct ToolFunction {
    pub name: String,
    pub arguments: String,
}

/// Tool definition sent to the AI
#[derive(Serialize, Deserialize, Clone)]
pub struct Tool {
    #[serde(rename = "type")]
    pub tool_type: String,
    pub function: FunctionDefinition,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct FunctionDefinition {
    pub name: String,
    pub description: String,
    pub parameters: serde_json::Value,
}

/// Stream chunk emitted to the frontend
#[derive(Serialize, Clone)]
pub struct StreamChunk {
    pub delta: String,
    pub done: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tool_calls: Option<Vec<ToolCall>>,
}

/// Main streaming command handler
pub async fn stream_ai(
    app_handle: AppHandle,
    provider: String,
    base_url: String,
    api_key: String,
    model: String,
    messages: Vec<Message>,
    tools: Vec<Tool>,
) -> Result<(), String> {
    let client = Client::new();

    match provider.as_str() {
        "openai" | "custom" | "opencode" => {
            stream_openai(&client, &app_handle, base_url, api_key, model, messages, tools).await
        }
        "gemini" => {
            stream_gemini(&client, &app_handle, base_url, api_key, model, messages).await
        }
        "minimax" => {
            stream_minimax(&client, &app_handle, base_url, api_key, model, messages, tools).await
        }
        "anthropic" => {
            stream_anthropic(&client, &app_handle, base_url, api_key, model, messages, tools).await
        }
        _ => Err(format!("Unknown provider: {}", provider)),
    }
}

/// OpenAI-compatible streaming (covers OpenAI, OpenRouter, Custom, OpenCode Go)
async fn stream_openai(
    client: &Client,
    app_handle: &AppHandle,
    base_url: String,
    api_key: String,
    model: String,
    messages: Vec<Message>,
    tools: Vec<Tool>,
) -> Result<(), String> {
    let url = if base_url.is_empty() {
        "https://api.openai.com/v1/chat/completions".to_string()
    } else {
        format!("{}/chat/completions", base_url.trim_end_matches('/'))
    };

    // Build request body
    let mut body = serde_json::json!({
        "model": model,
        "messages": messages.iter().map(|m| {
            let mut obj = serde_json::json!({
                "role": m.role,
                "content": m.content,
            });
            if let Some(ref tc) = m.tool_calls {
                obj["tool_calls"] = serde_json::to_value(tc).unwrap_or(serde_json::Value::Null);
            }
            if let Some(ref tid) = m.tool_call_id {
                obj["tool_call_id"] = serde_json::Value::String(tid.clone());
            }
            obj
        }).collect::<Vec<_>>(),
        "stream": true,
    });

    if !tools.is_empty() {
        body["tools"] = serde_json::to_value(&tools).unwrap_or(serde_json::Value::Null);
    }

    let mut req_builder = client.post(&url).header("Content-Type", "application/json");
    if !api_key.is_empty() {
        req_builder = req_builder.bearer_auth(&api_key);
    }

    let response = req_builder
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let err_text = response
            .text()
            .await
            .unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("API error {}: {}", status, err_text));
    }

    let mut stream = response.bytes_stream();
    let mut accumulated_tool_calls: Vec<ToolCall> = Vec::new();
    let mut current_tool_call_index: Option<usize> = None;

    while let Some(chunk_result) = stream.next().await {
        let chunk = chunk_result.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);

        // Parse SSE lines
        for line in text.lines() {
            let line = line.trim();
            if line.is_empty() || line.starts_with(':') {
                continue;
            }
            if line.starts_with("data: ") {
                let data = &line[6..];
                if data == "[DONE]" {
                    // Stream complete
                    let _ = app_handle.emit(
                        "ai-stream-chunk",
                        StreamChunk {
                            delta: String::new(),
                            done: true,
                            tool_calls: if accumulated_tool_calls.is_empty() {
                                None
                            } else {
                                Some(accumulated_tool_calls)
                            },
                        },
                    );
                    return Ok(());
                }

                if let Ok(json) = serde_json::from_str::<serde_json::Value>(data) {
                    // Extract delta text
                    let delta = json["choices"][0]["delta"].clone();
                    let content = delta["content"].as_str().unwrap_or("").to_string();

                    // Accumulate tool calls if present
                    if let Some(tool_calls_json) = delta.get("tool_calls") {
                        if let Some(tool_calls_arr) = tool_calls_json.as_array() {
                            for tc in tool_calls_arr {
                                let index = tc["index"].as_u64().unwrap_or(0) as usize;
                                let tc_id = tc["id"].as_str().unwrap_or("").to_string();
                                let tc_type = tc["type"].as_str().unwrap_or("function").to_string();
                                let fn_name = tc["function"]["name"].as_str().unwrap_or("").to_string();
                                let fn_args = tc["function"]["arguments"].as_str().unwrap_or("").to_string();

                                if index >= accumulated_tool_calls.len() {
                                    accumulated_tool_calls.push(ToolCall {
                                        id: tc_id.clone(),
                                        call_type: tc_type,
                                        function: ToolFunction {
                                            name: fn_name,
                                            arguments: fn_args,
                                        },
                                    });
                                } else {
                                    // Append arguments (streaming tool calls send partial args)
                                    accumulated_tool_calls[index]
                                        .function
                                        .arguments
                                        .push_str(&fn_args);
                                    if !tc_id.is_empty() {
                                        accumulated_tool_calls[index].id = tc_id;
                                    }
                                }
                            }
                        }
                    }

                    if !content.is_empty() {
                        let _ = app_handle.emit(
                            "ai-stream-chunk",
                            StreamChunk {
                                delta: content,
                                done: false,
                                tool_calls: None,
                            },
                        );
                    }
                }
            }
        }
    }

    // If we exit the loop without [DONE], emit done anyway
    let _ = app_handle.emit(
        "ai-stream-chunk",
        StreamChunk {
            delta: String::new(),
            done: true,
            tool_calls: if accumulated_tool_calls.is_empty() {
                None
            } else {
                Some(accumulated_tool_calls)
            },
        },
    );
    Ok(())
}

/// Gemini streaming
async fn stream_gemini(
    client: &Client,
    app_handle: &AppHandle,
    base_url: String,
    api_key: String,
    model: String,
    messages: Vec<Message>,
) -> Result<(), String> {
    let url = if base_url.is_empty() {
        format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:streamGenerateContent",
            model
        )
    } else {
        format!(
            "{}/v1beta/models/{}:streamGenerateContent",
            base_url.trim_end_matches('/'),
            model
        )
    };

    // Convert messages to Gemini format
    let contents: Vec<serde_json::Value> = messages
        .iter()
        .filter(|m| m.role != "system") // Gemini doesn't support system messages directly
        .map(|m| {
            let role = if m.role == "assistant" { "model" } else { "user" };
            serde_json::json!({
                "role": role,
                "parts": [{"text": m.content}]
            })
        })
        .collect();

    let body = serde_json::json!({
        "contents": contents,
        "generationConfig": {
            "temperature": 0.7,
        }
    });

    let response = client
        .post(&url)
        .query(&[("key", &api_key)])
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let err_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Gemini API error {}: {}", status, err_text));
    }

    let mut stream = response.bytes_stream();
    while let Some(chunk_result) = stream.next().await {
        let chunk = chunk_result.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);

        // Gemini returns a JSON array of responses, parse each chunk
        // Each chunk may contain multiple JSON objects
        for line in text.lines() {
            let line = line.trim();
            if line.is_empty() || line == "[" || line == "]" {
                continue;
            }
            // Remove trailing comma if present
            let line = line.trim_end_matches(',');
            if let Ok(json) = serde_json::from_str::<serde_json::Value>(line) {
                if let Some(parts) = json["candidates"][0]["content"]["parts"].as_array() {
                    for part in parts {
                        if let Some(text_content) = part["text"].as_str() {
                            if !text_content.is_empty() {
                                let _ = app_handle.emit(
                                    "ai-stream-chunk",
                                    StreamChunk {
                                        delta: text_content.to_string(),
                                        done: false,
                                        tool_calls: None,
                                    },
                                );
                            }
                        }
                    }
                }
            }
        }
    }

    let _ = app_handle.emit(
        "ai-stream-chunk",
        StreamChunk {
            delta: String::new(),
            done: true,
            tool_calls: None,
        },
    );
    Ok(())
}

/// Minimax streaming
async fn stream_minimax(
    client: &Client,
    app_handle: &AppHandle,
    base_url: String,
    api_key: String,
    model: String,
    messages: Vec<Message>,
    tools: Vec<Tool>,
) -> Result<(), String> {
    let url = if base_url.is_empty() {
        "https://api.minimax.chat/v1/text/chatcompletion_v2".to_string()
    } else {
        format!("{}/v1/text/chatcompletion_v2", base_url.trim_end_matches('/'))
    };

    let mut body = serde_json::json!({
        "model": model,
        "messages": messages.iter().map(|m| {
            serde_json::json!({
                "role": m.role,
                "content": m.content,
            })
        }).collect::<Vec<_>>(),
        "stream": true,
    });

    if !tools.is_empty() {
        body["tools"] = serde_json::to_value(&tools).unwrap_or(serde_json::Value::Null);
    }

    let mut req_builder = client.post(&url).header("Content-Type", "application/json");
    if !api_key.is_empty() {
        req_builder = req_builder.bearer_auth(&api_key);
    }

    let response = req_builder
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let err_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Minimax API error {}: {}", status, err_text));
    }

    let mut stream = response.bytes_stream();
    while let Some(chunk_result) = stream.next().await {
        let chunk = chunk_result.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);

        for line in text.lines() {
            let line = line.trim();
            if line.is_empty() || !line.starts_with("data:") {
                continue;
            }
            let data = line[5..].trim();
            if data.is_empty() {
                continue;
            }

            if let Ok(json) = serde_json::from_str::<serde_json::Value>(data) {
                let choices = json["choices"].as_array();
                if let Some(choices_arr) = choices {
                    for choice in choices_arr {
                        let delta = choice["delta"]["content"].as_str().unwrap_or("");
                        if !delta.is_empty() {
                            let _ = app_handle.emit(
                                "ai-stream-chunk",
                                StreamChunk {
                                    delta: delta.to_string(),
                                    done: false,
                                    tool_calls: None,
                                },
                            );
                        }
                    }
                }

                // Check for finish reason
                if let Some(finish) = json["choices"][0]["finish_reason"].as_str() {
                    if finish == "stop" || finish == "tool_calls" {
                        let _ = app_handle.emit(
                            "ai-stream-chunk",
                            StreamChunk {
                                delta: String::new(),
                                done: true,
                                tool_calls: None,
                            },
                        );
                        return Ok(());
                    }
                }
            }
        }
    }

    let _ = app_handle.emit(
        "ai-stream-chunk",
        StreamChunk {
            delta: String::new(),
            done: true,
            tool_calls: None,
        },
    );
    Ok(())
}

/// Anthropic Claude streaming
async fn stream_anthropic(
    client: &Client,
    app_handle: &AppHandle,
    base_url: String,
    api_key: String,
    model: String,
    messages: Vec<Message>,
    tools: Vec<Tool>,
) -> Result<(), String> {
    let url = if base_url.is_empty() {
        "https://api.anthropic.com/v1/messages".to_string()
    } else {
        format!("{}/v1/messages", base_url.trim_end_matches('/'))
    };

    // Extract system message
    let system_message = messages
        .iter()
        .find(|m| m.role == "system")
        .map(|m| m.content.clone())
        .unwrap_or_default();

    // Filter out system message from messages array (Anthropic uses separate system field)
    let anthropic_messages: Vec<serde_json::Value> = messages
        .iter()
        .filter(|m| m.role != "system")
        .map(|m| {
            let role = if m.role == "assistant" { "assistant" } else { "user" };
            let mut obj = serde_json::json!({
                "role": role,
                "content": m.content,
            });
            if let Some(ref tc) = m.tool_calls {
                obj["content"] = serde_json::json!([{"type": "tool_use", "id": tc[0].id, "name": tc[0].function.name, "input": serde_json::from_str::<serde_json::Value>(&tc[0].function.arguments).unwrap_or(serde_json::Value::Null)}]);
            }
            if let Some(ref tid) = m.tool_call_id {
                obj["content"] = serde_json::json!([{"type": "tool_result", "tool_use_id": tid, "content": m.content}]);
            }
            obj
        })
        .collect();

    let mut body = serde_json::json!({
        "model": model,
        "messages": anthropic_messages,
        "max_tokens": 4096,
        "stream": true,
    });

    if !system_message.is_empty() {
        body["system"] = serde_json::Value::String(system_message);
    }

    if !tools.is_empty() {
        body["tools"] = serde_json::to_value(
            &tools
                .iter()
                .map(|t| {
                    serde_json::json!({
                        "name": t.function.name,
                        "description": t.function.description,
                        "input_schema": t.function.parameters,
                    })
                })
                .collect::<Vec<_>>(),
        )
        .unwrap_or(serde_json::Value::Null);
    }

    let response = client
        .post(&url)
        .header("Content-Type", "application/json")
        .header("x-api-key", &api_key)
        .header("anthropic-version", "2023-06-01")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let err_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Anthropic API error {}: {}", status, err_text));
    }

    let mut stream = response.bytes_stream();
    while let Some(chunk_result) = stream.next().await {
        let chunk = chunk_result.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);

        for line in text.lines() {
            let line = line.trim();
            if line.is_empty() || !line.starts_with("data:") {
                continue;
            }
            let data = line[5..].trim();
            if data.is_empty() {
                continue;
            }

            if let Ok(json) = serde_json::from_str::<serde_json::Value>(data) {
                let event_type = json["type"].as_str().unwrap_or("");
                match event_type {
                    "content_block_delta" => {
                        if let Some(delta_text) = json["delta"]["text"].as_str() {
                            if !delta_text.is_empty() {
                                let _ = app_handle.emit(
                                    "ai-stream-chunk",
                                    StreamChunk {
                                        delta: delta_text.to_string(),
                                        done: false,
                                        tool_calls: None,
                                    },
                                );
                            }
                        }
                    }
                    "message_stop" => {
                        let _ = app_handle.emit(
                            "ai-stream-chunk",
                            StreamChunk {
                                delta: String::new(),
                                done: true,
                                tool_calls: None,
                            },
                        );
                        return Ok(());
                    }
                    _ => {}
                }
            }
        }
    }

    let _ = app_handle.emit(
        "ai-stream-chunk",
        StreamChunk {
            delta: String::new(),
            done: true,
            tool_calls: None,
        },
    );
    Ok(())
}
