# Alabama FoodLink

**Live site:** https://jesunifemi03.github.io/foodlink/

FoodLink helps people in Huntsville and Madison County, Alabama find free food: pantries, free meals, kids' meal sites and one-day food giveaways. There is no account to create and nothing to download. Searches and locations are never saved.

This is the CS 410 class project of Team 2 at Alabama A&M University (Femi, Amarachi, Ayomide, Isegun and Tosin). It supports UN Sustainable Development Goal 2, Zero Hunger.

> **Prototype notice:** all 24 listings are fictional sample data. Addresses, phone numbers and hours are made up. Do not use this site to look for real food help yet.

## What it does

- **Search by ZIP code** or by your location (used once, never stored). Results are sorted by distance and show whether a place is open now.
- **Ask FoodLink (AI):** type what you need in plain English or Spanish, such as "free groceries for my kids, no ID 35801" or "comida para mi bebé ahora en el centro". FoodLink turns it into search filters you can see and remove.
- **Trust signals:** every listing shows a freshness badge (Verified / Check hours / Problem reported) and whether the organizer is verified.
- **Real map:** OpenStreetMap with Leaflet. If the map can't load, the app shows its built-in drawn map instead.
- **Full English and Spanish:** every screen, message and sample listing switches language with the EN / ES button.
- **Accessibility:** larger-text button (A+), skip link, screen-reader labels, keyboard access to results and map pins, and color contrast that meets WCAG 2.1 AA.
- **For organizers:** sign in with a password plus a 6-digit code, submit a listing, and a human reviewer approves it before anyone sees it.

## Security features

| Threat | How FoodLink handles it |
| --- | --- |
| Fake organizers | Password plus a 6-digit time-based code; 5 wrong tries lock sign-in for 60 seconds |
| Scam listings | Rule checks and AI screening flag money requests, SSN/bank requests, fake phone numbers, duplicates; a person must approve every listing |
| Code injection (XSS, SQL) | Input filter blocks scripts, event handlers, JavaScript links and SQL statements; all text is displayed with `textContent`, never run as code |
| Spam and abuse | Rate limits: 10 AI searches per minute, 3 submissions / 3 reports / 5 confirmations per 10 minutes |
| Privacy | No accounts, no saved searches, no location history |
| Accountability | Security log of sign-ins, lockouts, blocked input, approvals and rejections |

**Prototype limits:** the 6-digit code is a demo code shown on screen, and the checks run in the browser. A public launch needs a server, a real authenticator app or SMS codes, and a shared database (see "Next steps").

## Automated checks

- **Tests** (`.github/workflows/tests.yml`): Playwright browser tests run on every push. They cover search, English and Spanish requests, the "know"/"now" fix, the security filter, organizer sign-in and lockout, scam screening, approval, alerts consent, larger text, keyboard use, and accessibility scans (axe, WCAG 2.1 AA).
- **Security scan** (`.github/workflows/zap.yml`): an OWASP ZAP baseline scan of the live site, weekly or on demand from the Actions tab.
- **Dependabot** (`.github/dependabot.yml`): weekly alerts for outdated or vulnerable test tools and GitHub Actions.

Run the tests on your own computer:

```
npm install
npx playwright install chromium
npx playwright test
```

## Try the organizer demo

1. Tap **Food bank, church or nonprofit?** on the home screen.
2. Organization ID `manna-house`, password `FoodLink2026!`, and the 6-digit code shown in the green demo authenticator box.
3. Try **Fill scam example** then **Screen and submit** to see it flagged high risk.
4. Open **Review queue and security log** to approve or reject listings and see the log.

## Next steps

These need accounts or partners and are not built yet:

1. Real, phone-verified listings for 20–30 Huntsville and Madison food resources.
2. A shared database (Firebase) so submissions and confirmations are saved for everyone.
3. Real two-factor codes (authenticator app or SMS) and checks that each organization is real.
4. AI on the public site through a secure server, so no API key is ever in the browser.
5. Server-side validation and rate limits.
6. Working text alerts with recorded consent and STOP/HELP handling.
7. Testing with 5–10 residents and with local food bank staff.

## Credits

Map data © OpenStreetMap contributors. Map display by Leaflet. Built with HTML, CSS and JavaScript.
