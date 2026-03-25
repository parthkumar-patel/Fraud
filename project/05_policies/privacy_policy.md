# FRAUD App — Privacy Policy
> Effective Date: [INSERT DATE BEFORE LAUNCH]
> Last Updated: March 2026
> Applies to: FRAUD iOS App, FRAUD Android App, fraud.app

---

## 1. Who We Are

FRAUD ("we", "us", "our") is a fitness accountability application. Our registered address is [INSERT COMPANY ADDRESS]. You can contact us at privacy@fraud.app.

---

## 2. What Data We Collect

### 2.1 Account Data
- Email address
- Username and display name
- Optional: nickname
- Profile photo (user-uploaded)

### 2.2 Authentication Data
- Google OAuth token (from Google sign-in)
- Apple Sign-In credential (from Apple sign-in)
- Hashed password (if using email/password)

### 2.3 Device Data
- Device fingerprint (for fraud prevention — max 2 active sessions per account)
- Push notification token (FCM / APNs)
- Operating system and app version

### 2.4 Location Data
**Important:** We do NOT store raw GPS coordinates in our database.

- We use your device location only to determine if you are inside a defined gym geofence
- The result stored is a boolean: `geofence_validated: true/false`
- GPS coordinates are briefly included in the watermark text burned into your proof video (see Section 2.5)
- Background location is requested only for passive gym check-in detection for active challenges you have joined
- You can revoke background location permission at any time in your device settings

### 2.5 Proof Media (Videos/Photos)
- 5-second proof videos you submit are stored in a private, encrypted storage bucket
- Videos contain a burned-in watermark: gym name, timestamp, and GPS coordinates
- Videos are accessible only to members of your challenge pack via time-limited signed URLs (1-hour expiry)
- Videos are stored for the duration of your challenge + 90 days, then deleted

### 2.6 Usage and Activity Data
- Challenge participation (sessions completed, missed)
- Streak counts and achievement history
- XP score and level progression
- Pack messages you send (text content, reactions)
- Penalty records (reason, resolution type, not payment details)

### 2.7 Payment Data (Buyback Feature)
- We use **Stripe** to process the optional $15 penalty buyback payment
- We do not store credit card numbers or full payment details
- We store only: Stripe payment intent ID, amount, status
- Stripe's privacy policy applies to payment processing: [stripe.com/privacy](https://stripe.com/privacy)

---

## 3. How We Use Your Data

| Purpose | Legal Basis |
|---------|-------------|
| Provide the app service (challenges, proof verification) | Contract performance |
| Prevent cheating (geofence validation, session tokens) | Legitimate interest |
| Send push notifications you opt into | Consent |
| Background location for gym check-in detection | Consent (explicit permission request) |
| Safety and abuse prevention | Legitimate interest |
| Analytics to improve the app (aggregate, anonymised) | Legitimate interest |
| Comply with legal obligations | Legal obligation |

---

## 4. Data Sharing

We do not sell your personal data.

We share data only with:

| Recipient | Purpose | Data Shared |
|-----------|---------|-------------|
| **Supabase** | Database, auth, file storage | All app data (see supabase.com/privacy) |
| **Cloudflare** | Proof video CDN delivery | Proof video files |
| **Inngest** | Background job processing | User IDs, challenge IDs (no personal info) |
| **Fly.io** | Monthly Wrapped video rendering | User stats (no raw personal info) |
| **Stripe** | Penalty buyback payments | Email, payment amount |
| **FCM / APNs** | Push notifications | Push token, notification content |
| **Pack members** | Core app function | Your proof videos, username, session stats |
| **Law enforcement** | If legally required | Minimum necessary data only |

---

## 5. Data Retention

| Data Type | Retention Period |
|-----------|-----------------|
| Account data | Until account deletion + 30 days |
| Proof videos | Challenge end date + 90 days, then permanently deleted |
| Pack messages | Until challenge archived + 90 days |
| GPS in video watermark | Tied to video retention above |
| XP log | Life of account |
| Payment records | 7 years (tax/legal requirement) |
| Anonymised analytics | Indefinitely (no personal info) |

---

## 6. Your Rights (PIPEDA + GDPR)

You have the right to:

- **Access** all personal data we hold about you — email privacy@fraud.app
- **Export** your data in machine-readable format (JSON)
- **Correct** inaccurate data — edit in profile settings
- **Delete** your account and all associated data — Settings → Delete Account (cascades all data)
- **Restrict** processing — contact privacy@fraud.app
- **Withdraw consent** for location at any time — device settings
- **Lodge a complaint** with your local data protection authority

**Account deletion:** All personal data is permanently deleted within 30 days. Payment records retained 7 years per legal requirement.

---

## 7. Background Location

The FRAUD app requests "Always On" background location permission for the following specific purpose: **automatically detecting when you enter a gym geofence for an active challenge**, so you don't have to manually open the app.

- You may deny background location; the app will work but you must manually open it to start a session
- We do not use background location for advertising
- We do not share location data with advertisers
- Background location usage is governed by Apple App Store guidelines and Google Play policies

---

## 8. Children's Privacy

FRAUD is not intended for users under 13 years of age. We do not knowingly collect data from children under 13. If you believe a child has provided us personal information, contact privacy@fraud.app.

---

## 9. Security

We implement industry-standard security:
- All data in transit: TLS 1.2+
- Database: Row Level Security (users can only access their own data)
- Proof media: private storage bucket, signed URLs only
- Tokens: short-lived JWTs (1 hour), refresh tokens rotated on use
- Rate limiting to prevent abuse

---

## 10. Contact

**Privacy inquiries:** privacy@fraud.app
**Data export / deletion requests:** privacy@fraud.app (response within 30 days)
**Mailing address:** [INSERT COMPANY ADDRESS]
