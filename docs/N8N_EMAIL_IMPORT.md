# Email bill import with n8n

## Recommended: bills never leave Carbon Aura
Import `docs/n8n/carbon-aura-bill-email-local.json` instead. It has three nodes: Gmail Trigger, then "Attach PDF", then "Send to Carbon Aura" (`/api/ingest/bill-pdf`).
- Carbon Aura's own reader extracts the fields (no AI) and discards the file. Gemini never sees the bill.
- It handles electricity, LPG and PNG in one workflow.
- It only needs the Gmail and Carbon Aura credentials.
- Campus or organisation admins add `scope` and `facility_id` to the body in "Attach PDF".

The Gemini-based workflows below still work for scanned bills when Tesseract isn't installed.

## Quick start (your n8n runs in Docker on this Mac)

Checked on 2026-10-29:
- n8n reaches Carbon Aura at `http://host.docker.internal:8000`.
- A test bill sent from inside the n8n container landed in the review queue.

What's left is about five minutes in the n8n editor (http://localhost:5678):

1. **Start Carbon Aura** (`cd backend && .venv/bin/python -m uvicorn app.main:app --port 8000`) and keep it running.
2. **Create a token in Carbon Aura:** sign in, go to **Settings → Email bill import → Create token**, and copy it.
3. **Import the workflow:** in n8n, open **Workflows → Import from file** and choose `docs/n8n/carbon-aura-electricity-bill-email.json`. For gas bills, also import `docs/n8n/carbon-aura-gas-bill-email.json`. These files contain no keys.
4. **Attach three credentials**, by opening each node:
   - **Gmail Trigger:** your existing "Gmail account" credential.
   - **Gemini: read the bill:** Authentication is already set to Header Auth. Create a credential with **Name** `x-goog-api-key` and **Value** set to your **new** Gemini key (rotate the old one, which was in the exported JSON).
   - **Send to Carbon Aura:** a Header Auth credential with **Name** `Authorization` and **Value** `Bearer <token from step 2>`.
5. **Test it:** click **Execute workflow** with a bill email in the inbox. The last node should return `"status": "pending_review"`, and Carbon Aura's Home shows "1 imported bill to check".
6. **Turn it on:** switch the workflow to **Active**, then deactivate the old "CampusLedger – Electricity Bill Email" so bills aren't read twice. Duplicates are refused anyway.

If n8n isn't in Docker, change the URL in "Send to Carbon Aura" (see the URL table below).

---


Connects the existing workflow **"CampusLedger – Electricity Bill Email"** (Gmail Trigger → Code in JavaScript → HTTP Request to Gemini) to CampusLedger.
The workflow stays as it is. You add **two nodes after "HTTP Request"** and move the Gemini key into an n8n credential.

```
Gmail Trigger → Code in JavaScript → HTTP Request (Gemini) → Prepare for CampusLedger (new) → Send to CampusLedger (new)
```

What happens:
1. The workflow extracts the provider, billing dates, kWh and amount, as it already does.
2. It sends only those fields to CampusLedger. The PDF stays in n8n and Gemini.
3. The bill shows up on the user's Home as **"1 bill imported from email"**.
4. The user checks or corrects the fields, then confirms.
5. Only then is the bill saved as a **measured** electricity reading, labelled "Imported · email import (n8n)".

Duplicates are skipped: the same Gmail message twice, or the same end date and kWh twice.

## 0. First: secure the Gemini key

The exported workflow JSON contains the Gemini API key in plain text, in the "HTTP Request" node's `x-goog-api-key` header.
- **Rotate the key** in Google AI Studio. The file has been sitting in the project folder, so treat the key as exposed.
- In n8n, open **HTTP Request**:
  1. Set **Authentication** to **Generic Credential Type**, then **Header Auth**, then **Create new credential**.
  2. In the credential, set **Name** to `x-goog-api-key` and **Value** to the new key.
  3. Delete the `x-goog-api-key` row under **Send Headers**, and keep `Content-Type`.
- The export is now in `.gitignore`. Don't commit or share workflow exports that contain keys.

## 1. In CampusLedger: create the token

Sign in as the person whose bills these are, then:
1. Go to **Settings** and find **Email bill import (n8n)**.
2. Click **Create token** and copy it. It is shown only once.

The section also shows the endpoint: `POST <your CampusLedger URL>/api/ingest/electricity-bill`.

The token adds bills only to that user's review queue. **Disconnect** or **Replace token** stops the old one immediately.

## 2. The CampusLedger URL that n8n can reach

| Where n8n runs | URL to use |
|---|---|
| n8n Cloud | Your deployed CampusLedger URL (docs/DEPLOY.md), e.g. `https://campusledger.onrender.com`. n8n Cloud cannot reach `localhost`. For a quick local test, expose port 8000 with a tunnel (e.g. `cloudflared tunnel --url http://localhost:8000`) and use the https URL it prints. |
| n8n in Docker on the same Mac | `http://host.docker.internal:8000` |
| n8n installed directly on the same Mac (npx / desktop) | `http://localhost:8000` |

## 3. Add node "Prepare for CampusLedger"

1. Add a **Code** node after **HTTP Request** and name it `Prepare for CampusLedger`.
2. Set **Language** to JavaScript and **Mode** to **Run Once for All Items**.
3. Paste the contents of [docs/n8n/prepare-for-campusledger.js](n8n/prepare-for-campusledger.js).

What the node does:
- It reads Gemini's reply from `candidates[0].content.parts[].text`, removing any ```json fences.
- It keeps the five fields the Gemini prompt asks for, and adds `source: "n8n-gmail"` plus the Gmail message id.
- It never fills in missing values.
- It skips a bill where Gemini found neither kWh nor an end date, because there is nothing to review.

The node refers to the trigger by its exact name, `$('Gmail Trigger')`. If you rename the trigger, update that line.

## 4. Add node "Send to CampusLedger"

Add an **HTTP Request** node after "Prepare for CampusLedger":

| Setting | Value |
|---|---|
| Method | `POST` |
| URL | `<CampusLedger URL from step 2>/api/ingest/electricity-bill` |
| Authentication | Generic Credential Type → **Header Auth** → new credential "CampusLedger token": **Name** `Authorization`, **Value** `Bearer <token from step 1>` (the word Bearer, a space, then the token) |
| Send Body | on, **Body Content Type** `JSON`, **Specify Body** `Using JSON` |
| JSON | `={{ $json }}` |
| Options → Response | leave the defaults |

Save the workflow. It is already marked **active** in the export; if not, toggle **Active** on.

## 5. Test

1. In n8n, open the workflow and click **Test workflow**, with a recent bill email (PDF attachment, subject containing "bill", "electricity" or "utility") in the inbox.
2. "Send to CampusLedger" should return `{"status": "pending_review", ...}`. Running it again returns `{"status": "duplicate", ...}`.
3. In CampusLedger, open **Home**. The card **"1 bill imported from email"** shows the fields and any checks, such as "Billing period is 75 days".
4. Fix anything wrong and click **These are correct**. If that month already has a reading, it asks before replacing.
5. **Inputs → Electricity** lists the month as **Measured** and **Imported · email import (n8n)**. The footprint updates.

## Responses the workflow can get

| HTTP | Body | Meaning |
|---|---|---|
| 200 | `{"status":"pending_review","id":…,"issues":[…]}` | Queued for the user's review. The issues are plausibility checks, not errors. |
| 200 | `{"status":"duplicate","id":…}` | Already imported (same message id, or same end date and kWh). Nothing changed. |
| 401 | `Send 'Authorization: Bearer …'` / `Unknown or revoked integration token` | Missing, wrong or revoked token: create a new one in Settings and update the credential. |
| 422 | `No kWh and no billing period end date` | Nothing usable was extracted. The Code node normally filters these out first. |

## Notes on the existing nodes
- **Gmail Trigger** downloads only the first attachment (`attachment_0`). An email whose bill is the second attachment is read wrongly or skipped. The duplicate check stops the same message from being imported twice.
- **Gemini model**: the workflow calls `gemini-3.5-flash-lite`. CampusLedger doesn't depend on which model is used.
- Optional, for cleaner JSON: add `generationConfig: { responseMimeType: "application/json" }` next to `contents` in the Gemini body. The Code node handles both forms.
- Every imported number is something the person confirms. The AI extracts readings only, and CampusLedger's engine does all the emissions arithmetic.

## Cooking gas (LPG and PNG) with a copy of the same workflow
Duplicate the workflow and change three things:
1. **Gmail Trigger query**: e.g. `has:attachment filename:pdf {subject:LPG subject:cylinder subject:Indane subject:"HP Gas" subject:Bharatgas subject:PNG subject:"GAIL Gas" subject:IGL subject:MGL}`.
2. **Gemini prompt**: ask for `kind` ("lpg" or "png"), `provider`, `date` (LPG delivery date), `billing_period_start`, `billing_period_end` (PNG), `quantity` (kg for LPG, SCM for PNG) and `bill_amount`, nulls for missing values. In "Prepare for CampusLedger", pass those keys through instead of the electricity ones (keep `source_ref`).
3. **Send to CampusLedger URL**: `<CampusLedger URL>/api/ingest/gas-bill`, same token.
Gas bills then appear under Inputs → Cooking gas and on Home for review.
