# FRAUD App — Cookie & Storage Policy
> Effective Date: [INSERT DATE BEFORE LAUNCH]

---

## Mobile App (iOS / Android)

The FRAUD mobile app does **not** use cookies. Instead, we use the following device storage mechanisms:

| Storage Type | What's Stored | Why |
|-------------|---------------|-----|
| **Expo SecureStore** (encrypted keychain) | Supabase refresh token, user ID | Authentication persistence |
| **React Native AsyncStorage** | UI preferences (dark mode, notification settings), last-visited challenge ID | App experience |
| **Zustand in-memory store** | `camera_session_token`, current geofence session | Anti-cheat (never persisted to disk) |
| **Mapbox offline tile cache** | Offline map tiles for active challenge geofences | Offline map functionality |
| **Expo Image cache** | Proof video thumbnails, avatar images | Performance |

### What We DO NOT Store on Device
- Raw GPS coordinates
- Full proof videos (uploaded to server, not kept locally after upload)
- Supabase service role key (never in client)
- Payment information

---

## Web App (fraud.app — Admin / Marketing)

The fraud.app website uses the following cookies:

### Strictly Necessary Cookies

| Cookie | Provider | Purpose | Duration |
|--------|----------|---------|----------|
| `sb-access-token` | Supabase | Authentication session JWT | 1 hour |
| `sb-refresh-token` | Supabase | Auth session refresh | 30 days |
| `__cf_bm` | Cloudflare | Bot management and security | 30 minutes |

These cannot be disabled — the site will not function without them.

### Analytics Cookies (Optional — Consent Required)

| Cookie | Provider | Purpose | Duration |
|--------|----------|---------|----------|
| `_ga` | Google Analytics | Aggregate usage analytics (anonymised) | 2 years |
| `_ga_*` | Google Analytics | Session tracking | 2 years |

You can opt out of analytics at any time via [fraud.app/privacy-settings].

### How to Manage Cookies

- **Browser:** Use your browser's settings to clear or block cookies
- **Mobile:** We do not use cookies on mobile; manage app permissions in your device settings
- **Opt-out of analytics:** Email privacy@fraud.app or use [fraud.app/privacy-settings]

---

## Third-Party SDKs and Their Data Practices

| SDK | Purpose | Privacy Policy |
|-----|---------|---------------|
| Google Sign-In | Authentication | [policies.google.com/privacy](https://policies.google.com/privacy) |
| Apple Sign-In | Authentication | [apple.com/legal/privacy](https://www.apple.com/legal/privacy/) |
| Mapbox | Maps and geofencing | [mapbox.com/legal/privacy](https://www.mapbox.com/legal/privacy) |
| Stripe | Payment processing | [stripe.com/privacy](https://stripe.com/privacy) |
| Expo / React Native | App framework | [expo.dev/privacy](https://expo.dev/privacy) |
| Supabase | Backend infrastructure | [supabase.com/privacy](https://supabase.com/privacy) |

---

## Contact

For questions about our storage practices: privacy@fraud.app
