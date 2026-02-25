use anyhow::{anyhow, Result};
use serde::{Deserialize, Serialize};
use std::sync::{Arc, RwLock};

// ============================================
// Token data structure
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TokenData {
    pub access_token: String,
    pub refresh_token: String,
    pub expires_at: i64,  // Unix timestamp
    pub email: String,
    pub name: String,
    pub avatar_url: String,
    pub scopes: Vec<String>,
}

impl TokenData {
    pub fn is_expired_with_buffer(&self, buffer_secs: i64) -> bool {
        chrono::Utc::now().timestamp() >= (self.expires_at - buffer_secs)
    }
}

// ============================================
// Token store (Windows Credential Manager on Windows,
// in-memory fallback for non-Windows)
// ============================================
#[derive(Clone)]
pub struct TokenStore {
    // In-memory cache for current session
    cache: Arc<RwLock<Option<TokenData>>>,
}

impl TokenStore {
    pub fn new() -> Self {
        let store = TokenStore {
            cache: Arc::new(RwLock::new(None)),
        };
        // Try to load from persistent storage on init
        if let Ok(data) = store.load_from_keychain() {
            *store.cache.write().unwrap() = Some(data);
        }
        store
    }

    pub fn get_tokens(&self) -> Option<TokenData> {
        self.cache.read().unwrap().clone()
    }

    pub fn is_authenticated(&self) -> bool {
        self.cache.read().unwrap().is_some()
    }

    pub fn save_tokens(&self, data: &TokenData) -> Result<()> {
        *self.cache.write().unwrap() = Some(data.clone());
        self.save_to_keychain(data)
    }

    pub fn clear_tokens(&self) {
        *self.cache.write().unwrap() = None;
        let _ = self.delete_from_keychain();
    }

    // ---- Keychain persistence ----

    #[cfg(target_os = "windows")]
    fn save_to_keychain(&self, data: &TokenData) -> Result<()> {
        use windows::Win32::Security::Credentials::{
            CredWriteW, CREDENTIALW, CREDENTIAL_ATTRIBUTEW, CRED_TYPE_GENERIC,
        };
        use windows::core::PWSTR;

        let json = serde_json::to_string(data)?;
        let target_name: Vec<u16> = "AURA_GOOGLE_TOKENS\0".encode_utf16().collect();
        let blob = json.as_bytes();

        let mut cred = CREDENTIALW {
            Type: CRED_TYPE_GENERIC,
            TargetName: PWSTR(target_name.as_ptr() as *mut u16),
            CredentialBlobSize: blob.len() as u32,
            CredentialBlob: blob.as_ptr() as *mut u8,
            Persist: windows::Win32::Security::Credentials::CRED_PERSIST_LOCAL_MACHINE,
            ..Default::default()
        };

        unsafe {
            CredWriteW(&mut cred, 0)
                .map_err(|e| anyhow!("CredWriteW failed: {}", e))?;
        }
        Ok(())
    }

    #[cfg(target_os = "windows")]
    fn load_from_keychain(&self) -> Result<TokenData> {
        use windows::Win32::Security::Credentials::{
            CredFree, CredReadW, CREDENTIALW, CRED_TYPE_GENERIC,
        };
        use windows::core::PCWSTR;

        let target_name: Vec<u16> = "AURA_GOOGLE_TOKENS\0".encode_utf16().collect();
        let mut cred_ptr: *mut CREDENTIALW = std::ptr::null_mut();

        unsafe {
            CredReadW(
                PCWSTR(target_name.as_ptr()),
                CRED_TYPE_GENERIC,
                0,
                &mut cred_ptr,
            )
            .map_err(|e| anyhow!("CredReadW failed: {}", e))?;

            let cred = &*cred_ptr;
            let blob = std::slice::from_raw_parts(
                cred.CredentialBlob,
                cred.CredentialBlobSize as usize,
            );
            let json = std::str::from_utf8(blob)?;
            let data: TokenData = serde_json::from_str(json)?;
            CredFree(cred_ptr as *mut _);
            Ok(data)
        }
    }

    #[cfg(target_os = "windows")]
    fn delete_from_keychain(&self) -> Result<()> {
        use windows::Win32::Security::Credentials::{CredDeleteW, CRED_TYPE_GENERIC};
        use windows::core::PCWSTR;

        let target_name: Vec<u16> = "AURA_GOOGLE_TOKENS\0".encode_utf16().collect();
        unsafe {
            let _ = CredDeleteW(PCWSTR(target_name.as_ptr()), CRED_TYPE_GENERIC, 0);
        }
        Ok(())
    }

    // Fallback for non-Windows (dev/testing only)
    #[cfg(not(target_os = "windows"))]
    fn save_to_keychain(&self, _data: &TokenData) -> Result<()> {
        Ok(()) // No-op on non-Windows
    }

    #[cfg(not(target_os = "windows"))]
    fn load_from_keychain(&self) -> Result<TokenData> {
        Err(anyhow!("Keychain not available on this platform"))
    }

    #[cfg(not(target_os = "windows"))]
    fn delete_from_keychain(&self) -> Result<()> {
        Ok(())
    }
}

impl Default for TokenStore {
    fn default() -> Self {
        Self::new()
    }
}
