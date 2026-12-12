# Rishi Corporate — Business Empire (personal edition)

Ek offline, single-player business tycoon game — aapke screenshots wale
Roblox game se inspired. Sab kuch browser mein chalta hai, koi install
ya account nahi chahiye.

## 🔗 Permanent link (phone + laptop)

**Online khelo / install karo:** https://rishiisharma1100-cpu.github.io/corporate-business-empire/

**Game file download (permanent):** https://github.com/rishiisharma1100-cpu/corporate-business-empire/releases/latest/download/Rishi-Corporate.html

Dono Android aur Windows par kaam karte hain. Download link hamesha latest
version deta hai — file ka naam `Rishi-Corporate.html` hi rehta hai.

## 📱 Apps (Android APK + Windows EXE)

- **Android APK:** https://github.com/rishiisharma1100-cpu/corporate-business-empire/releases/latest/download/Rishi-Corporate.apk
- **Windows EXE:** https://github.com/rishiisharma1100-cpu/corporate-business-empire/releases/latest/download/Rishi-Corporate-Windows.exe

### Android APK install
1. APK download karo (link phone ke Chrome mein kholo).
2. File Manager → Downloads → `Rishi-Corporate.apk` par tap karo.
3. "Install unknown apps" allow karo (Settings → Chrome/File Manager → Allow).
4. Install → universal icon se game kholo.

### Windows EXE
1. `Rishi-Corporate-Windows.exe` download karo.
2. Double-click karo. SmartScreen aaye to **More info → Run anyway** (app unsigned hai, code-signing certificate paid hota hai).
3. Koi install nahi chahiye — portable app hai, seedha chal jata hai.

> APK aur EXE dono ke andar wahi game hai jo browser version mein hai.
> Progress har device par alag save hoti hai.

### Android (Chrome)
1. Upar wala link Chrome mein kholo.
2. Right-top **⋮** menu → **Add to Home screen / Install app**.
3. Confirm karo — icon home screen par aa jayega, offline bhi chalega.

### Windows (Edge / Chrome)
1. Link kholo.
2. Address bar ke **install icon** par click karo, ya **⋮ → Apps → Install this site as an app**.
3. Start menu / taskbar par pin kar do.
4. Install karne par game ke andar **Group → Install the app** se **+10% income** perk milta hai.

### Game file (USB / WhatsApp se share)
- Download: **https://github.com/rishiisharma1100-cpu/corporate-business-empire/releases/latest/download/Rishi-Corporate.html**
- Ya repo mein `Rishi-Corporate.html` file kholo — ek hi file mein poora game hai.
- Kisi bhi phone ya laptop par bhej ke browser mein kholo.
- Hosted link wala install (home-screen app) isse nahi hota, lekin game poora chalta hai.

### Local (sirf is PC par)
- `index.html` double-click karo, **ya** `PLAY.bat` chalao.

> Progress har device ke browser mein alag save hoti hai. Settings → Save & backup
> se save export karke dusre device par import kar sakte ho.

## Game kaise khelna hai

1. **Businesses** — pehle grocery store kholo (Asia-Pacific sabse profitable region hai).
   - **Factory** units banata hai, **store** unhe retail price par bechta hai.
   - Factory ke bina store market se stock kharidta hai (margin kam).
   - **Service** businesses (media, real estate, energy, retail) flat profit dete hain.
2. **Contracts** — wholesale buyers sirf wahi goods maangte hain jo aap produce karte ho.
   - Time par deliver karo → 10% completion bonus.
   - Shortfall ho to per-unit penalty lagti hai.
3. **R&D** — efficiency, demand, output, slots, tax, subsidiary aur startup research.
   - **Megaprojects** (satellite, deep-sea mining, fusion, arcology) poore group ko boost karte hain.
4. **Stock Market** — dusri companies ke shares kharido/becho, dividends kamao.
   - Average cost aur unrealised P&L dikhta hai.
   - $1B net worth par apni company **IPO** kar sakte ho.
5. **Bank** — net worth ke against loan lo ya savings mein cash rakho.
6. **Subsidiaries** — nayi company found karo ya acquisition offers se kharido.
7. **Startups** — seed funding karo; IPO par multiple ka payout milta hai.
8. **Boardroom** — directors ki requests poori karo → cash bonus + mood.
   Chaaron directors 70+ mood par hain to +5% income perk.
9. **Leaderboard** — top 50 global groups mein pahuncho. Rank net worth se decide hota hai.
10. **Group & Rewards** — group perks (+10% each), app install (+10%), free reward, daily bonus, company store.

## Rules / mechanics

- Har **10 second** mein ek tick (Day) hota hai. Settings se 1× / 2× / 5× speed.
- Profit har tick par cash mein add hota hai; tax automatically katta hai.
- Game band hone par **offline earnings** milte hain (last profit ka 50%, max 720 ticks).
- Progress browser ke localStorage mein save hoti hai.

## Save / backup

- **Settings → Save & backup** se save export/import kar sakte ho.
- Reset karne se pehle export karna best hai.

## Develop / rebuild offline file

Game plain HTML/CSS/JS hai (koi build step nahi). Edit karne ke baad:

```powershell
node tools/build-offline.cjs
```

Ye `Rishi-Corporate.html` (single-file version) dobara bana deta hai.

## Note

Ye ek personal fan-made project hai. Koi bhi real brand, ticker ya person
fictional hai. Original multiplayer game khelna ho to Roblox par
"Corporate: Business Empire" search karo.
