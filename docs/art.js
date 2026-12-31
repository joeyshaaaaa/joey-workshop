// Ten ink and watercolour miniatures, drawn on a 112 by 100 grid.
(() => {
  const drawings = {
    face: `
      <path fill="#9f5231" d="M23 61C13 18 55 6 73 20c20 10 13 34 16 43l9 8q-7 14-28 12l-44-1-8-6Z"/>
      <path fill="#68a69b" d="M27 88q6-18 26-18t28 18q-25 7-54 0Z"/>
      <path fill="#ffdea8" d="M29 45q-12-5-9 8 1 10 12 9 7 15 23 15t24-16q10 0 10-12-2-6-9-3Q82 24 54 25T29 45Z"/>
      <path fill="#d97b37" d="M25 50Q13 19 45 14q28-9 39 13 5 7 0 26l-6 5Q76 36 66 34l6 10q-17-3-26-16 0 12-13 17l-3 12Z"/>
      <path stroke="#ffca65" d="M29 31q4-11 18-11m6 0q11-2 17 2" stroke-width="3"/>
      <path d="M37 46q5-3 9-1m16-1q5-3 9 0m-21 19q5 4 10 0" fill="none"/>
      <path fill="#3b3930" d="M39 51q4-4 6 0v5q-2 4-6 0ZM64 50q3-4 6 0v5q-3 5-6 0Z"/>
      <path stroke="#fff6d9" d="M41 51h.6M66 50h.6"/>
      <path stroke="#f39a71" d="M34 61h8m25-1h7" stroke-width="3"/>
      <path fill="#fff2c3" d="M65 27q-4-9 4-10l5 4 4-6q9 0 6 10 10 0 6 7l-8 1q-4 9-11 1-12 0-6-7Z"/>
      <circle cx="76" cy="27" r="3.3" fill="#f3ae40"/>
      <path fill="#ffe5a7" d="m43 76 10 7-7 5-9-10Zm22 0-10 7 7 5 9-10Z"/>`,
    fish: `
      <path d="M13 77q18 4 36-1t43 0M29 84l28-1m11-1 13-1" fill="none" stroke="#68a7aa"/>
      <path fill="#e39a42" d="M40 37q2-17 20-19l2 7 5-4 4 14m-9 30q5 12 19 4l-6-14"/>
      <path fill="#7fc3bd" d="M17 48Q42 18 78 42q5 0 17-17 4 11-2 21 9 7 7 17-13-1-22-10Q42 82 17 54l5-2Z"/>
      <path fill="#ffdf9e" d="M18 54q34 8 60-1-30 26-60 1Z"/>
      <path fill="#a8d1b1" d="M42 32q7 21-3 33-14-2-22-11l5-2-5-4q10-13 25-16Z"/>
      <circle cx="32" cy="46" r="5" fill="#fff6d3"/><circle cx="31" cy="46" r="2.4" fill="#3f3c2c"/>
      <path fill="#f6a940" d="M49 50q8-5 15 1l-6 8q-8-2-9-9Z"/>
      <path d="M52 39q2 5 6 0m5 4q3 6 6 0m17 1 5-7m-3 14 5 6" fill="none" stroke="#346a64" stroke-width="1.6"/>
      <g fill="#d9f2df" stroke="#498b9a"><circle cx="16" cy="35" r="4"/><circle cx="25" cy="20" r="6"/><circle cx="8" cy="25" r="2"/></g>`,
    fountain: `
      <ellipse fill="#81a191" cx="55" cy="84" rx="41" ry="7" stroke="none"/>
      <path fill="#d8ba88" d="M15 67v9q5 16 80 3v-9Z"/>
      <ellipse fill="#f3dda6" cx="55" cy="68" rx="43" ry="11"/>
      <ellipse fill="#85cdd3" cx="55" cy="67" rx="36" ry="7"/>
      <path fill="#d4b683" d="M46 42h19q-10 14 4 25-9 5-26 1 13-12 3-26Z"/>
      <path fill="#e9c98f" d="M30 38q4 13 25 14 20 0 26-14Z"/>
      <ellipse fill="#a6dfdc" cx="55" cy="38" rx="26" ry="6"/>
      <g stroke="#418ca2" fill="none" stroke-width="3"><path d="M55 34Q39 3 28 23M56 35Q73 5 88 21m-33 9V13M34 42q-9 7-6 21m49-20q9 6 6 21M43 44q-5 6-4 11m26-10q9 9 7 19"/>
      <path d="m26 28-1 2m66-4v2M20 49l-2 5m70-4 5 8" stroke-width="2"/></g>
      <path d="m55 4 3 6 6 2-6 3-3 6-3-6-6-3 6-2Z" fill="#ffbe52"/>
      <path d="M22 70h12m34 0h18M45 38h12" fill="none" stroke="#fff9d1"/>`,
    cinema: `
      <g transform="rotate(-6 56 56)"><rect x="20" y="34" width="71" height="50" rx="6" fill="#456d61"/>
      <path fill="#fce0a5" d="M20 36h71v12H20Z"/>
      <path fill="#5a4c40" d="m22 48 10-12h10L32 48Zm22 0 10-12h10L54 48Zm22 0 10-12h10L76 48Z"/>
      <g transform="rotate(-15 21 36)"><path fill="#fbe1a7" d="M20 24h71v12H20Z"/>
      <path fill="#564539" d="m25 24 10 12h10L35 24Zm22 0 10 12h10L57 24Zm22 0 10 12h10L79 24Z"/></g>
      <circle cx="24" cy="35" r="5" fill="#efb049"/>
      <path d="M49 55v21l18-11Z" fill="#fecd70"/><path d="M27 77h12m33 0h11" stroke="#9cbca2"/></g>`,
    pictures: `
      <g transform="rotate(-9 51 46)"><rect x="14" y="14" width="70" height="59" rx="4" fill="#ffdc91"/><rect x="20" y="20" width="58" height="43" rx="1" fill="#9ecaca"/></g>
      <g transform="rotate(5 63 55)"><rect x="26" y="25" width="71" height="61" rx="4" fill="#fff4cf"/><rect x="32" y="31" width="59" height="43" rx="1" fill="#a9d6d4"/>
      <circle cx="75" cy="43" r="6" fill="#ffc466"/><path fill="#7ca591" d="m32 59 17-16 16 18 15-9 11 12v10H32Z"/>
      <path fill="#c6d388" d="M32 60q15-3 31 4t28-2v12H32Z"/><path d="M40 53l9-10 8 10-8-4Z" fill="#fff9d8"/>
      <path d="M55 80h14" stroke="#b49066"/></g>`,
    paw: `
      <path fill="none" stroke-width="14" d="M70 78q28 6 23-23-2-6-8 0"/>
      <path fill="none" stroke="#e99843" stroke-width="10" d="M70 78q28 6 23-23-2-6-8 0"/>
      <path fill="#eea44d" d="M36 56q-18 20-7 24l5 2q-4 8 18 4 22 6 24-4l5-4q-3-22-14-24Z"/>
      <path fill="#fff0c8" d="M43 61q-8 8-5 19 10-3 15 5 4-8 14-4 1-14-6-19"/>
      <path fill="#ec9842" d="M25 39q-2-19 4-28l14 12q9-3 18-1l14-13q7 16 2 27 12 27-22 28T25 39Z"/>
      <path fill="#ffe6bb" d="M25 49q6-9 18-5l9-17 8 16q10-4 20 3 2 18-28 18-19 0-27-15Z" stroke="none"/>
      <path d="M35 41q4-7 8 0m17-1q5-7 9 0M48 49q4 6 8 0Z" fill="#513931"/>
      <path d="m16 46 14 3m-11 6 10-1m46-6 14-4m-14 9 12 1" fill="none"/>
      <path d="M37 64q16 5 31-1" stroke="#248779" stroke-width="5"/><circle fill="#ffce5b" cx="53" cy="69" r="4"/>`,
    rain: `
      <circle cx="76" cy="29" r="16" fill="#ffcd62"/>
      <path d="M77 7V3m16 13 5-3m-2 20 7 1M57 14l-6-5" stroke="#d67931" stroke-width="3"/>
      <path fill="#a6cbd5" d="M21 56q-17-15 3-24 3-20 26-9 18-8 24 10 20 0 20 12 2 14-14 14H31Z"/>
      <path d="M25 39q3-15 18-12m24 11q10-3 15 3" fill="none" stroke="#fffbe7" stroke-width="3"/>
      <g fill="#73bace" stroke="#3b767f"><path d="M35 62q-12 10-4 12 7 1 4-12Zm29 2q-13 11-3 13 6-1 3-13Zm18 6q-14 11-6 14 7 0 6-14ZM48 73q-12 10-4 12 5 2 4-12Z"/>
      <path d="M24 64l-4 7m31-8-3 4m46-2-5 8M30 83l-3 6m37-7-4 8" stroke-width="2.5"/></g>`,
    kite: `
      <g transform="rotate(12 56 40)"><path d="M55 6 87 29 56 71 21 29Z" fill="#f08a44"/><path d="M55 6 21 29h35v42l31-42H56Z" fill="#ffe7a2"/>
      <path d="M21 29h66M55 6l1 65" fill="none"/><path fill="#64a894" d="m24 32-13-2 2 12 11-10 1 15 9-4Zm61-1 4 13 8-6-12-7 12-4-6-8Z"/>
      <path d="M56 71q5 6 17 4t16 5q3 9-21 11" fill="none"/><path fill="#e78a54" d="m67 75 9-8 2 13-11-5-5 9-5-6Z"/></g>
      <path fill="none" stroke="#629484" d="M10 51q23 1 22 13-1 11-12 3m-3-6h6m62-7h13"/>`,
    camera: `
      <rect x="22" y="25" width="17" height="8" rx="3" fill="#a78a60"/>
      <path d="m40 33 6-11h21l7 11" fill="#f4ce83"/>
      <rect x="13" y="31" width="85" height="51" rx="8" fill="#e8c084"/>
      <path fill="#648e7f" d="M13 44h85v27H13Z"/>
      <circle cx="55" cy="56" r="21" fill="#fae1a2"/><circle cx="55" cy="56" r="16" fill="#395859"/>
      <circle cx="55" cy="56" r="10" fill="#699997"/><path d="M48 53q1-4 6-4" stroke-width="4" stroke="#fff9d3" fill="none"/>
      <rect x="78" y="35" width="13" height="7" rx="2" fill="#fff0b8"/><circle cx="23" cy="39" r="3" fill="#cf6436"/>
      <path d="M87 11q0 9 10 10-9 2-10 10-1-9-10-10 9-1 10-10Z" fill="#ffd265"/>`,
    spark: `
      <path fill="#f6b643" d="m38 48-12 6q-6 1-6-6l7-11-10-11q-4-6 4-7l13 2 8-12q4-4 7 2l3 14 14 4q5 4-1 8l-12 6-2 14q-3 6-8-1Z"/>
      <path fill="#fff6bd" d="m42 22 3 8 9 3-8 5-1 8-7-6-9 4 4-9-6-8 10 2Z" stroke="none"/>
      <path fill="#70a799" d="m51 50 6-6 36 35-6 7Z"/><path fill="#ef9248" d="m61 59 5-6 6 6-6 6Zm20 20 6-6 7 7-6 6Z"/>
      <path d="M80 18q2 10 12 12-10 1-12 11-1-10-11-11 10-2 11-12ZM25 61q1 12 13 13-12 1-13 12-1-11-13-12 12-2 13-13Z" fill="#ffdf78"/>
      <path d="M91 47v10m-5-5h10M48 78v10m-5-5h10" stroke="#b96635" stroke-width="3"/>`
  }
  window.workshopStamp = name => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('class','stamp')
    svg.setAttribute('viewBox','0 0 112 100')
    svg.setAttribute('aria-hidden','true')
    svg.innerHTML = '<ellipse fill="#b88c51" opacity=".12" cx="56" cy="88" rx="29" ry="3.5"/>' +
      '<g stroke="#69462e" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">' +
      (Object.hasOwn(drawings,name) ? drawings[name] : drawings.spark) + '</g>'
    return svg
  }
})()
