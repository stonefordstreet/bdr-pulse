# BDR Pulse

**Am I on pace, am I reaching people, and who needs a follow-up?** A collapsible Chrome sidebar for outbound sales reps. Click a call outcome without switching away from the CRM.

[Download BDR Pulse v0.3](https://github.com/stonefordstreet/bdr-pulse/raw/refs/heads/main/BDR-Pulse.zip) · [Chrome test](chrome.cjs) · [Test runs](https://github.com/stonefordstreet/bdr-pulse/actions) · [GTM portfolio](https://github.com/stonefordstreet/gtm-engineering-portfolio)

## Try a fictional call block

1. Extract the ZIP. Open chrome://extensions, enable Developer mode and choose Load unpacked. Select the folder containing manifest.json. Use an authorised computer.
2. Pin BDR Pulse. Click its icon on a trusted HTTPS page, then the edge dot and any ring. The toolbar icon also removes the overlay.
3. Choose **Try demo**. Six connections from 24 calls gives 25%. Click **Connected** once to reach 7/25 (28%). Use the header arrow to collapse and the top rail button to hide. Demo activity resets on reload.
4. Return to your log. Open the gear to set targets and local hours. Use one tab for logging to avoid competing writes.

## Decisions behind the design

- A connected call increments calls and connections together. Conversations across channels are counted separately. The seven-day rate divides total connections by total calls.
- At 1 pm on a 9–5 shift with a 40-call goal, 20 calls are expected. With 12 logged, 28 remain at seven per hour. Pacing assumes even activity with no break adjustment. Seven-day goals count calendar days.
- Follow-ups use local time. Pin the icon for a due count while Chrome runs. +15 snoozes from now. The tick removes a reminder. Use aliases only. Demo reminders stay off the toolbar.
- Optional daily AI research spend is a cumulative AUD amount. Spend per booking is a period ratio. CSV export excludes aliases.

## Engineering and limits

Manifest V3, JavaScript and CSS. Manual entry. No CRM scraping, analytics, remote server or API keys. The toolbar injects an extension iframe into the selected HTTPS page. Local extension data is cleared on uninstall. Managed sites may block the overlay.

Run node test.cjs for logic tests. For browser tests install playwright@1.58.2 and set CHROME to the Chrome for Testing executable before running node chrome.cjs. The harness grants a temporary extension copy access to a fictional HTTPS origin and invokes the toolbar handler. Production CRM compatibility and a physical toolbar click are outside the test scope.

Independent prototype by Rohan Patel, built with AI assistance. Sidebar interaction inspired by @b.zehrfeldt’s AI spend tracker.
