# FRAUD App — Data Retention & Deletion Policy
> Effective Date: [INSERT DATE BEFORE LAUNCH]

---

## Retention Schedule

| Data Type | Retention Period | Deletion Method |
|-----------|-----------------|-----------------|
| User account (active) | Until account deleted + 30 days | Cascade delete on all linked data |
| Proof videos | Challenge end date + 90 days | Auto-deleted by Inngest cron job |
| Pack chat messages | Challenge archived + 90 days | Auto-deleted by Inngest cron job |
| Vault assets | Until uploader deletes or challenge archived + 90 days | Manual or auto |
| GPS watermark data | Tied to proof video (see above) | Deleted with video |
| XP log / score history | Life of account | Deleted with account |
| Penalty records | Challenge archived + 1 year | Manual retention for dispute resolution |
| Payment records (Stripe) | 7 years | Legal/tax requirement — anonymised after 2 years |
| Push notification tokens | Until account deleted or token expires | Auto-refreshed |
| Device fingerprint | Until account deleted | Deleted with account |
| Anonymised analytics | Indefinitely | No personal data |
| Recaps / Wrapped videos | Life of account | Deleted with account |
| Geofence sessions | 24 hours after expiry | Auto-deleted by Postgres TTL trigger |

---

## Account Deletion Process

When you delete your account (Settings → Delete Account):

1. **Immediate:** Your account is marked `deleted_at` and you are logged out
2. **Within 24 hours:** Your proof videos are removed from Supabase Storage
3. **Within 30 days:** All personal data is permanently deleted from the database
4. **Retained (anonymised):** Aggregate statistics may be retained in anonymised form (no link to your identity)
5. **Retained (legal):** Payment records retained 7 years per Canadian tax law

You will receive an email confirmation when deletion is complete.

---

## Proof Video Deletion (Automatic)

An Inngest cron job runs weekly to delete:
- Proof videos for challenges that ended > 90 days ago
- Videos attached to deleted accounts

This is non-reversible. If you need a copy of your proof videos, export them from the app before challenge end date + 90 days.

---

## Data Export (Your Right)

You can request a full export of your data at any time:
- **In-app:** Settings → Export My Data (returns JSON file)
- **By email:** privacy@fraud.app (response within 30 days)

Export includes: account info, XP history, challenge participation, proof submission records (not videos), messages you sent, achievements earned.

---

## Requesting Deletion

To request early deletion of specific data:
1. Email privacy@fraud.app with subject: "Data Deletion Request"
2. Include your username and the specific data you want deleted
3. We respond within 30 days

---

## Contact

**Data requests:** privacy@fraud.app
**Address:** [INSERT COMPANY ADDRESS]
