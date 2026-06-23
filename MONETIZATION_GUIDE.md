# WealthFlow Monetization & Deploy Guide

This guide will show you how to set up, connect, and launch **WealthFlow** so you can start earning real income through direct Touch 'n Go (TNG) payments, affiliate marketing, and advertisements.

---

## Step 1: Set up your Supabase Cloud Database (Free)

WealthFlow uses Supabase to store user accounts, sync transactions, and keep track of premium subscriptions.

1. Go to [Supabase.com](https://supabase.com/) and sign up for a free account.
2. Click **New Project** and choose a project name (e.g., `WealthFlow`).
3. Set your Database Password and choose a region closest to Malaysia (e.g., **Singapore `ap-southeast-1`**).
4. Once the project is ready, go to the **SQL Editor** in the left sidebar.
5. Click **New Query**, open the file [schema.sql](file:///C:/Users/lynne/Documents/antigravity/adventurous-heisenberg/schema.sql) from your workspace, copy its contents, paste them into the SQL Editor, and click **Run**.
   - *This will automatically create the database tables, set up the triggers, and configure the security protocols.*

---

## Step 2: Connect the Web App to Supabase

1. In your Supabase Dashboard, go to **Settings** (Gear icon) -> **API**.
2. Copy your **Project URL** (under Project API keys).
3. Open [app.js](file:///C:/Users/lynne/Documents/antigravity/adventurous-heisenberg/app.js) in your text editor.
4. Replace `"YOUR_SUPABASE_PROJECT_URL"` with your copied URL.
5. Go back to Supabase API settings, copy the **`anon` `public` key**.
6. In [app.js](file:///C:/Users/lynne/Documents/antigravity/adventurous-heisenberg/app.js), replace `"YOUR_SUPABASE_ANON_KEY"` with your public anon key.
7. Save the file.

---

## Step 3: Configure Your Custom Payment Details

1. **Touch 'n Go QR Code**: 
   - Your TNG QR code image is already saved in the project root as `tng_qr.jpg`. It displays your QR under the name **VYNCUS LIM**.
   - If you ever want to update this image in the future, just export a new DuitNow QR from your TNG eWallet app and overwrite the `tng_qr.jpg` file in this directory.

2. **WhatsApp Support & Payout Number**:
   - The system is pre-configured to point to your WhatsApp: **`+60187807388`** (using the international format `60187807388`).
   - The pre-filled message template automatically prompts users to send their payment proof alongside their registered email.

---

## Step 4: Plug in Your Affiliate Links

WealthFlow earns you affiliate commissions from recommended financial products.
1. Sign up for **Involve Asia** (the largest affiliate network in Malaysia/Southeast Asia) at [involve.asia](https://involve.asia/). Or sign up directly for the affiliate programs of Wise, Moomoo, and Luno.
2. Once approved, copy your personal affiliate tracking links.
3. Open [index.html](file:///C:/Users/lynne/Documents/antigravity/adventurous-heisenberg/index.html) and search for the `<section id="tab-deals"...` container.
4. Find the `href` attributes for Wise, Moomoo, and Luno links and replace the placeholder URLs with your real affiliate links.

---

## Step 5: Activate Google AdSense (Ads Monetization)

1. Sign up for a [Google AdSense](https://adsense.google.com/) account.
2. Once approved, create a responsive Ad unit.
3. In [index.html](file:///C:/Users/lynne/Documents/antigravity/adventurous-heisenberg/index.html), search for `<div id="native-ad-banner"...`.
4. Replace the mock ad container code with your Google AdSense iframe or script code. Now, every view or click on these banners will pay you ad revenue.

---

## Step 6: Deploy Online for Free (5 Minutes)

You can host your website on the internet for **100% free** without buying a server.

### Option A: Deploy with Netlify (Easiest)
1. Go to [Netlify.com](https://www.netlify.com/) and register a free account.
2. Go to the **Sites** tab and scroll to the bottom.
3. Simply drag and drop your local project folder (`adventurous-heisenberg` containing `index.html`, `styles.css`, `app.js`, and `tng_qr.jpg`) into the upload box.
4. Netlify will publish your site in 3 seconds! It will give you a free address (like `wealthflow.netlify.app`). You can customize this domain or connect a custom `.com` domain later.

### Option B: Deploy with GitHub Pages
1. Push your local repository to GitHub.
2. In your repository page, go to **Settings** -> **Pages**.
3. Under Build and deployment, set Source to **Deploy from a branch**.
4. Select the `main` branch and `/root` folder, and click **Save**.
5. Your site will be live at `your-username.github.io/adventurous-heisenberg`.

---

## Step 7: How to Handle Upgrades & Generate Keys

When a user registers on your site, pays RM 9.90, and contacts you on WhatsApp:

1. **Option A: Direct Database Toggle (Easiest)**
   - Open your Supabase Dashboard.
   - Go to **Table Editor** -> `profiles`.
   - Find the row matching the user's email address.
   - Double-click the `is_pro` checkbox, set it to **`true`**, and save. The user's screen will instantly unlock the Pro features in real time!

2. **Option B: Generate and Send License Key**
   - Open [admin-keygen.html](file:///C:/Users/lynne/Documents/antigravity/adventurous-heisenberg/admin-keygen.html) in your browser.
   - Under *Supabase SQL Statement*, click **New Key** to generate a code (e.g., `WF-LIVE-XYZ123`).
   - Copy the SQL statement block, paste it into your Supabase SQL Editor, and click **Run**.
   - Send the key code to the user via WhatsApp. They will input it in Step 3 of the checkout modal to activate Pro.
