use anyhow::{anyhow, Result};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use rand::RngCore;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpListener;
use url::Url;

use crate::services::token_store::{TokenStore, TokenData};

// ============================================
// OAuth token response from Google
// ============================================
#[derive(Debug, Deserialize, Serialize)]
pub struct TokenResponse {
    pub access_token: String,
    pub refresh_token: Option<String>,
    pub expires_in: i64,
    pub token_type: String,
    pub scope: Option<String>,
}

#[derive(Debug, Deserialize)]
struct UserInfoResponse {
    email: Option<String>,
    name: Option<String>,
    picture: Option<String>,
}

// ============================================
// OAuth PKCE state
// ============================================
#[derive(Clone)]
pub struct OAuthState {
    pub code_verifier: String,
    pub state: String,
}

// Shared pending OAuth state (verifier lives here until callback arrives)
pub type PendingOAuth = Arc<Mutex<Option<OAuthState>>>;

pub fn new_pending_oauth() -> PendingOAuth {
    Arc::new(Mutex::new(None))
}

// ============================================
// PKCE helpers
// ============================================
fn generate_random_bytes(len: usize) -> Vec<u8> {
    let mut bytes = vec![0u8; len];
    rand::thread_rng().fill_bytes(&mut bytes);
    bytes
}

fn base64url_encode(data: &[u8]) -> String {
    URL_SAFE_NO_PAD.encode(data)
}

pub fn generate_code_verifier() -> String {
    base64url_encode(&generate_random_bytes(32))
}

pub fn generate_code_challenge(verifier: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(verifier.as_bytes());
    base64url_encode(&hasher.finalize())
}

pub fn generate_state() -> String {
    base64url_encode(&generate_random_bytes(16))
}

// ============================================
// Build the Google OAuth authorization URL
// ============================================
pub fn build_auth_url(
    client_id: &str,
    redirect_uri: &str,
    scope: &str,
    code_challenge: &str,
    state: &str,
) -> String {
    let mut url = Url::parse("https://accounts.google.com/o/oauth2/v2/auth").unwrap();
    url.query_pairs_mut()
        .append_pair("client_id", client_id)
        .append_pair("redirect_uri", redirect_uri)
        .append_pair("response_type", "code")
        .append_pair("scope", scope)
        .append_pair("code_challenge", code_challenge)
        .append_pair("code_challenge_method", "S256")
        .append_pair("state", state)
        .append_pair("access_type", "offline")
        .append_pair("prompt", "consent");
    url.to_string()
}

// ============================================
// Listen for OAuth callback on localhost:8080
// Returns the authorization code
// ============================================
pub async fn wait_for_callback(expected_state: &str) -> Result<String> {
    let listener = TcpListener::bind("127.0.0.1:8080")
        .await
        .map_err(|e| anyhow!("Failed to bind OAuth callback port 8080: {}", e))?;

    let (stream, _) = listener.accept().await?;
    let (reader, mut writer) = stream.into_split();
    let mut lines = BufReader::new(reader).lines();

    // Read the HTTP request line
    let request_line = lines
        .next_line()
        .await?
        .ok_or_else(|| anyhow!("Empty HTTP request"))?;

    // Parse: "GET /oauth/callback?code=...&state=... HTTP/1.1"
    let path = request_line.split_whitespace().nth(1).unwrap_or("/");
    let full_url = format!("http://localhost:8080{}", path);
    let url = Url::parse(&full_url)?;

    let params: HashMap<String, String> = url.query_pairs()
        .map(|(k, v)| (k.to_string(), v.to_string()))
        .collect();

    // Respond to browser
    let response = if params.get("error").is_some() {
        "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n<html><body><h2>Authorization failed. You can close this tab.</h2></body></html>"
    } else {
        "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n<html><body><h2 style='font-family:sans-serif;color:#0A84FF'>AURA connected! You can close this tab.</h2></body></html>"
    };
    writer.write_all(response.as_bytes()).await?;

    if let Some(error) = params.get("error") {
        return Err(anyhow!("OAuth error: {}", error));
    }

    let state = params.get("state").ok_or_else(|| anyhow!("Missing state in callback"))?;
    if state != expected_state {
        return Err(anyhow!("OAuth state mismatch — possible CSRF attack"));
    }

    let code = params.get("code").ok_or_else(|| anyhow!("Missing code in callback"))?;
    Ok(code.clone())
}

// ============================================
// Exchange authorization code for tokens
// ============================================
pub async fn exchange_code_for_tokens(
    client: &Client,
    code: &str,
    code_verifier: &str,
    client_id: &str,
    client_secret: &str,
    redirect_uri: &str,
) -> Result<TokenResponse> {
    let resp = client
        .post("https://oauth2.googleapis.com/token")
        .form(&[
            ("code", code),
            ("client_id", client_id),
            ("client_secret", client_secret),
            ("redirect_uri", redirect_uri),
            ("grant_type", "authorization_code"),
            ("code_verifier", code_verifier),
        ])
        .send()
        .await?;

    if !resp.status().is_success() {
        let text = resp.text().await?;
        return Err(anyhow!("Token exchange failed: {}", text));
    }

    Ok(resp.json::<TokenResponse>().await?)
}

// ============================================
// Refresh access token using refresh token
// ============================================
pub async fn refresh_access_token(
    client: &Client,
    refresh_token: &str,
    client_id: &str,
    client_secret: &str,
) -> Result<String> {
    let resp = client
        .post("https://oauth2.googleapis.com/token")
        .form(&[
            ("refresh_token", refresh_token),
            ("client_id", client_id),
            ("client_secret", client_secret),
            ("grant_type", "refresh_token"),
        ])
        .send()
        .await?;

    if !resp.status().is_success() {
        let text = resp.text().await?;
        return Err(anyhow!("Token refresh failed: {}", text));
    }

    let token_resp = resp.json::<TokenResponse>().await?;
    Ok(token_resp.access_token)
}

// ============================================
// Fetch user profile info
// ============================================
pub async fn fetch_user_info(client: &Client, access_token: &str) -> Result<(String, String, String)> {
    let resp = client
        .get("https://www.googleapis.com/oauth2/v2/userinfo")
        .bearer_auth(access_token)
        .send()
        .await?;

    if !resp.status().is_success() {
        return Err(anyhow!("Failed to fetch user info"));
    }

    let info = resp.json::<UserInfoResponse>().await?;
    Ok((
        info.email.unwrap_or_default(),
        info.name.unwrap_or_default(),
        info.picture.unwrap_or_default(),
    ))
}

// ============================================
// Get a valid access token (refresh if needed)
// ============================================
pub async fn get_valid_access_token(
    client: &Client,
    token_store: &TokenStore,
    client_id: &str,
    client_secret: &str,
) -> Result<String> {
    let token_data = token_store
        .get_tokens()
        .ok_or_else(|| anyhow!("Not authenticated"))?;

    // Check if token is expired (with 60s buffer)
    if token_data.is_expired_with_buffer(60) {
        let new_access_token = refresh_access_token(
            client,
            &token_data.refresh_token,
            client_id,
            client_secret,
        )
        .await?;

        let mut updated = token_data.clone();
        updated.access_token = new_access_token.clone();
        updated.expires_at = chrono::Utc::now().timestamp() + 3600;
        token_store.save_tokens(&updated)?;

        Ok(new_access_token)
    } else {
        Ok(token_data.access_token.clone())
    }
}
