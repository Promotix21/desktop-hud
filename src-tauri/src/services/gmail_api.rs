use anyhow::{anyhow, Result};
use reqwest::Client;
use serde::Deserialize;
use chrono::{DateTime, Utc, TimeZone};

use crate::db::models::EmailDisplay;

// ============================================
// Gmail API response types
// ============================================
#[derive(Debug, Deserialize)]
struct MessageListResponse {
    messages: Option<Vec<MessageRef>>,
    #[serde(rename = "nextPageToken")]
    next_page_token: Option<String>,
    #[serde(rename = "resultSizeEstimate")]
    result_size_estimate: Option<u32>,
}

#[derive(Debug, Deserialize)]
struct MessageRef {
    id: String,
}

#[derive(Debug, Deserialize)]
struct Message {
    id: String,
    snippet: Option<String>,
    payload: Option<MessagePayload>,
    #[serde(rename = "labelIds")]
    label_ids: Option<Vec<String>>,
    #[serde(rename = "internalDate")]
    internal_date: Option<String>,
}

#[derive(Debug, Deserialize)]
struct MessagePayload {
    headers: Option<Vec<Header>>,
}

#[derive(Debug, Deserialize)]
struct Header {
    name: String,
    value: String,
}

// ============================================
// Fetch latest emails
// ============================================
pub async fn fetch_emails(
    client: &Client,
    access_token: &str,
    max_results: u32,
) -> Result<Vec<EmailDisplay>> {
    // List message IDs
    let list_resp = client
        .get("https://gmail.googleapis.com/gmail/v1/users/me/messages")
        .bearer_auth(access_token)
        .query(&[
            ("maxResults", max_results.to_string().as_str()),
            ("labelIds", "INBOX"),
            ("q", "in:inbox"),
        ])
        .send()
        .await?;

    if list_resp.status() == 401 {
        return Err(anyhow!("UNAUTHORIZED"));
    }
    if !list_resp.status().is_success() {
        return Err(anyhow!("Gmail list failed: {}", list_resp.status()));
    }

    let list: MessageListResponse = list_resp.json().await?;
    let message_refs = list.messages.unwrap_or_default();

    // Fetch each message in parallel (up to max_results)
    let mut emails = Vec::new();
    for msg_ref in message_refs.iter().take(max_results as usize) {
        match fetch_single_email(client, access_token, &msg_ref.id).await {
            Ok(email) => emails.push(email),
            Err(e) => eprintln!("Failed to fetch email {}: {}", msg_ref.id, e),
        }
    }

    Ok(emails)
}

async fn fetch_single_email(
    client: &Client,
    access_token: &str,
    message_id: &str,
) -> Result<EmailDisplay> {
    let resp = client
        .get(&format!(
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/{}",
            message_id
        ))
        .bearer_auth(access_token)
        .query(&[("format", "metadata"), ("metadataHeaders", "From,Subject,Date")])
        .send()
        .await?;

    if !resp.status().is_success() {
        return Err(anyhow!("Failed to fetch message {}", message_id));
    }

    let msg: Message = resp.json().await?;

    let headers = msg.payload.and_then(|p| p.headers).unwrap_or_default();
    let mut from = String::new();
    let mut subject = String::from("(no subject)");
    let mut date_str = String::new();

    for h in &headers {
        match h.name.to_lowercase().as_str() {
            "from" => from = h.value.clone(),
            "subject" => subject = h.value.clone(),
            "date" => date_str = h.value.clone(),
        }
    }

    let (sender_name, sender_email) = parse_from_header(&from);
    let snippet = msg.snippet.unwrap_or_default();
    let snippet_truncated = if snippet.len() > 80 {
        format!("{}...", &snippet[..77])
    } else {
        snippet
    };

    let labels = msg.label_ids.unwrap_or_default();
    let is_read = !labels.contains(&"UNREAD".to_string());
    let label = determine_label(&labels);

    let timestamp = parse_gmail_date(&date_str).unwrap_or_else(|_| Utc::now());

    Ok(EmailDisplay {
        gmail_id: msg.id,
        sender_name,
        sender_email,
        subject,
        snippet: snippet_truncated,
        timestamp,
        is_read,
        label,
    })
}

// ============================================
// Get unread count
// ============================================
pub async fn get_unread_count(client: &Client, access_token: &str) -> Result<u32> {
    #[derive(Deserialize)]
    struct LabelResponse {
        #[serde(rename = "messagesUnread")]
        messages_unread: Option<u32>,
    }

    let resp = client
        .get("https://gmail.googleapis.com/gmail/v1/users/me/labels/INBOX")
        .bearer_auth(access_token)
        .send()
        .await?;

    if !resp.status().is_success() {
        return Ok(0);
    }

    let label: LabelResponse = resp.json().await?;
    Ok(label.messages_unread.unwrap_or(0))
}

// ============================================
// Helpers
// ============================================
fn parse_from_header(from: &str) -> (String, String) {
    // Format: "Name <email@example.com>" or "email@example.com"
    if let Some(angle_start) = from.find('<') {
        if let Some(angle_end) = from.find('>') {
            let name = from[..angle_start].trim().trim_matches('"').to_string();
            let email = from[angle_start + 1..angle_end].trim().to_string();
            return (name, email);
        }
    }
    (from.to_string(), from.to_string())
}

fn determine_label(labels: &[String]) -> String {
    for label in labels {
        match label.as_str() {
            "CATEGORY_SOCIAL" => return "Social".to_string(),
            "CATEGORY_PROMOTIONS" => return "Promotions".to_string(),
            "CATEGORY_UPDATES" => return "Updates".to_string(),
            "CATEGORY_FORUMS" => return "Forums".to_string(),
            "STARRED" => return "Starred".to_string(),
            _ => {}
        }
    }
    "Primary".to_string()
}

fn parse_gmail_date(date_str: &str) -> Result<DateTime<Utc>> {
    // Try RFC2822 format first
    if let Ok(dt) = chrono::DateTime::parse_from_rfc2822(date_str) {
        return Ok(dt.with_timezone(&Utc));
    }
    // Try RFC3339
    if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(date_str) {
        return Ok(dt.with_timezone(&Utc));
    }
    Err(anyhow!("Cannot parse date: {}", date_str))
}
