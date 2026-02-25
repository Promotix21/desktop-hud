import React, { useState } from "react";
import { useAuthStore } from "@stores/authStore";
import { useSettingsStore } from "@stores/settingsStore";
import { tauriStartOAuth, tauriRevokeAuth, tauriSetSetting, tauriGetAuthStatus } from "@lib/tauri";

/**
 * Google Auth Section — manages OAuth connection/disconnection.
 * Shows current connected account status.
 */
export const GoogleAuthSection: React.FC = () => {
  const { isAuthenticated, userEmail, userName, userAvatar, setAuthStatus, clearAuth } = useAuthStore();
  const { googleClientIdSet } = useSettingsStore();
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [status, setStatus] = useState<string>("");

  const handleSaveCredentials = async () => {
    if (!clientId || !clientSecret) {
      setStatus("Both Client ID and Client Secret are required.");
      return;
    }
    await tauriSetSetting("google_client_id", clientId);
    await tauriSetSetting("google_client_secret", clientSecret);
    setStatus("Credentials saved. You can now connect your Google account.");
    setClientId("");
    setClientSecret("");
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    setStatus("Opening browser for Google sign-in...");
    try {
      const msg = await tauriStartOAuth();
      setStatus(msg);
      // Poll auth status after connection
      const pollAuth = async () => {
        const authStatus = await tauriGetAuthStatus();
        if (authStatus.is_authenticated) {
          setAuthStatus(authStatus);
          setStatus(`Connected as ${authStatus.user_email}`);
          setIsConnecting(false);
        } else {
          setTimeout(pollAuth, 2000);
        }
      };
      setTimeout(pollAuth, 3000);
    } catch (e) {
      setStatus(`Error: ${e}`);
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    await tauriRevokeAuth();
    clearAuth();
    setStatus("Google account disconnected.");
  };

  return (
    <div className="space-y-4">
      <h2 className="font-mono text-[13px] font-bold text-electric-blue tracking-wider uppercase">
        Google Account
      </h2>

      {isAuthenticated ? (
        // Connected state
        <div className="glass-panel p-4 space-y-3">
          <div className="flex items-center gap-3">
            {userAvatar && (
              <img
                src={userAvatar}
                alt="avatar"
                className="w-9 h-9 rounded-full border border-cyan-green/30"
              />
            )}
            <div>
              <div className="text-ghost-white font-sans text-[13px] font-medium">
                {userName}
              </div>
              <div className="text-dim-gray font-mono text-[11px]">{userEmail}</div>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: "#00D4AA", boxShadow: "0 0 4px #00D4AA" }}
              />
              <span className="font-mono text-[10px] text-cyan-green">CONNECTED</span>
            </div>
          </div>
          <button
            onClick={handleDisconnect}
            className="w-full py-2 font-mono text-[11px] tracking-wider text-crimson-red border border-crimson-red/30 rounded hover:bg-crimson-red/10 transition-colors"
          >
            DISCONNECT GOOGLE ACCOUNT
          </button>
        </div>
      ) : (
        // Disconnected state
        <div className="space-y-3">
          {!googleClientIdSet && (
            <div className="glass-panel p-4 space-y-3">
              <p className="font-mono text-[10px] text-dim-gray leading-relaxed">
                Enter your Google OAuth 2.0 credentials from Google Cloud Console.
                Create a Desktop app OAuth client with redirect URI: http://localhost:8080/oauth/callback
              </p>
              <div className="space-y-2">
                <label className="block font-mono text-[10px] text-dim-gray">CLIENT ID</label>
                <input
                  type="text"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="your-client-id.apps.googleusercontent.com"
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 font-mono text-[11px] text-ghost-white placeholder-dim-gray/50 focus:outline-none focus:border-electric-blue/50"
                />
              </div>
              <div className="space-y-2">
                <label className="block font-mono text-[10px] text-dim-gray">CLIENT SECRET</label>
                <input
                  type="password"
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                  placeholder="GOCSPX-..."
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 font-mono text-[11px] text-ghost-white placeholder-dim-gray/50 focus:outline-none focus:border-electric-blue/50"
                />
              </div>
              <button
                onClick={handleSaveCredentials}
                className="w-full py-2 font-mono text-[11px] tracking-wider text-electric-blue border border-electric-blue/30 rounded hover:bg-electric-blue/10 transition-colors"
              >
                SAVE CREDENTIALS
              </button>
            </div>
          )}

          <button
            onClick={handleConnect}
            disabled={isConnecting || !googleClientIdSet}
            className="w-full py-3 font-mono text-[12px] tracking-wider font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all rounded"
            style={{
              background: "rgba(10, 132, 255, 0.15)",
              border: "1px solid rgba(10, 132, 255, 0.4)",
              color: "#0A84FF",
            }}
          >
            {isConnecting ? "CONNECTING..." : "CONNECT GOOGLE ACCOUNT"}
          </button>
        </div>
      )}

      {status && (
        <p className="font-mono text-[10px] text-dim-gray mt-2">{status}</p>
      )}
    </div>
  );
};
