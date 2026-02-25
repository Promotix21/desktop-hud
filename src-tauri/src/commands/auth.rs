use tauri::{AppHandle, State};
use crate::AppState;
use crate::db::models::AuthStatus;
use crate::services::google_oauth::{
    build_auth_url, generate_code_challenge, generate_code_verifier, generate_state,
    wait_for_callback, exchange_code_for_tokens, fetch_user_info, OAuthState,
};
use crate::services::token_store::TokenData;

const REDIRECT_URI: &str = "http://localhost:8080/oauth/callback";
const SCOPE: &str = "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile";

/// Start the OAuth 2.0 PKCE flow — opens system browser to Google consent screen
#[tauri::command]
pub async fn start_oauth(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let (client_id, client_secret) = {
        let db = state.db_pool.lock().await;
        let cid = get_setting_sync(&db, "google_client_id").await?;
        let cs = get_setting_sync(&db, "google_client_secret").await?;
        (cid, cs)
    };

    if client_id.is_empty() || client_secret.is_empty() {
        return Err("Google Client ID or Secret not configured. Please set them in Settings first.".to_string());
    }

    let code_verifier = generate_code_verifier();
    let code_challenge = generate_code_challenge(&code_verifier);
    let oauth_state = generate_state();

    // Store pending OAuth state
    {
        let mut pending = state.pending_oauth.lock().unwrap();
        *pending = Some(OAuthState {
            code_verifier: code_verifier.clone(),
            state: oauth_state.clone(),
        });
    }

    let auth_url = build_auth_url(&client_id, REDIRECT_URI, SCOPE, &code_challenge, &oauth_state);

    // Open in system browser
    tauri_plugin_shell::ShellExt::shell(&app)
        .open(&auth_url, None)
        .map_err(|e| format!("Failed to open browser: {}", e))?;

    // Wait for callback in background task
    let pending_oauth = state.pending_oauth.clone();
    let http_client = state.http_client.clone();
    let token_store = state.token_store.clone();

    tokio::spawn(async move {
        let oauth_data = {
            let guard = pending_oauth.lock().unwrap();
            guard.clone()
        };

        let Some(oauth) = oauth_data else {
            return;
        };

        match wait_for_callback(&oauth.state).await {
            Ok(code) => {
                let cs = {
                    // Re-fetch client_secret since we moved it
                    client_secret.clone()
                };
                match exchange_code_for_tokens(
                    &http_client,
                    &code,
                    &oauth.code_verifier,
                    &client_id,
                    &cs,
                    REDIRECT_URI,
                )
                .await
                {
                    Ok(tokens) => {
                        let (email, name, avatar) =
                            fetch_user_info(&http_client, &tokens.access_token)
                                .await
                                .unwrap_or_default();

                        let token_data = TokenData {
                            access_token: tokens.access_token,
                            refresh_token: tokens.refresh_token.unwrap_or_default(),
                            expires_at: chrono::Utc::now().timestamp() + tokens.expires_in,
                            email: email.clone(),
                            name,
                            avatar_url: avatar,
                            scopes: vec![
                                "gmail.readonly".to_string(),
                                "calendar.readonly".to_string(),
                            ],
                        };
                        if let Err(e) = token_store.save_tokens(&token_data) {
                            eprintln!("Failed to save tokens: {}", e);
                        }
                        // Clear pending state
                        *pending_oauth.lock().unwrap() = None;
                        println!("OAuth complete for {}", email);
                    }
                    Err(e) => eprintln!("Token exchange failed: {}", e),
                }
            }
            Err(e) => eprintln!("OAuth callback failed: {}", e),
        }
    });

    Ok("OAuth flow started. Check your browser.".to_string())
}

/// Get current authentication status
#[tauri::command]
pub async fn get_auth_status(state: State<'_, AppState>) -> Result<AuthStatus, String> {
    let token_store = &state.token_store;

    if !token_store.is_authenticated() {
        return Ok(AuthStatus {
            is_authenticated: false,
            user_email: None,
            user_name: None,
            user_avatar: None,
            scopes: vec![],
        });
    }

    let data = token_store.get_tokens().unwrap();
    Ok(AuthStatus {
        is_authenticated: true,
        user_email: Some(data.email),
        user_name: Some(data.name),
        user_avatar: Some(data.avatar_url),
        scopes: data.scopes,
    })
}

/// Revoke authentication and clear stored tokens
#[tauri::command]
pub async fn revoke_auth(
    state: State<'_, AppState>,
) -> Result<(), String> {
    let token_store = &state.token_store;

    if let Some(tokens) = token_store.get_tokens() {
        // Attempt to revoke at Google (best-effort)
        let _ = state
            .http_client
            .post("https://oauth2.googleapis.com/revoke")
            .query(&[("token", &tokens.access_token)])
            .send()
            .await;
    }

    token_store.clear_tokens();
    Ok(())
}

// Helper to get a setting from DB
async fn get_setting_sync(
    db: &std::sync::MutexGuard<'_, tauri_plugin_sql::DbPool>,
    key: &str,
) -> Result<String, String> {
    // Using raw SQL via the pool
    let value: Option<String> = sqlx::query_scalar("SELECT value FROM settings WHERE key = ?")
        .bind(key)
        .fetch_optional(db.as_ref())
        .await
        .map_err(|e| e.to_string())?;
    Ok(value.unwrap_or_default())
}
