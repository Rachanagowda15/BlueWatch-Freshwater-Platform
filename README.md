# BlueWatch — Freshwater Body Health Monitoring Community Platform

A ready-to-run full-stack project for citizen-led freshwater pollution observations. Built with Node.js, Express, HTML, CSS, JavaScript, JSON file persistence, session authentication, image uploads and Leaflet/OpenStreetMap.

## Requirements
- Node.js 18 or newer
- VS Code (recommended)
- Internet connection for map tiles and the Leaflet/font CDN

## Run locally
1. Extract the ZIP file.
2. Open the extracted `freshwater-health-community-platform` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Run:

   ```bash
   npm install
   npm start
   ```

5. Open **http://localhost:3000** in your browser.

Keep the terminal running while you use the website.

## Demo administrator
- Email: `admin@freshwater.local`
- Password: `Admin@12345`

Sign in with these credentials to access the Admin Panel. Change the password/session secret before any public deployment. Do not use the demo credentials on a public server.

## Citizen account
Create a normal account from the registration screen. Citizen accounts can submit observations, upload one image per report (JPG/PNG/WEBP, max 5 MB), browse reports, comment on reports, edit their profile and delete their own reports.

## Included modules
1. Login and registration
2. Community overview dashboard and KPI cards
3. Water body map with water body and report markers
4. Pollution report submission with validation and image upload
5. Community reports with search and filters
6. Report detail page with comments and review status
7. User profile and contribution history
8. Admin panel: report moderation, water body creation, user list and analytics

## Sample location records
The first run creates example water body directory records for Ulsoor Lake, Sankey Tank, Madiwala Lake, Jakkur Lake and the Vrishabhavathi River in Bengaluru. These are starter location records for demonstrating the workflow; validate coordinates and current local conditions before using them for real environmental monitoring. No water-quality measurements are fabricated or presented as sensor readings.

## Data storage
- `data/db.json` is created automatically on first start and stores accounts, water bodies, reports and comments.
- `uploads/` stores submitted evidence images.
- Back up both folders before moving or redeploying the app.
- The included JSON store is suitable for a local academic prototype, not concurrent high-volume production use.

## Deployment notes
The project is configured to listen on the hosting provider's `PORT` environment variable. For deployment:
- Set `NODE_ENV=production`.
- Set a long random `SESSION_SECRET`.
- Change the demo administrator password.
- Use a persistent disk/volume for `data/` and `uploads/`; ephemeral hosting filesystems may erase data on redeploy.
- Configure HTTPS and verify host-specific session cookie behavior.
- A public deployment URL is not included because deployment requires your hosting account and environment configuration.

## Important scope and safety notes
- This platform records citizen observations; it does not perform laboratory testing, determine whether water is safe to drink, or automatically notify government authorities.
- A `Verified` status means reviewed by this platform's administrator, not certified by a government agency or environmental laboratory.
- The map requires internet access to load OpenStreetMap tiles.
- For production use, replace the JSON store and in-memory session store with managed persistent database/session services, add backups, audit logging, CSRF protection, stronger operational monitoring and a formal privacy policy.
