# House Rent & Electricity

Monthly rent, electricity and expense sharing for Akash, Sambhu and Suniti. React + TypeScript + Vite, data in LocalStorage, no backend.

## Run

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # calculation tests
npm run build   # typecheck + production build in dist/
```

## Structure

```
src/
  main.tsx                    entry point
  App.tsx                     current month state, wires sections together
  types.ts                    data types (MonthRecord, Expense, Settlement)
  styles.css                  mobile-first styles, light and dark
public/                       PWA manifest, icons, service worker (copied as-is into dist)
  lib/
    calculations.ts           every money calculation, pure functions, no React
    calculations.test.ts      spec examples and settlement totals
    storage.ts                LocalStorage load/save, new-month defaults
    format.ts                 INR, unit and month formatting (en-IN)
    messages.ts               copy-ready tenant and household messages
  components/
    ui/                       reusable pieces: Card, Breakdown, NumberField, CopyMessage
    sections/                 one component per dashboard section (MonthBar, Tenants,
                              Electricity, Expenses, Cleaning, Settlement)
```

## Install as an app (PWA)

The app can be installed on a phone or desktop and opens offline.

- `public/manifest.webmanifest` gives the name, colours and icons (`public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`).
- `public/sw.js` is a small service worker. It loads from the network first, so a new deploy shows up straight away, and falls back to the cached copy when offline. It is registered only in production builds (`src/main.tsx`).
- Installing needs HTTPS (any host such as Vercel gives you that) or `localhost`. It does not work over a plain `http://` LAN address.
- Android Chrome: menu → **Install app**. iPhone Safari: Share → **Add to Home Screen**. Desktop Chrome/Edge: install icon in the address bar.

## Calculation rules

All in `src/lib/calculations.ts`. `calculateSettlement(month)` returns the tenant bills and the household settlement.

**People:**
- **Tenants Rent A, B, C** are separate people with their own sub-meters. They pay the household.
- **Household: Akash, Sambhu, Suniti** receive the house rent and settle among themselves. There is no landlord.

1. **Tenant bill** = own rent + units × rate (₹10 by default, editable) + their share of ticked expenses.
   - Units come from either previous/current meter readings or a number typed directly (chosen per tenant).
   - Each tenant gets a copy-ready message with the full calculation.
2. **House rent** = Rent A + Rent B + Rent C, calculated automatically. Each household member receives it ÷ 3 (shown in the final settlement).
3. **Electricity bill:** the shared portion is calculated only once the bill arrives.
   - main meter units = final − initial reading
   - shared units = main − (A + B + C), split equally between Sambhu and Suniti. Akash does not share.
   - actual rate = company bill ÷ main units. Sambhu and Suniti pay their shared units at this actual rate, not the internal rate.
   - collection = tenant units × internal rate + shared units × actual rate
   - profit = collection − company bill (the same as tenant units × (internal rate − actual rate)), ÷ 3 to each household member. A negative profit (loss) is split the same way.
   - Example: 300 units, ₹1,800 bill (₹6/unit actual), ₹10 rate, 150 tenant units. Tenants pay ₹1,500, Sambhu and Suniti pay 150 × ₹6 = ₹900 (₹450 each), collection ₹2,400, profit ₹600, so ₹200 each.
4. **Cleaning:** room ₹500 and bathroom ₹300, each toggleable and editable. Suniti receives the total from Sambhu. Akash is not affected. It nets to ₹0.
5. **Additional expenses:** each expense has checkboxes for Akash, Sambhu, Suniti and Rent A, B, C. It is split equally among everyone ticked (for example all 3, or any 2). The household member who paid is credited the full amount.
   The section starts with **Any additional expenses this month?** Only when it is ticked does the expense form show and do the expenses count. Unticked, saved expenses are kept but left out of every bill, share, credit and message. New months start unticked.
6. **Household final amount** = the sum of the lines above.
   - Positive (+) = receives. Negative (−) = pays.
   - Check: tenant totals − household finals = company bill.

## Data

- LocalStorage key `house-rent-app:v2` holds every month.
- One "Month of" dropdown: choosing a month opens it, or creates it if it is new.
- A new month copies the tenant rents, rate, and cleaning settings from the closest earlier month. Every meter reading starts where last month's ended.
- Deleting an expense or a month asks for confirmation.
