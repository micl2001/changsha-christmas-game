
    /* ============================================================
       长沙圣诞寻树地图
       ============================================================ */
    "use strict";
    const $ = (s, el) => (el||document).querySelector(s);

    /* ---------- deterministic pseudo random ---------- */
    function mulberry(seed){ return function(){ seed|=0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed>>>15, 1|seed); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14) >>> 0) / 4294967296; }; }

    /* ============================================================
       贴纸图鉴 (SVG shapes, viewBox 0 0 100 100)
       ============================================================ */
    const STICKERS = {
      star:   c => `<polygon points="50,4 62,37 97,37 69,58 80,93 50,71 20,93 31,58 3,37 38,37" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`,
      heart:  c => `<path d="M50 86 C18 61 7 44 7 29 C7 15 19 6 31 6 C41 6 48 12 50 21 C52 12 59 6 69 6 C81 6 93 15 93 29 C93 44 82 61 50 86Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`,
      bell:   c => `<circle cx="50" cy="10" r="6" fill="#f2b544"/><path d="M50 14 C35 14 27 25 27 39 C27 52 24 60 18 67 L82 67 C76 60 73 52 73 39 C73 25 65 14 50 14Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="76" r="8" fill="#f2b544" stroke="#fff" stroke-width="3"/>`,
      gift:   c => `<rect x="20" y="40" width="60" height="48" rx="4" fill="${c}" stroke="#fff" stroke-width="3"/><rect x="13" y="25" width="74" height="17" rx="4" fill="${c}" stroke="#fff" stroke-width="3"/><rect x="44" y="25" width="12" height="63" fill="#ffd94d"/><circle cx="38" cy="17" r="9" fill="none" stroke="#ffd94d" stroke-width="6"/><circle cx="62" cy="17" r="9" fill="none" stroke="#ffd94d" stroke-width="6"/>`,
      snowman:c => `<circle cx="50" cy="68" r="24" fill="#ffffff" stroke="#cfe3ee" stroke-width="3"/><circle cx="50" cy="34" r="16" fill="#ffffff" stroke="#cfe3ee" stroke-width="3"/><rect x="30" y="44" width="40" height="9" rx="4.5" fill="${c}"/><polygon points="50,36 70,40 50,44" fill="#f08c2e"/><circle cx="44" cy="31" r="2.6" fill="#333"/><circle cx="56" cy="31" r="2.6" fill="#333"/><circle cx="50" cy="64" r="2.6" fill="#333"/><circle cx="50" cy="74" r="2.6" fill="#333"/>`,
      candy:  c => `<path d="M38 90 L38 36 A17 17 0 0 1 72 36 L72 44" fill="none" stroke="#ffffff" stroke-width="15" stroke-linecap="round"/><path d="M38 74 L38 62 M41 48 L31 40 M55 22 L48 33 M70 33 L61 26" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M38 90 L38 36 A17 17 0 0 1 72 36 L72 44" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="15" stroke-linecap="round" stroke-dasharray="0.1 200"/>`,
      ball:   c => `<line x1="50" y1="2" x2="50" y2="18" stroke="#c9a227" stroke-width="3"/><rect x="41" y="16" width="18" height="10" rx="3" fill="#f2b544"/><circle cx="50" cy="56" r="31" fill="${c}" stroke="#fff" stroke-width="3"/><ellipse cx="39" cy="45" rx="8" ry="12" fill="rgba(255,255,255,.45)"/>`,
      sock:   c => `<path d="M33 8 L63 8 L63 40 L82 56 A15 15 0 0 1 62 76 L35 58 A10 10 0 0 1 33 50 Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="30" y="4" width="36" height="13" rx="5" fill="#ffffff" stroke="#e3e3e3" stroke-width="2"/><path d="M33 30 L63 30" stroke="#ffd94d" stroke-width="5"/>`,
      tree:   c => `<rect x="44" y="80" width="12" height="14" fill="#8a5a2b"/><polygon points="50,4 74,38 26,38" fill="${c}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><polygon points="50,26 80,60 20,60" fill="${c}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><polygon points="50,48 86,84 14,84" fill="${c}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><polygon points="50,0 54,8 62,9 56,14 58,22 50,17 42,22 44,14 38,9 46,8" fill="#ffd94d"/>`,
      moon:   c => `<path d="M64 6 A42 42 0 1 0 64 94 A33 33 0 1 1 64 6Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><polygon points="76,16 79,24 87,24 81,29 83,37 76,32 69,37 71,29 65,24 73,24" fill="#ffe9a8"/>`,
      lantern:c => `<rect x="38" y="6" width="24" height="8" rx="2" fill="#8c2f24"/><ellipse cx="50" cy="46" rx="27" ry="33" fill="${c}" stroke="#fff" stroke-width="3"/><path d="M50 13 L50 79 M32 22 C40 38 40 54 32 70 M68 22 C60 38 60 54 68 70" stroke="rgba(120,20,10,.35)" stroke-width="2.5" fill="none"/><rect x="38" y="79" width="24" height="7" rx="2" fill="#8c2f24"/><line x1="50" y1="86" x2="50" y2="97" stroke="#f2b544" stroke-width="4"/>`,
      tea:    c => `<path d="M26 30 L74 30 L69 90 A6 6 0 0 1 63 95 L37 95 A6 6 0 0 1 31 90 Z" fill="#fdf3e0" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M28 48 L72 48 L69 88 A6 6 0 0 1 63 93 L37 93 A6 6 0 0 1 31 88 Z" fill="${c}"/><rect x="22" y="22" width="56" height="10" rx="5" fill="#3f7d53"/><line x1="62" y1="4" x2="56" y2="24" stroke="#d63c2f" stroke-width="6" stroke-linecap="round"/><circle cx="42" cy="76" r="4" fill="#5b3a1e"/><circle cx="54" cy="82" r="4" fill="#5b3a1e"/><circle cx="60" cy="72" r="4" fill="#5b3a1e"/>`,
      chili:  c => `<path d="M28 22 C58 28 80 52 74 80 C71 93 57 94 56 80 C54 58 42 40 24 34 C14 30 18 19 28 22Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M26 26 C22 16 28 8 38 6 C34 12 34 18 36 24 C32 27 28 28 26 26Z" fill="#2e7d46"/>`,
      orange: c => `<circle cx="50" cy="58" r="33" fill="${c}" stroke="#fff" stroke-width="3"/><path d="M50 26 C50 16 56 9 68 7 C68 18 61 25 50 26Z" fill="#2e7d46"/><circle cx="38" cy="48" r="6" fill="rgba(255,255,255,.4)"/>`,
      book:   c => `<path d="M50 24 C40 14 24 12 12 15 L12 82 C24 79 40 81 50 90 C60 81 76 79 88 82 L88 15 C76 12 60 14 50 24Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M50 24 L50 90" stroke="rgba(0,0,0,.2)" stroke-width="3"/><path d="M20 28 C30 25 40 27 45 31 M20 42 C30 39 40 41 45 45 M55 31 C60 27 70 25 80 28 M55 45 C60 41 70 39 80 42" stroke="rgba(255,255,255,.75)" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      flake:  c => `<g stroke="${c}" stroke-width="6" stroke-linecap="round"><line x1="50" y1="6" x2="50" y2="94"/><line x1="12" y1="28" x2="88" y2="72"/><line x1="88" y1="28" x2="12" y2="72"/><path d="M38 16 L50 26 L62 16 M38 84 L50 74 L62 84" fill="none" stroke-width="5"/></g>`,
      candle: c => `<rect x="36" y="38" width="28" height="52" rx="5" fill="${c}" stroke="#fff" stroke-width="3"/><path d="M50 6 C58 16 60 22 50 32 C40 22 42 16 50 6Z" fill="#ffb340"/><path d="M50 16 C54 21 54 25 50 29 C46 25 46 21 50 16Z" fill="#ffe9a8"/><rect x="28" y="88" width="44" height="7" rx="3.5" fill="#c9a227"/>`,
      hat:    c => `<path d="M18 68 C26 40 50 20 76 22 C90 23 90 38 78 42 C84 50 86 58 86 68 Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="12" y="64" width="78" height="16" rx="8" fill="#ffffff" stroke="#e8e8e8" stroke-width="2"/><circle cx="82" cy="30" r="10" fill="#ffffff" stroke="#e8e8e8" stroke-width="2"/>`,
      bow:    c => `<polygon points="48,50 12,28 12,72" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><polygon points="52,50 88,28 88,72" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="50" r="11" fill="${c}" stroke="#fff" stroke-width="3"/>`,
      deer:   c => `<path d="M28 34 C18 22 16 12 20 4 M28 34 C30 20 36 12 44 8 M72 34 C82 22 84 12 80 4 M72 34 C70 20 64 12 56 8" stroke="#a9743a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="50" cy="56" r="30" fill="${c}" stroke="#fff" stroke-width="3"/><circle cx="39" cy="52" r="3.4" fill="#333"/><circle cx="61" cy="52" r="3.4" fill="#333"/><ellipse cx="50" cy="64" rx="6" ry="4.6" fill="#d63c2f"/>`,
      /* ----- 建筑圣诞装扮专用贴纸（国潮几何风，与各建筑定妆图一一对应） ----- */
      lights: c => { const cols=["#e8503f","#ffd94d","#3fa7d6","#7bc950","#ff8ac2"];
        const pts=[[4,6],[28,20.5],[52,26],[76,20.5],[100,10],[124,20.5],[148,26],[172,20.5],[196,6]];
        let b=""; pts.forEach((p,i)=>{ const col=cols[i%cols.length];
          b+=`<line x1="${p[0]}" y1="${p[1]}" x2="${p[0]}" y2="${p[1]+4}" stroke="#8a6d1f" stroke-width="1.8"/><circle cx="${p[0]}" cy="${p[1]+9}" r="8" fill="${col}" opacity=".25"/><circle cx="${p[0]}" cy="${p[1]+9}" r="4.6" fill="${col}" stroke="#fff" stroke-width="1.6"/>`; });
        return `<path d="M4 6 Q52 44 100 10 Q148 44 196 6" fill="none" stroke="#c9a227" stroke-width="2.6"/>${b}`; },
      drape:  c => { const cols=["#e8503f","#ffd94d","#3fa7d6","#ff8ac2","#7bc950"]; let s=`<rect x="2" y="3" width="56" height="7" rx="3" fill="#c9a227" stroke="#fff" stroke-width="1.6"/>`;
        [9,19.5,30,40.5,51].forEach((x,si)=>{ s+=`<path d="M${x} 10 q3 30 0 116" fill="none" stroke="#c9a227" stroke-width="1.5" opacity=".75"/>`;
          [30,56,82,108].forEach((y,bi)=>{ const col=cols[(si+bi)%cols.length];
            s+=`<circle cx="${x}" cy="${y}" r="6.4" fill="${col}" opacity=".25"/><circle cx="${x}" cy="${y}" r="3.6" fill="${col}" stroke="#fff" stroke-width="1.3"/>`; }); });
        return s; },
      ring:   c => { const cols=["#e8503f","#ffd94d","#3fa7d6","#7bc950","#ff8ac2"]; let s=`<circle cx="50" cy="50" r="35" fill="none" stroke="#c9a227" stroke-width="3"/>`;
        for(let i=0;i<12;i++){ const a=i*Math.PI/6, x=50+35*Math.cos(a), y=50+35*Math.sin(a), col=cols[i%cols.length];
          s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.5" fill="${col}" opacity=".25"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.4" fill="${col}" stroke="#fff" stroke-width="1.5"/>`; }
        s+=`<polygon points="50,40 52.8,47 60,47.4 54.4,51.8 56.2,59 50,55 43.8,59 45.6,51.8 40,47.4 47.2,47" fill="#ffd94d"/>`;
        return s; },
      wreath: c => `<circle cx="50" cy="47" r="29" fill="none" stroke="#14532d" stroke-width="14"/><circle cx="50" cy="47" r="29" fill="none" stroke="#2e9e5b" stroke-width="14" stroke-dasharray="7 10" opacity=".75"/><circle cx="50" cy="47" r="21.5" fill="none" stroke="#c9a227" stroke-width="2" opacity=".8"/>
        <g fill="#e23c2e"><circle cx="28" cy="32" r="4.4"/><circle cx="72" cy="32" r="4.4"/><circle cx="24" cy="58" r="4.4"/><circle cx="76" cy="58" r="4.4"/><circle cx="50" cy="22" r="4.4"/></g>
        <g fill="#ffd94d"><circle cx="38" cy="25" r="3.2"/><circle cx="63" cy="70" r="3.2"/><circle cx="36" cy="70" r="3.2"/><circle cx="64" cy="25" r="3.2"/></g>
        <polygon points="47,79 26,66 28,88" fill="#c22e20" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><polygon points="53,79 74,66 72,88" fill="#c22e20" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="50" cy="79" r="6.4" fill="#e8503f" stroke="#fff" stroke-width="2.4"/>`,
      scarf:  c => `<path d="M6 34 Q28 22 50 32 Q72 42 94 30 L94 50 Q72 62 50 52 Q28 42 6 54 Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M22 30 L22 52 M40 31 L40 53 M60 36 L60 57 M78 34 L78 54" stroke="#ffd94d" stroke-width="4" opacity=".85"/><path d="M74 48 L92 46 L90 82 L76 82 Z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M77 82 L77 93 M83 82 L83 93 M89 82 L89 93" stroke="#ffd94d" stroke-width="3" stroke-linecap="round"/>`,
      giftpile:c => `<ellipse cx="50" cy="93" rx="38" ry="5" fill="rgba(20,30,20,.18)"/><rect x="13" y="58" width="74" height="34" rx="3" fill="#2b7f8a" stroke="#fff" stroke-width="3"/><rect x="44" y="58" width="11" height="34" fill="#ffd94d"/><rect x="13" y="71" width="74" height="5" fill="#ffd94d" opacity=".8"/><rect x="20" y="31" width="36" height="28" rx="3" fill="${c}" stroke="#fff" stroke-width="3"/><rect x="34" y="31" width="8" height="28" fill="#ffd94d"/><circle cx="30" cy="24" r="6.4" fill="none" stroke="#ffd94d" stroke-width="4.4"/><circle cx="46" cy="24" r="6.4" fill="none" stroke="#ffd94d" stroke-width="4.4"/><rect x="58" y="38" width="31" height="21" rx="3" fill="#e8503f" stroke="#fff" stroke-width="3"/><rect x="70" y="38" width="7" height="21" fill="#ffd94d"/>`,
      garland:c => `<path d="M6 6 Q100 56 194 6" fill="none" stroke="#14532d" stroke-width="14" stroke-linecap="round"/><path d="M6 6 Q100 56 194 6" fill="none" stroke="#2e9e5b" stroke-width="14" stroke-dasharray="8 11" stroke-linecap="round" opacity=".8"/>
        <g><circle cx="34" cy="21" r="5.4" fill="#e23c2e"/><circle cx="66" cy="33" r="5.4" fill="#ffd94d"/><circle cx="134" cy="33" r="5.4" fill="#e23c2e"/><circle cx="166" cy="21" r="5.4" fill="#ffd94d"/></g>
        <polygon points="96,32 74,20 76,42" fill="#c22e20" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><polygon points="104,32 126,20 124,42" fill="#c22e20" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="100" cy="32" r="6.4" fill="#e8503f" stroke="#fff" stroke-width="2.4"/>`,
      firework:c => { let s=""; for(let i=0;i<8;i++){ const a=i*Math.PI/4, x1=50+11*Math.cos(a), y1=50+11*Math.sin(a), x2=50+31*Math.cos(a), y2=50+31*Math.sin(a), x3=50+41*Math.cos(a), y3=50+41*Math.sin(a);
          s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/><circle cx="${x3.toFixed(1)}" cy="${y3.toFixed(1)}" r="4" fill="#ffd94d"/>`; }
        for(let i=0;i<8;i++){ const a=(i+0.5)*Math.PI/4, x=50+21*Math.cos(a), y=50+21*Math.sin(a);
          s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="${c}"/>`; }
        return s+`<circle cx="50" cy="50" r="5.4" fill="#fff3c4"/>`; },
      snowcap:c => `<path d="M2 7 Q16 0 30 6 Q45 12 60 5 Q75 0 90 6 Q104 12 118 5 L118 15 Q105 23 92 16 Q78 25 62 17 Q46 25 32 17 Q16 24 2 15 Z" fill="#ffffff" stroke="#cfe3ee" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 20 q2 6 0 9 M60 22 q2 6 0 9 M104 20 q2 6 0 9" stroke="#dff1fb" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      banner: c => `<rect x="0" y="2" width="36" height="6" rx="2" fill="#c9a227"/><rect x="5" y="8" width="26" height="54" rx="3" fill="#c22e20" stroke="#f2b544" stroke-width="2.2"/><text x="18" y="44" text-anchor="middle" font-size="21" font-weight="700" fill="#ffd94d">福</text><path d="M12 62 L12 72 M18 62 L18 74 M24 62 L24 72" stroke="#f2b544" stroke-width="2.6" stroke-linecap="round"/>`,
      /* ----- 半自由布置通用自由件 ----- */
      fence:  c => `<g stroke-linecap="round"><rect x="6" y="16" width="108" height="6" rx="3" fill="#8a5a34"/><rect x="6" y="30" width="108" height="6" rx="3" fill="#7a4e2c"/>
        <g fill="#96683c"><rect x="12" y="4" width="9" height="38" rx="3"/><rect x="40" y="4" width="9" height="38" rx="3"/><rect x="68" y="4" width="9" height="38" rx="3"/><rect x="96" y="4" width="9" height="38" rx="3"/></g>
        <g fill="#ffffff"><rect x="11" y="2" width="11" height="5" rx="2.5"/><rect x="39" y="2" width="11" height="5" rx="2.5"/><rect x="67" y="2" width="11" height="5" rx="2.5"/><rect x="95" y="2" width="11" height="5" rx="2.5"/></g>
        <circle cx="26" cy="19" r="4.4" fill="#e8503f"/><circle cx="54" cy="19" r="4.4" fill="#ffd94d"/><circle cx="82" cy="19" r="4.4" fill="#3fa7d6"/><circle cx="110" cy="19" r="4.4" fill="#ff8ac2"/></g>`,
      snowpile:c => `<ellipse cx="60" cy="41" rx="52" ry="3.4" fill="rgba(20,30,20,.15)"/><path d="M8 40 C14 22 34 16 48 24 C56 10 78 10 88 22 C102 16 112 26 112 40 Z" fill="#ffffff" stroke="#cfe3ee" stroke-width="2.6" stroke-linejoin="round"/><path d="M30 30 q3 -3 6 0 M74 26 q3 -3 6 0" stroke="#dff1fb" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M52 14 l1.6 3.8 3.8 1.6 -3.8 1.6 -1.6 3.8 -1.6 -3.8 -3.8 -1.6 3.8 -1.6 Z" fill="#bfe0ee"/><circle cx="94" cy="32" r="2.2" fill="#bfe0ee"/>`,
      pine:   c => `<path d="M14 84 C34 62 58 40 88 16" stroke="#5a4030" stroke-width="4.4" fill="none" stroke-linecap="round"/>
        <g stroke="#1e7a46" stroke-width="4" stroke-linecap="round"><path d="M30 68 L16 62 M34 62 L22 50 M44 54 L34 40 M52 46 L46 30 M62 38 L60 20 M40 58 L26 58 M50 48 L38 46 M60 40 L50 34 M72 30 L66 16"/></g>
        <g stroke="#2e9e5b" stroke-width="3" stroke-linecap="round"><path d="M36 60 L28 46 M56 42 L52 26 M68 32 L70 16"/></g>
        <g fill="#e23c2e"><circle cx="30" cy="56" r="5"/><circle cx="52" cy="38" r="5"/><circle cx="72" cy="24" r="5"/></g>
        <g transform="translate(84,66)"><path d="M0 -9 C-7 -9 -10 -4 -10 2 C-10 6 -11 8 -13 10 L13 10 C11 8 10 6 10 2 C10 -4 7 -9 0 -9Z" fill="#f2b544"/><circle cy="13.4" r="3.6" fill="#d69a1e"/></g>
        <polygon points="20,86 8,76 9,94" fill="#c22e20" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><polygon points="26,88 38,78 37,96" fill="#c22e20" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><circle cx="23" cy="87" r="5" fill="#e8503f" stroke="#fff" stroke-width="2.2"/>`,
    };
    /* 非方形贴纸的画布比例（灯串/灯帘/积雪/花环带/挂幅按槽位形状绘制） */
    const ART_VB = { lights:"0 0 200 50", drape:"0 0 60 130", snowcap:"0 0 120 30", garland:"0 0 200 44", banner:"0 0 36 76", fence:"0 0 120 44", snowpile:"0 0 120 44" };
    function stickerSVG(id, color, ghost){
      return `<svg viewBox="${ART_VB[id] || "0 0 100 100"}" ${ghost?'class="ghost"':''} aria-hidden="true">${STICKERS[id](color)}</svg>`;
    }

    /* ============================================================
       10 棵圣诞树 (procedural SVG, each unique)
       ============================================================ */
    const TREES = [
      { name:"柑橘星光树",   from:"橘子洲头",   leaf:["#2f7a44","#1d5c33","#123f24"], topper:"star",   sig:"citrus",   base:"lacquer", snow:.35 },
      { name:"枫香书院树",   from:"岳麓山",     leaf:["#35794a","#20603a","#143f27"], topper:"burst",  sig:"maple",    base:"lacquer", snow:.3 },
      { name:"青铜古韵树",   from:"湖南博物院", leaf:["#1f6b52","#17573f","#0f3d2c"], topper:"star",   sig:"bronze",   base:"black",   snow:.2 },
      { name:"霓虹摩登树",   from:"IFS 国金中心",leaf:["#1e6b4a","#155c3a","#0e4028"], topper:"burst",  sig:"tower",    base:"black",   snow:.15 },
      { name:"糖果甜心树",   from:"黄兴路步行街",leaf:["#2e7d46","#1f6136","#14402a"], topper:"bell",   sig:"paifang",  base:"lacquer", snow:.3 },
      { name:"诗意飞雪树",   from:"杜甫江阁",   leaf:["#2c7250","#1d5a3a","#123f27"], topper:"burst",  sig:"lantern",  base:"lacquer", snow:1 },
      { name:"灯笼暖心树",   from:"天心阁",     leaf:["#2f7a44","#1e5f34","#133f24"], topper:"pagoda", sig:"pavilion", base:"lacquer", snow:.35 },
      { name:"极光蓝银树",   from:"梅溪湖",     leaf:["#27694a","#1a5136","#103824"], topper:"burst",  sig:"petal",    base:"black",   snow:.55 },
      { name:"环球缤纷树",   from:"世界之窗",   leaf:["#2f7a44","#1d5c33","#123f24"], topper:"star",   sig:"eiffel",   base:"lacquer", snow:.3 },
      { name:"祈福金铃树",   from:"开福寺",     leaf:["#2c7042","#1c5730","#123c22"], topper:"bell",   sig:"lotus",    base:"lacquer", snow:.3 },
    ];
    /* 标志性主题挂件：以 (0,0) 为中心、约 ±10 的小框内绘制，金色同语系 */
    function sigSVG(sig, u){
      switch(sig){
        case "citrus": return `<circle r="6.4" fill="url(#oc${u})"/><path d="M.8 -6.2 C3 -9.4 6.4 -9.8 8.4 -8.2 C6.8 -5.6 3.4 -4.8 .8 -6.2Z" fill="#2e7d4f"/><ellipse cx="-2.2" cy="-2.4" rx="1.7" ry="1" fill="#fff" opacity=".7"/>`;
        case "maple": return `<path d="M0 -8.6 L1.9 -3.4 L7 -5.6 L4.4 -.6 L8.6 1 L3.6 2.2 L5.6 7.6 L.9 4.6 L0 9 L-.9 4.6 L-5.6 7.6 L-3.6 2.2 L-8.6 1 L-4.4 -.6 L-7 -5.6 L-1.9 -3.4Z" fill="#a93226" stroke="#e9bc4a" stroke-width=".9" stroke-linejoin="round"/>`;
        case "bronze": return `<rect x="-6.2" y="-7.4" width="12.4" height="14.8" rx="2" fill="#6e5322" stroke="#c9a227" stroke-width="1.1"/><path d="M-3.2 3.4 V-3.4 H3.2 V.6 H-.6" fill="none" stroke="#e8c96a" stroke-width="1.3"/>`;
        case "tower": return `<g fill="url(#gd${u})"><rect x="-6.4" y="-3" width="3.6" height="12"/><rect x="1.4" y="-8.6" width="3.6" height="17.6"/><rect x="-7.6" y="9" width="14.6" height="2"/></g><path d="M3.2 -8.6 V-11.4 M-4.6 -3 V-5.6" stroke="#d9a83c" stroke-width="1.3"/>`;
        case "paifang": return `<g fill="url(#gd${u})"><rect x="-9.4" y="-8.4" width="18.8" height="2.6"/><rect x="-7.4" y="-3.4" width="14.8" height="2.2"/><rect x="-6.2" y="-6" width="2.2" height="14.4"/><rect x="4" y="-6" width="2.2" height="14.4"/></g>`;
        case "lantern": return `<rect x="-2.6" y="-10" width="5.2" height="2" fill="url(#gd${u})"/><ellipse rx="6.2" ry="7.4" fill="url(#or${u})"/><path d="M-6.2 0 H6.2 M-4.4 -6.4 C-2 -2 -2 2 -4.4 6.4 M4.4 -6.4 C2 -2 2 2 4.4 6.4" stroke="rgba(110,30,16,.45)" stroke-width=".8" fill="none"/><rect x="-2.6" y="8" width="5.2" height="2" fill="url(#gd${u})"/><path d="M0 10 V13.4" stroke="#d9a83c" stroke-width="1.2"/>`;
        case "pavilion": return `<path d="M-9.6 -3.4 L0 -10 L9.6 -3.4 L6.4 -3.4 H-6.4Z" fill="url(#gd${u})"/><rect x="-5.2" y="-3.2" width="10.4" height="9.6" fill="#a93226"/><path d="M-1.9 6.4 V1.4 a1.9 1.9 0 0 1 3.8 0 V6.4Z" fill="#5d1409"/><rect x="-7" y="6.4" width="14" height="1.8" fill="url(#gd${u})"/>`;
        case "petal": return `<path d="M0 -8.8 C4.8 -3.4 4.8 3.4 0 9.4 C-4.8 3.4 -4.8 -3.4 0 -8.8Z" fill="#f3e3b3" stroke="#c9962e" stroke-width=".9"/><path d="M0 -6.4 V6.8" stroke="#c9962e" stroke-width=".8" opacity=".7"/>`;
        case "eiffel": return `<g stroke="#d9a83c" stroke-width="1.5" fill="none" stroke-linecap="round"><path d="M0 -11.6 V-9.4 M-1.2 -9.4 C-1.8 -3 -3.4 3.4 -6 9.4 M1.2 -9.4 C1.8 -3 3.4 3.4 6 9.4 M-3.4 1.6 H3.4 M-4.8 6 H4.8 M-6 9.4 H6"/></g>`;
        case "lotus": return `<g fill="url(#gd${u})"><path d="M0 5.8 C-3.4 .4 -3 -5 .2 -8.6 C3.2 -4.8 3.4 .6 0 5.8Z"/><path d="M-1.8 6.4 C-6.4 3.4 -8 -1 -7.8 -5.4 C-3.8 -3.8 -1.6 1 -1.8 6.4Z" opacity=".85"/><path d="M1.8 6.4 C6.4 3.4 8 -1 7.8 -5.4 C3.8 -3.8 1.6 1 1.8 6.4Z" opacity=".85"/></g><path d="M-8.6 8.6 a8.6 3.4 0 0 0 17.2 0" fill="none" stroke="#c9962e" stroke-width="1.1"/>`;
      }
      return "";
    }
    function treeSVG(t, seed){
      const rnd = mulberry(seed*977+13);
      const u = seed;   // 渐变 id 后缀：同一页里 10 棵树（网格/槽位/弹窗）互不撞 id
      const cx = 60;
      const LA = t.leaf[0], LB = t.leaf[1], LC = t.leaf[2];
      let s = `<svg viewBox="0 0 120 150" aria-hidden="true"><defs>`;
      s += `<linearGradient id="lf${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LA}"/><stop offset="1" stop-color="${LB}"/></linearGradient>`;
      s += `<linearGradient id="lf2${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LB}"/><stop offset="1" stop-color="${LC}"/></linearGradient>`;
      s += `<linearGradient id="gd${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d488"/><stop offset=".55" stop-color="#d9a83c"/><stop offset="1" stop-color="#b9821e"/></linearGradient>`;
      s += `<radialGradient id="ob${u}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#eec95e"/><stop offset="1" stop-color="#a87b1e"/></radialGradient>`;
      s += `<radialGradient id="or${u}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffc9ae"/><stop offset=".5" stop-color="#c0452c"/><stop offset="1" stop-color="#7e2013"/></radialGradient>`;
      s += `<radialGradient id="og${u}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#d3ecd2"/><stop offset=".5" stop-color="#2e7d4f"/><stop offset="1" stop-color="#143d24"/></radialGradient>`;
      s += `<radialGradient id="oc${u}" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#ffe3a1"/><stop offset=".55" stop-color="#f0a22e"/><stop offset="1" stop-color="#c96f07"/></radialGradient>`;
      s += `<radialGradient id="gl${u}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd97a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd97a" stop-opacity="0"/></radialGradient>`;
      s += `<linearGradient id="pt${u}" x1="0" y1="0" x2="0" y2="1">${t.base==="black"
        ? '<stop offset="0" stop-color="#35322c"/><stop offset="1" stop-color="#16130f"/>'
        : '<stop offset="0" stop-color="#b23a2a"/><stop offset="1" stop-color="#822114"/>'}</linearGradient>`;
      s += `</defs>`;
      // 地面柔影
      s += `<ellipse cx="60" cy="144.5" rx="33" ry="4.2" fill="#04140a" opacity=".22"/>`;
      // 树干 + 器型底座（漆红描金 / 黑金，带回纹带与鎏金口沿）
      s += `<rect x="56.8" y="119" width="6.4" height="11" fill="#4e3420"/>`;
      s += `<path d="M45.5 129.5 L74.5 129.5 L71 146 L49 146 Z" fill="url(#pt${u})"/>`;
      s += `<rect x="43.6" y="126.8" width="32.8" height="4.6" rx="2.2" fill="url(#gd${u})"/>`;
      let key = "";
      for(let kx=51; kx<=63; kx+=6.2) key += `M${kx.toFixed(1)} 142.6 V137.4 H${(kx+4.6).toFixed(1)} V140 H${(kx+2).toFixed(1)} `;
      s += `<path d="${key}" fill="none" stroke="#e9bc4a" stroke-width="1.15" opacity=".8"/>`;
      // 五层层叠枝叶（修长轮廓、层间深浅渐变、针叶纹理、月白积雪）
      const tiers=[ {ty:20,by:45,hw:14.5}, {ty:37,by:65,hw:22.5}, {ty:56,by:87,hw:30}, {ty:77,by:109,hw:37.5}, {ty:98,by:130,hw:44} ];
      function scallopSegs(tr){
        const n=5, x1=cx+tr.hw, step=(2*tr.hw)/n;
        let d="";
        for(let i=1;i<=n;i++) d+=` Q ${(x1-step*(i-.5)).toFixed(1)} ${tr.by+5} ${(x1-step*i).toFixed(1)} ${tr.by}`;
        return d;
      }
      function scallops(tr){ return `M ${cx+tr.hw} ${tr.by}` + scallopSegs(tr); }
      function tierPath(tr){
        return `M ${cx} ${tr.ty} C ${(cx+tr.hw*.5).toFixed(1)} ${tr.ty+5} ${(cx+tr.hw*.93).toFixed(1)} ${tr.by-9} ${cx+tr.hw} ${tr.by}`
          + scallopSegs(tr)
          + ` C ${(cx-tr.hw*.93).toFixed(1)} ${tr.by-9} ${(cx-tr.hw*.5).toFixed(1)} ${tr.ty+5} ${cx} ${tr.ty} Z`;
      }
      tiers.forEach((tr,i)=>{
        s += `<path d="${tierPath(tr)}" fill="url(#${i%2? "lf2":"lf"}${u})"/>`;
        s += `<path d="${scallops(tr)}" fill="none" stroke="rgba(3,24,12,.4)" stroke-width="1.1"/>`;
        let nd="";
        const cnt = 6+i*2;
        for(let k=0;k<cnt;k++){
          const fx = -0.85 + 1.7*(k/(cnt-1)) + (rnd()-.5)*.08;
          const nx = cx + fx*tr.hw, ny = tr.by - 2.5 - rnd()*3.5;
          nd += `M${nx.toFixed(1)} ${ny.toFixed(1)} l${(fx*2.6).toFixed(1)} 3.4 `;
        }
        s += `<path d="${nd}" stroke="rgba(220,255,225,.13)" stroke-width=".85" fill="none" stroke-linecap="round"/>`;
        if(t.snow>0){
          const n=5, step=(2*tr.hw)/n;
          for(let i2=1;i2<n;i2++){
            const sx = cx - tr.hw + step*i2;
            s += `<ellipse cx="${sx.toFixed(1)}" cy="${(tr.by-1.2).toFixed(1)}" rx="${(3.4*t.snow+1.2).toFixed(1)}" ry="${(1.7*t.snow+.5).toFixed(1)}" fill="#f7f3e8" opacity="${(0.5+0.4*t.snow).toFixed(2)}"/>`;
          }
        }
      });
      // 鎏金珠链：细线垂弧 + 等距金珠
      tiers.forEach((tr,i)=>{
        if(i<1 || i>3) return;
        const y0 = tr.ty + (tr.by-tr.ty)*.42, x0 = cx - tr.hw*.8, x1 = cx + tr.hw*.8, dip = tr.by+3.5;
        let beads="";
        for(let k=0;k<=8;k++){
          const tt=k/8, bx=(1-tt)*(1-tt)*x0+2*(1-tt)*tt*cx+tt*tt*x1, by=(1-tt)*(1-tt)*y0+2*(1-tt)*tt*dip+tt*tt*y0;
          beads += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="1.45" fill="#eec95e"/>`;
        }
        s += `<path d="M ${x0} ${y0} Q ${cx} ${dip} ${x1} ${y0}" stroke="rgba(160,116,32,.55)" stroke-width=".7" fill="none"/>${beads}`;
      });
      // 玻璃质感彩球（只用金 / 朱红 / 黛绿，渐变 + 高光点）+ 细灯串微光点
      const ballG=[`ob${u}`,`ob${u}`,`or${u}`,`og${u}`];
      tiers.forEach((tr,i)=>{
        if(i===0) return;
        const n = 2 + (i>2?1:0);
        for(let k=0;k<n;k++){
          const fx=(k+.5)/n-.5+(rnd()-.5)*.14;
          const ox=cx+fx*tr.hw*1.45, oy=tr.ty+(tr.by-tr.ty)*.66+rnd()*4;
          const r=3.1+rnd()*1.1, g=ballG[Math.floor(rnd()*ballG.length)];
          s += `<line x1="${ox.toFixed(1)}" y1="${(oy-r-2.4).toFixed(1)}" x2="${ox.toFixed(1)}" y2="${(oy-r).toFixed(1)}" stroke="rgba(20,40,24,.6)" stroke-width=".8"/>`;
          s += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#${g})"/>`;
          s += `<ellipse cx="${(ox-r*.36).toFixed(1)}" cy="${(oy-r*.4).toFixed(1)}" rx="${(r*.3).toFixed(1)}" ry="${(r*.18).toFixed(1)}" fill="#fff" opacity=".75"/>`;
        }
        for(let k=0;k<3;k++){
          const lx=cx+(rnd()-.5)*1.5*tr.hw*.8, ly=tr.ty+(tr.by-tr.ty)*(.3+rnd()*.45);
          s += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.6" fill="#ffdf9e" opacity=".22"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="1.05" fill="#ffeec2"/>`;
        }
      });
      // 标志性主题挂件：居中垂挂在第四层
      s += `<line x1="60" y1="86" x2="60" y2="89.5" stroke="rgba(20,40,24,.65)" stroke-width=".9"/>`;
      s += `<g transform="translate(60,99)">${sigSVG(t.sig, u)}</g>`;
      // 细碎星芒（克制点缀）
      s += `<path d="M25 33 l1.3 3.1 L29.4 37.4 l-3.1 1.3 L25 41.8 l-1.3 -3.1 L20.6 37.4 l3.1 -1.3 Z" fill="#f7e7bb" opacity=".8"/>`;
      s += `<path d="M96 55 l1 2.4 L99.4 58.4 l-2.4 1 L96 61.8 l-1 -2.4 L92.6 58.4 l2.4 -1 Z" fill="#f7e7bb" opacity=".55"/>`;
      // 树顶饰（金色同语系：金星 / 星芒 / 宝塔尖 / 金铃）
      s += `<circle cx="60" cy="11" r="12.5" fill="url(#gl${u})"/>`;
      if(t.topper==="star"){
        s += `<polygon points="60,1.5 62.8,8.6 70.4,8.8 64.4,13.4 66.5,20.8 60,16.5 53.5,20.8 55.6,13.4 49.6,8.8 57.2,8.6" fill="url(#gd${u})" stroke="#a87b1e" stroke-width=".7" stroke-linejoin="round"/>`;
      } else if(t.topper==="burst"){
        let rays="";
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4, L=k%2? 6:10.5, w=k%2? 1.5:2.1;
          rays += `<line x1="${(60+Math.sin(a)*2.6).toFixed(1)}" y1="${(11-Math.cos(a)*2.6).toFixed(1)}" x2="${(60+Math.sin(a)*L).toFixed(1)}" y2="${(11-Math.cos(a)*L).toFixed(1)}" stroke="url(#gd${u})" stroke-width="${w}" stroke-linecap="round"/>`;
        }
        s += rays + `<circle cx="60" cy="11" r="2.6" fill="url(#gd${u})" stroke="#a87b1e" stroke-width=".5"/>`;
      } else if(t.topper==="pagoda"){
        s += `<g fill="url(#gd${u})" stroke="rgba(110,74,14,.55)" stroke-width=".5"><path d="M51 8.6 L60 3.4 L69 8.6 L65.4 8.6 H54.6Z"/><path d="M53.4 14.4 L60 10.4 L66.6 14.4 L63.4 14.4 H56.6Z"/><rect x="57.4" y="14.4" width="5.2" height="4.4"/></g><circle cx="60" cy="2" r="1.5" fill="url(#gd${u})"/>`;
      } else if(t.topper==="bell"){
        s += `<g transform="translate(60,11)"><circle cy="-8.6" r="2" fill="none" stroke="#c9962e" stroke-width="1.3"/><path d="M0 -6.8 C-5.4 -6.8 -8 -3.4 -8 1.6 C-8 4.8 -8.8 6.8 -10.4 8.8 L10.4 8.8 C8.8 6.8 8 4.8 8 1.6 C8 -3.4 5.4 -6.8 0 -6.8Z" fill="url(#gd${u})" stroke="rgba(110,74,14,.5)" stroke-width=".5"/><rect x="-10.4" y="8.8" width="20.8" height="2" rx="1" fill="#b9821e"/><circle cy="13.4" r="2.2" fill="url(#gd${u})"/></g>`;
      }
      s += `</svg>`;
      return s;
    }


    /* ============================================================
       10 棵圣诞树 · 3D 版（与地图地标同一 three 语言：低多边形
       网格 + 夜景灯光 + 发光件，材质走 lmMat 同一语系）。解锁弹窗
       里是可拖拽旋转的实时 3D；进度槽 / 收藏卡 / 地点卡用同一
       模型的离屏渲染缩略图。WebGL / THREE 不可用时全部回退到
       上面的 SVG 树图（treeSVG），不开天窗、不报错。
       每棵的树形 / 主色 / 主挂件 / 顶饰 / 底座互不重复，按各自
       地标主题落实（装饰密度与红金配比参考已定版的 IFS 设计图）。
       ============================================================ */
    const TREE3D = [
      // 0 橘子洲 · 柑橘树：圆润蓬松、金橘挂满枝、红绸带、木栅栏座、橘子顶饰
      { crown:"round",  balls:[["#f0a22e",20,.21],["#eec95e",12,.17]], garland:"ribbon",  topper:"citrus",  sig:null,       base:"fence",     lights:10, snow:.3 },
      // 1 岳麓山 · 枫叶树：深绿缀红枫簇 + 金铃、灰石座、金铃顶饰
      { crown:"classic",balls:[["#c0452c",7,.18],["#eec95e",9,.16]],  garland:"beads",   topper:"bell",    sig:"maple",    base:"stone",     lights:12, snow:.3, extra:"maple" },
      // 2 湖南博物院 · 青铜树：青铜绿点缀、回纹牌挂件、鼎形座、星芒顶饰
      { crown:"classic",balls:[["#7d9b76",8,.17],["#c9a227",8,.16]],  garland:"beads",   topper:"burst",   sig:"plaque",   base:"ding",      lights:10, snow:.15 },
      // 3 IFS · 霓虹摩登树：修长塔形、酒红+金球与金珠链、金色双塔、黑金座、金星顶饰
      { crown:"tower",  balls:[["#a52a1e",15,.185],["#eec95e",14,.175]], garland:"beads", topper:"star",   sig:"towers",   base:"blackgold", lights:16, snow:.1 },
      // 4 黄兴路步行街 · 牌坊树：金色小牌坊、红灯笼串、市井暖光、木牌座、灯笼顶饰
      { crown:"classic",balls:[["#eec95e",10,.16],["#c0452c",6,.17]], garland:"lanterns", topper:"lantern", sig:"paifang",  base:"woodsign",  lights:14, snow:.25 },
      // 5 杜甫江阁 · 灯笼树：暖调、发光小红灯笼串 + 金铃、宝塔尖顶饰、石台座
      { crown:"classic",balls:[["#eec95e",8,.15],["#d9a83c",6,.14]], garland:"lanterns", topper:"pagoda",  sig:null,       base:"stonetable", lights:12, snow:.5, extra:"bells" },
      // 6 天心阁 · 城楼树：金顶小城楼挂件、红墙点缀、城砖纹座、城楼顶饰
      { crown:"classic",balls:[["#a93226",10,.17],["#eec95e",10,.16]], garland:"beads",  topper:"roof",    sig:"pavilion", base:"brick",     lights:12, snow:.3 },
      // 7 梅溪湖 · 花瓣树：月白 + 金花瓣挂饰、柔和暖光、花瓣形座、花瓣顶饰
      { crown:"round",  balls:[["#f3e3b3",10,.16],["#eec95e",8,.15]], garland:"lights",   topper:"flower",  sig:null,       base:"petal",     lights:16, snow:.45, extra:"petals" },
      // 8 世界之窗 · 铁塔树：金色小铁塔、摩天轮式光环、深红 + 金、深红金边座、光环星顶饰
      { crown:"classic",balls:[["#a52a1e",12,.17],["#eec95e",11,.16]], garland:"beads",  topper:"ringstar", sig:"eiffel",  base:"darkred",   lights:14, snow:.25, extra:"ring" },
      // 9 开福寺 · 金莲树：素金暖调、金莲顶饰、暖黄灯串、莲纹座
      { crown:"classic",balls:[["#eec95e",15,.17],["#d9a83c",8,.15]], garland:"lights",  topper:"lotus",   sig:null,       base:"lotus",     lights:18, snow:.25 },
    ];
    let tree3dFailed = false;
    const treeGroups = {};   // idx -> THREE.Group（构建一次，缩略图与弹窗共用）
    const treeThumbs = {};   // idx -> dataURL

    function t3Gold(ei){
      return new THREE.MeshStandardMaterial({ color:"#d9a83c", metalness:.65, roughness:.32,
        emissive:"#8a5c00", emissiveIntensity: ei != null ? ei : .3 });
    }
    function t3Fol(color){
      return new THREE.MeshStandardMaterial({ color:color, roughness:.92, metalness:0, flatShading:true,
        emissive:color, emissiveIntensity:.34 });
    }
    function t3Ball(color){
      return new THREE.MeshStandardMaterial({ color:color, metalness:.35, roughness:.28,
        emissive:color, emissiveIntensity:.3 });
    }
    function crownProfile(kind){
      if(kind === "tower") return [ {r:2.25,h:2.7,cy:3.15},{r:1.9,h:2.6,cy:4.6},{r:1.55,h:2.5,cy:6.0},{r:1.2,h:2.4,cy:7.35},{r:.85,h:2.3,cy:8.65} ];
      if(kind === "round") return [ {r:3.25,h:2.7,cy:3.0},{r:2.75,h:2.6,cy:4.55},{r:2.15,h:2.5,cy:6.05},{r:1.5,h:2.4,cy:7.5} ];
      return [ {r:3.05,h:3.0,cy:3.1},{r:2.5,h:2.9,cy:4.9},{r:1.9,h:2.8,cy:6.6},{r:1.3,h:2.7,cy:8.2} ];
    }
    function radiusAt(tiers, y){
      let r = 0;
      tiers.forEach(t=>{
        const y0 = t.cy - t.h/2, y1 = t.cy + t.h/2;
        if(y >= y0 && y <= y1) r = Math.max(r, t.r * (1 - (y - y0)/t.h));
      });
      return r;
    }
    function lanternMesh(R, hot){
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(R, 12, 9),
        new THREE.MeshStandardMaterial({ color:"#c22e20", emissive:"#ff5a2a", emissiveIntensity: hot ? .9 : .4, roughness:.55 }));
      body.scale.y = .82; g.add(body);
      const capG = new THREE.CylinderGeometry(R*.45, R*.58, R*.34, 10);
      const top = new THREE.Mesh(capG, t3Gold(.2)); top.position.y = R*.88; g.add(top);
      const bot = new THREE.Mesh(capG, t3Gold(.2)); bot.position.y = -R*.88; g.add(bot);
      return g;
    }
    function starMesh(R, r, depth, mat){
      const sh = new THREE.Shape();
      for(let i=0;i<10;i++){
        const a = Math.PI/2 + i*Math.PI/5, rad = i%2 ? r : R;
        const px = Math.cos(a)*rad, py = Math.sin(a)*rad;
        i ? sh.lineTo(px,py) : sh.moveTo(px,py);
      }
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth:depth, bevelEnabled:false });
      geo.translate(0, 0, -depth/2);
      return new THREE.Mesh(geo, mat);
    }
    function bellMesh(R, mat){
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 10), mat);
      body.scale.y = .88; g.add(body);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(R*1.02, R*1.08, R*.22, 14),
        new THREE.MeshStandardMaterial({ color:"#b9821e", metalness:.6, roughness:.4 }));
      rim.position.y = -R*.72; g.add(rim);
      const clap = new THREE.Mesh(new THREE.SphereGeometry(R*.3, 10, 8), mat);
      clap.position.y = -R*1.02; g.add(clap);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(R*.34, R*.09, 8, 16), mat);
      loop.position.y = R*.95; g.add(loop);
      return g;
    }
    function buildTopper(kind, y){
      const g = new THREE.Group(); g.position.y = y;
      const gold = t3Gold(.45);
      if(kind === "star"){
        g.add(starMesh(.62, .27, .16, gold));
        const core = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8),
          new THREE.MeshStandardMaterial({ color:"#ffe9a8", emissive:"#ffca4d", emissiveIntensity:2.2 }));
        g.add(core);
      } else if(kind === "burst"){
        const c = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), gold); g.add(c);
        for(let i=0;i<8;i++){
          const a = i*Math.PI/4, L = i%2 ? .42 : .62;
          const ray = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, L, 6), gold);
          ray.position.set(Math.cos(a)*L*.62, Math.sin(a)*L*.62, 0);
          ray.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
          g.add(ray);
        }
      } else if(kind === "bell"){
        g.add(bellMesh(.4, gold));
      } else if(kind === "pagoda"){
        g.add(lmRoof(1.15, 1.15, .5, gold, 0, 0, 0));
        g.add(lmRoof(.82, .82, .42, gold, 0, .4, 0));
        g.add(lmBox(.34, .3, .34, gold, 0, .72, 0));
        const tip = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), gold); tip.position.y = 1.12; g.add(tip);
      } else if(kind === "roof"){
        g.add(lmBox(.85, .42, .85, lmMat("#a93226", { rough:.6 }), 0, 0, 0));
        g.add(lmRoof(1.25, 1.25, .55, gold, 0, .42, 0));
        const tip = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), gold); tip.position.y = 1.06; g.add(tip);
      } else if(kind === "lotus"){
        for(let i=0;i<5;i++){
          const a = i/5*Math.PI*2;
          const p = new THREE.Mesh(new THREE.ConeGeometry(.17, .55, 6), gold);
          p.position.set(Math.cos(a)*.24, .12, Math.sin(a)*.24);
          p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(Math.cos(a)*.55, 1, Math.sin(a)*.55).normalize());
          g.add(p);
        }
        const c = new THREE.Mesh(new THREE.ConeGeometry(.16, .6, 6), gold); c.position.y = .22; g.add(c);
      } else if(kind === "ringstar"){
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .055, 8, 36), gold);
        g.add(ring);
        g.add(starMesh(.4, .18, .12, gold));
      } else if(kind === "flower"){
        const petalM = new THREE.MeshStandardMaterial({ color:"#f7ecd2", roughness:.6, emissive:"#ffe9b8", emissiveIntensity:.25 });
        for(let i=0;i<5;i++){
          const a = i/5*Math.PI*2;
          const p = new THREE.Mesh(new THREE.SphereGeometry(.27, 10, 8), petalM);
          p.scale.set(1, .32, 1.5);
          p.position.set(Math.cos(a)*.3, 0, Math.sin(a)*.3);
          p.rotation.y = -a + Math.PI/2;
          g.add(p);
        }
        const c = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), gold); c.position.y = .06; g.add(c);
      } else if(kind === "citrus"){
        const o = new THREE.Mesh(new THREE.SphereGeometry(.44, 14, 11), t3Ball("#f0a22e"));
        g.add(o);
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(.16, .5, 6), t3Fol("#2e7d4f"));
        leaf.position.set(.22, .48, 0); leaf.rotation.z = -.7; g.add(leaf);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .3, 6), lmMat("#5a3a20", {}));
        stem.position.y = .48; g.add(stem);
      } else if(kind === "lantern"){
        const l = lanternMesh(.42, true); g.add(l);
        const tas = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .4, 6),
          new THREE.MeshStandardMaterial({ color:"#d9a83c", emissive:"#8a5c00", emissiveIntensity:.3 }));
        tas.position.y = -.62; g.add(tas);
      }
      return g;
    }
    function buildBase(kind){
      const g = new THREE.Group();
      const gold = t3Gold(.3);
      if(kind === "blackgold"){
        const dark = lmMat("#17140f", { rough:.55, metal:.3 });
        g.add(lmBox(3.0, .85, 3.0, dark, 0, 0, 0));
        g.add(lmBox(3.22, .15, 3.22, gold, 0, .85, 0));
        g.add(lmBox(3.08, .1, 3.08, gold, 0, .34, 0));
      } else if(kind === "fence"){
        g.add(lmCyl(1.05, 1.32, .95, lmMat("#6b4226", { rough:.9 }), 0, 0, 0, 14));
        g.add(lmCyl(1.12, 1.12, .12, lmMat("#7d4f2c", { rough:.9 }), 0, .95, 0, 14));
        const postM = lmMat("#8a5a34", { rough:.9 });
        for(let i=0;i<10;i++){
          const a = i/10*Math.PI*2;
          g.add(lmBox(.15, .85, .15, postM, Math.cos(a)*2.35, 0, Math.sin(a)*2.35));
        }
        [0.3, 0.62].forEach(h=>{
          const rail = new THREE.Mesh(new THREE.TorusGeometry(2.35, .05, 6, 28), postM);
          rail.rotation.x = Math.PI/2; rail.position.y = h; g.add(rail);
        });
      } else if(kind === "stone"){
        const st = new THREE.MeshStandardMaterial({ color:"#8d97a3", roughness:.95, flatShading:true });
        g.add(lmCyl(1.5, 1.72, .8, st, 0, 0, 0, 8));
        g.add(lmCyl(1.62, 1.62, .14, lmMat("#6e7885", { rough:.95 }), 0, .8, 0, 8));
      } else if(kind === "stonetable"){
        const st = new THREE.MeshStandardMaterial({ color:"#97a0a8", roughness:.95, flatShading:true });
        g.add(lmBox(3.4, .5, 3.4, st, 0, 0, 0));
        g.add(lmBox(2.6, .45, 2.6, st, 0, .5, 0));
      } else if(kind === "brick"){
        g.add(lmBox(3.0, 1.0, 3.0, lmMat("#7a3b2e", { rough:.9 }), 0, 0, 0));
        g.add(lmBox(3.26, .16, 3.26, lmMat("#5d2d23", { rough:.9 }), 0, 1.0, 0));
        g.add(lmBox(3.04, .06, 3.04, lmMat("#93584a", { rough:.9 }), 0, .33, 0));
        g.add(lmBox(3.04, .06, 3.04, lmMat("#93584a", { rough:.9 }), 0, .66, 0));
      } else if(kind === "ding"){
        const bz = new THREE.MeshStandardMaterial({ color:"#4f6b57", metalness:.55, roughness:.45 });
        g.add(lmBox(2.2, 1.0, 1.5, bz, 0, .45, 0));
        g.add(lmBox(2.46, .15, 1.72, t3Gold(.25), 0, 1.45, 0));
        [[-0.95,-0.55],[0.95,-0.55],[-0.95,0.55],[0.95,0.55]].forEach(p=>{
          g.add(lmCyl(.11, .13, .5, bz, p[0], 0, p[1], 8));
        });
        [-1.22, 1.22].forEach(x=>{
          const h = new THREE.Mesh(new THREE.TorusGeometry(.32, .06, 8, 18, Math.PI), bz);
          h.position.set(x, 1.6, 0); h.rotation.y = Math.PI/2; g.add(h);
        });
      } else if(kind === "darkred"){
        g.add(lmCyl(1.45, 1.62, .95, lmMat("#7e2013", { rough:.6 }), 0, 0, 0, 16));
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.48, .06, 8, 28), gold);
        rim.rotation.x = Math.PI/2; rim.position.y = .95; g.add(rim);
        const band = new THREE.Mesh(new THREE.TorusGeometry(1.55, .045, 8, 28), gold);
        band.rotation.x = Math.PI/2; band.position.y = .45; g.add(band);
      } else if(kind === "petal"){
        g.add(lmCyl(1.7, 1.88, .55, lmMat("#efe6d0", { rough:.7 }), 0, 0, 0, 16));
        const pm = new THREE.MeshStandardMaterial({ color:"#f7ecd2", roughness:.65, emissive:"#ffe9b8", emissiveIntensity:.15 });
        for(let i=0;i<8;i++){
          const a = i/8*Math.PI*2;
          const p = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8), pm);
          p.scale.set(1, .3, 1.45);
          p.position.set(Math.cos(a)*1.95, .3, Math.sin(a)*1.95);
          p.rotation.y = -a + Math.PI/2;
          g.add(p);
        }
      } else if(kind === "lotus"){
        g.add(lmCyl(1.5, 1.72, .62, lmMat("#7c2d1e", { rough:.6 }), 0, 0, 0, 16));
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.52, .055, 8, 28), gold);
        rim.rotation.x = Math.PI/2; rim.position.y = .62; g.add(rim);
        for(let i=0;i<8;i++){
          const a = i/8*Math.PI*2;
          const p = new THREE.Mesh(new THREE.ConeGeometry(.2, .5, 6), gold);
          p.position.set(Math.cos(a)*1.58, .68, Math.sin(a)*1.58);
          p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(Math.cos(a)*.6, 1, Math.sin(a)*.6).normalize());
          g.add(p);
        }
      } else { // woodsign
        g.add(lmBox(2.9, .95, 2.9, lmMat("#6e4525", { rough:.9 }), 0, 0, 0));
        g.add(lmBox(3.06, .12, 3.06, lmMat("#59371d", { rough:.9 }), 0, .95, 0));
        g.add(lmBox(1.5, .55, .08, lmMat("#a97c46", { rough:.8 }), 0, .3, 1.46));
      }
      return g;
    }
    function buildSig(kind){
      const g = new THREE.Group();
      const gold = t3Gold(.5);
      if(kind === "towers"){
        g.add(lmBox(1.35, .09, .34, lmMat("#17140f", { rough:.5, metal:.3 }), 0, -.55, 0));
        g.add(lmBox(.34, 1.5, .3, gold, -.32, -.5, 0));
        g.add(lmBox(.34, 2.0, .3, gold, .3, -.5, 0));
      } else if(kind === "plaque"){
        g.add(lmBox(1.05, 1.3, .09, gold, 0, -.65, 0));
        g.add(lmBox(.85, 1.1, .13, new THREE.MeshStandardMaterial({ color:"#4f6b57", metalness:.55, roughness:.45 }), 0, -.65, .01));
      } else if(kind === "paifang"){
        g.add(lmCyl(.06, .06, 1.15, gold, -.48, -.58, 0, 8));
        g.add(lmCyl(.06, .06, 1.15, gold, .48, -.58, 0, 8));
        g.add(lmBox(1.3, .15, .13, gold, 0, .32, 0));
        g.add(lmBox(1.05, .13, .13, gold, 0, -.02, 0));
        g.add(lmRoof(.9, .3, .3, gold, 0, .47, 0));
      } else if(kind === "pavilion"){
        g.add(lmBox(1.25, .12, .55, lmMat("#5d2d23", { rough:.8 }), 0, -.62, 0));
        g.add(lmBox(.88, .62, .44, lmMat("#a93226", { rough:.6 }), 0, -.56, 0));
        g.add(lmRoof(1.2, .72, .48, gold, 0, .06, 0));
        g.add(lmRoof(.8, .5, .34, gold, 0, .44, 0));
      } else if(kind === "eiffel"){
        const legL = lmBox(.13, 1.35, .13, gold, -.26, -.62, 0); legL.rotation.z = .3; g.add(legL);
        const legR = lmBox(.13, 1.35, .13, gold, .26, -.62, 0); legR.rotation.z = -.3; g.add(legR);
        g.add(lmBox(.85, .1, .14, gold, 0, -.18, 0));
        g.add(lmBox(.55, .09, .14, gold, 0, .3, 0));
        g.add(lmBox(.17, .62, .15, gold, 0, .34, 0));
        g.add(lmCyl(.03, .05, .42, gold, 0, .96, 0, 6));
      } else if(kind === "maple"){
        const leafM = new THREE.MeshStandardMaterial({ color:"#a93226", roughness:.6, emissive:"#7e1408", emissiveIntensity:.3, flatShading:true });
        [[-.4,.1,.2],[.35,-.25,-.15],[0,-.55,.35]].forEach(p=>{
          const s = starMesh(.34, .15, .06, leafM);
          s.position.set(p[0], p[1], p[2]); s.rotation.z = p[0]*2;
          g.add(s);
        });
        const b = bellMesh(.17, t3Gold(.5)); b.position.set(.42, .28, .1); g.add(b);
      }
      return g;
    }
    /* ============================================================
       参数工厂（本轮重构，思路参照 3d-web-game-dev-skills 的
       generate-low-poly-model）：buildTree3D = 参数（树高 h / 树冠
       轮廓 crown / 层数（轮廓自带）/ 彩球组 balls / 挂件密度
       density / 灯点 lights / 顶饰 / 底座 / 标志挂件）→ 部件组装
       → mergeTreeGroup 按材质分桶合并几何并烘焙顶点色（每棵树
       ≤4 次绘制）→ validateTree3D 自检（几何完整 / 变换链行列式
       >0 手性 / 包围盒 / 导出重载冒烟）。合并或自检任一失败都
       回退未合并的原始组——原始组正是上一版已验证的构建路径，
       保证真机上模型必然可见。主题、轮廓、配色、标志挂件与
       上一版完全一致，本重构只换实现方法、不换设计。
       ============================================================ */
    function mergeTreeGroup(raw){
      raw.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(raw.matrixWorld).invert();
      const buckets = { flat:[], std:[], metal:[], glow:[] };
      raw.traverse(o=>{
        if(!o.isMesh || !o.geometry) return;
        const m = o.material || {};
        const ei = m.emissiveIntensity || 0;
        const col = (m.color ? new THREE.Color(m.color) : new THREE.Color("#ffffff"));
        if(m.emissive && ei > 0) col.add(new THREE.Color(m.emissive).multiplyScalar(ei * .6));
        let key = "std";
        if(ei >= 1.5){
          key = "glow";
          col.copy(m.emissive ? new THREE.Color(m.emissive) : col).multiplyScalar(.95)
               .add((m.color ? new THREE.Color(m.color) : new THREE.Color("#000000")).multiplyScalar(.18));
        }
        else if((m.metalness || 0) >= .5) key = "metal";
        else if(m.flatShading) key = "flat";
        let geo = o.geometry.clone();
        if(geo.index) geo = geo.toNonIndexed();
        const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        geo.applyMatrix4(rel);
        buckets[key].push({ geo, col });
      });
      const mats = {
        flat:  new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.92, metalness:0, flatShading:true }),
        std:   new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.58, metalness:.12 }),
        metal: new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.38, metalness:.55, emissive:"#57400a", emissiveIntensity:.5 }),
        glow:  new THREE.MeshBasicMaterial({ vertexColors:true })
      };
      const out = new THREE.Group();
      Object.keys(buckets).forEach(key=>{
        const items = buckets[key];
        if(!items.length) return;
        let total = 0;
        items.forEach(it => { total += it.geo.getAttribute("position").count; });
        const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), colA = new Float32Array(total * 3);
        let off = 0;
        items.forEach(it=>{
          const p = it.geo.getAttribute("position"), n = it.geo.getAttribute("normal");
          pos.set(p.array, off * 3);
          if(n) nor.set(n.array, off * 3);
          for(let i = 0; i < p.count; i++){ colA[(off + i) * 3] = it.col.r; colA[(off + i) * 3 + 1] = it.col.g; colA[(off + i) * 3 + 2] = it.col.b; }
          off += p.count;
          it.geo.dispose();
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colA, 3));
        out.add(new THREE.Mesh(geo, mats[key]));
      });
      return out.children.length ? out : null;
    }
    function validateTree3D(group, idx){
      // 与地标同标准的一次性自检：几何完整 / 变换链行列式逐个验正
      // （手性，防镜像）/ 顶点有限 / 包围盒合理 / 导出重载冒烟
      const chk = { idx, ok:true, meshes:0, verts:0, detMin:Infinity, notes:[] };
      try{
        group.updateMatrixWorld(true);
        group.traverse(o=>{
          if(o.matrix) chk.detMin = Math.min(chk.detMin, o.matrix.determinant());
          if(o.isMesh){
            chk.meshes++;
            const pos = o.geometry && o.geometry.getAttribute("position");
            if(!pos || !pos.count){ chk.ok = false; chk.notes.push("empty-geometry"); return; }
            chk.verts += pos.count;
            for(let i = 0; i < pos.count; i++){
              if(!isFinite(pos.getX(i)) || !isFinite(pos.getY(i)) || !isFinite(pos.getZ(i))){ chk.ok = false; chk.notes.push("non-finite-vertex"); break; }
            }
          }
        });
        if(!(chk.detMin > 0)){ chk.ok = false; chk.notes.push("negative-determinant"); }
        const bb = new THREE.Box3().setFromObject(group);
        const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y;
        if(!(sy > 4 && sy < 16) || !(sx > 1 && sx < 14)){ chk.ok = false; chk.notes.push("bad-bounds"); }
        const re = new THREE.ObjectLoader().parse(group.toJSON());
        let rm = 0, rv = 0;
        re.traverse(o=>{ if(o.isMesh){ rm++; const p = o.geometry && o.geometry.getAttribute("position"); if(p) rv += p.count; } });
        if(rm !== chk.meshes || rv !== chk.verts){ chk.ok = false; chk.notes.push("reload-mismatch"); }
      }catch(e){ chk.ok = false; chk.notes.push("exception"); }
      if(window.console && console.info) console.info("[tree3d] 模型自检", chk);
      return chk.ok;
    }
    function buildTree3D(idx){
      if(treeGroups[idx]) return treeGroups[idx];
      const spec = TREE3D[idx], t = TREES[idx];
      const rnd = mulberry(idx*331 + 77);
      const g = new THREE.Group();
      g.add(buildBase(spec.base));
      // 树干
      g.add(lmCyl(.2, .3, 1.7, lmMat("#5a3a20", { rough:.95 }), 0, .8, 0, 8));
      // 树冠层叠锥体（双色交替出层次）；树高参数 h 缩放层位与层高（现行取值均为 1，造型不变）
      const tiers = crownProfile(spec.crown);
      const hScale = spec.h || 1;
      if(hScale !== 1) tiers.forEach(tr=>{ tr.cy *= hScale; tr.h *= hScale; });
      const folA = t3Fol(t.leaf[0]), folB = t3Fol(t.leaf[1]);
      tiers.forEach((tr, i)=>{
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tr.r, tr.h, 10), i%2 ? folB : folA);
        cone.position.y = tr.cy; g.add(cone);
        if(spec.crown === "round"){
          const blob = new THREE.Mesh(new THREE.SphereGeometry(tr.r*.8, 12, 9), i%2 ? folA : folB);
          blob.scale.y = .48; blob.position.y = tr.cy - tr.h*.18; g.add(blob);
        }
        if(spec.snow >= .3){
          const cap = new THREE.Mesh(new THREE.ConeGeometry(tr.r*.55, tr.h*.34, 10),
            new THREE.MeshStandardMaterial({ color:"#f7f3e8", roughness:1, flatShading:true }));
          cap.position.y = tr.cy + tr.h*.3; g.add(cap);
        }
      });
      const topY = Math.max.apply(null, tiers.map(tr => tr.cy + tr.h/2));
      // 彩球 / 主题果：贴在锥面上（确定性随机，与地标同种子法）
      const ballGeo = new THREE.SphereGeometry(1, 12, 9);
      spec.balls.forEach(set=>{
        const mat = t3Ball(set[0]);
        for(let i=0;i<set[1];i++){
          const tr = tiers[Math.floor(rnd()*tiers.length)];
          const f = .06 + rnd()*.74, a = rnd()*Math.PI*2;
          const rr = tr.r*(1-f)*.97;
          const b = new THREE.Mesh(ballGeo, mat);
          b.scale.setScalar(set[2]);
          b.position.set(Math.cos(a)*rr, tr.cy - tr.h/2 + f*tr.h - set[2]*.35, Math.sin(a)*rr);
          g.add(b);
        }
      });
      // 螺旋垂链：金珠 / 暖光点 / 红灯笼 / 红绸带，按树各选其一
      const yBot = tiers[0].cy - tiers[0].h/2 + .5, yTop = topY - 1.1;
      const steps = Math.round((spec.garland === "lanterns" ? 15 : 52) * (spec.density || 1));   // 挂件密度参数
      for(let i=0;i<=steps;i++){
        const f = i/steps, a = f*Math.PI*2*2.3 + .6;
        const y = yBot + (yTop - yBot)*f;
        const rr = radiusAt(tiers, y) + .14;
        const x = Math.cos(a)*rr, z = Math.sin(a)*rr;
        if(spec.garland === "beads"){
          const b = new THREE.Mesh(ballGeo, t3Gold(.35));
          b.scale.setScalar(.085); b.position.set(x, y, z); g.add(b);
        } else if(spec.garland === "ribbon"){
          const b = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color:"#c22e20", roughness:.5, emissive:"#7e1408", emissiveIntensity:.35 }));
          b.scale.set(.13, .07, .07); b.position.set(x, y, z); b.rotation.y = -a; g.add(b);
        } else if(spec.garland === "lights"){
          const b = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color:"#ffca7a", emissive:"#ffb84d", emissiveIntensity:3.2, roughness:.4 }));
          b.scale.setScalar(.1); b.position.set(x, y, z); g.add(b);
        } else if(spec.garland === "lanterns"){
          if(i%1 === 0){ const l = lanternMesh(.17, true); l.position.set(x, y - .12, z); g.add(l); }
        }
      }
      // 枝间暖光点（夜景发光件，与地标窗光同语言）
      const lightM = new THREE.MeshStandardMaterial({ color:"#ffe2ae", emissive:"#ffc46b", emissiveIntensity:2.7, roughness:.4 });
      for(let i=0;i<spec.lights;i++){
        const tr = tiers[Math.floor(rnd()*tiers.length)];
        const f = .15 + rnd()*.65, a = rnd()*Math.PI*2;
        const rr = tr.r*(1-f)*.99;
        const b = new THREE.Mesh(ballGeo, lightM);
        b.scale.setScalar(.07);
        b.position.set(Math.cos(a)*rr, tr.cy - tr.h/2 + f*tr.h, Math.sin(a)*rr);
        g.add(b);
      }
      // 额外主题件：枫叶簇 / 花瓣 / 金铃 / 摩天轮光环
      if(spec.extra === "maple"){
        const leafM = new THREE.MeshStandardMaterial({ color:"#b03a24", roughness:.6, emissive:"#7e1408", emissiveIntensity:.35, flatShading:true });
        for(let i=0;i<12;i++){
          const tr = tiers[Math.floor(rnd()*tiers.length)];
          const f = .1 + rnd()*.7, a = rnd()*Math.PI*2;
          const rr = tr.r*(1-f)*.99;
          const s = starMesh(.2, .09, .04, leafM);
          s.position.set(Math.cos(a)*rr, tr.cy - tr.h/2 + f*tr.h, Math.sin(a)*rr);
          s.rotation.set(rnd()*.8-.4, a, rnd()*.8-.4);
          g.add(s);
        }
      }
      if(spec.extra === "petals"){
        const pm = new THREE.MeshStandardMaterial({ color:"#f7ecd2", roughness:.6, emissive:"#ffe9b8", emissiveIntensity:.3 });
        for(let i=0;i<14;i++){
          const tr = tiers[Math.floor(rnd()*tiers.length)];
          const f = .1 + rnd()*.7, a = rnd()*Math.PI*2;
          const rr = tr.r*(1-f)*1.0;
          const p = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), pm);
          p.scale.set(1, .32, 1.5);
          p.position.set(Math.cos(a)*rr, tr.cy - tr.h/2 + f*tr.h, Math.sin(a)*rr);
          p.rotation.y = -a + Math.PI/2;
          g.add(p);
        }
      }
      if(spec.extra === "bells"){
        for(let i=0;i<7;i++){
          const tr = tiers[Math.floor(rnd()*tiers.length)];
          const f = .12 + rnd()*.62, a = rnd()*Math.PI*2;
          const rr = tr.r*(1-f)*.99;
          const b = bellMesh(.13, t3Gold(.5));
          b.position.set(Math.cos(a)*rr, tr.cy - tr.h/2 + f*tr.h - .1, Math.sin(a)*rr);
          g.add(b);
        }
      }
      if(spec.extra === "ring"){
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, .07, 8, 44), t3Gold(.55));
        ring.position.y = 5.5; ring.rotation.x = Math.PI/2 - .3; ring.rotation.y = .15;
        g.add(ring);
        for(let i=0;i<8;i++){
          const a = i/8*Math.PI*2;
          const b = new THREE.Mesh(ballGeo, lightM);
          b.scale.setScalar(.11);
          b.position.set(Math.cos(a)*3.6, 5.5 + Math.sin(a)*3.6*Math.sin(.3), Math.sin(a)*3.6*Math.cos(.3));
          g.add(b);
        }
      }
      // 标志性挂件：垂挂在树身正前方
      if(spec.sig){
        const sig = buildSig(spec.sig);
        const sy = 4.9;
        sig.position.set(0, sy, radiusAt(tiers, sy) + .5);
        const hang = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .8, 6), lmMat("#3a2a16", {}));
        hang.position.set(0, sy + .55, radiusAt(tiers, sy) + .42);
        g.add(hang); g.add(sig);
      }
      // 顶饰
      g.add(buildTopper(spec.topper, topY + .28));
      // 参数工厂收尾：合并几何 + 顶点色降绘制批次，过自检才采用；
      // 任一步失败回退原始组（上一版已验证路径），模型必然可见
      let finalG = g;
      try{
        const merged = mergeTreeGroup(g);
        if(merged && validateTree3D(merged, idx)) finalG = merged;
      }catch(e){ /* 保留原始组 */ }
      treeGroups[idx] = finalG;
      return finalG;
    }
    /* 与地标同款夜景灯光的小舞台（缩略图与弹窗共用打光） */
    function treeStageLights(scene){
      scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x1a2438, 1.65));
      scene.add(new THREE.AmbientLight(0xa8bcdd, .55));
      const sun = new THREE.DirectionalLight(0xffe2b0, 1.55);
      sun.position.set(6, 10, 7); scene.add(sun);
      const rim = new THREE.DirectionalLight(0x9db8ff, .7);
      rim.position.set(-7, 4, -6); scene.add(rim);
      const fill = new THREE.DirectionalLight(0xfff1d6, .55);
      fill.position.set(0, 5, 14); scene.add(fill);
    }
    function frameTreeCamera(camera){
      camera.position.set(6.85, 7.0, 16.8);
      camera.lookAt(0, 5.1, 0);
    }
    /* 离屏缩略图：懒建一个小渲染器，逐棵渲染成 data URL 缓存 */
    let thumbRenderer = null;
    function treeThumb(idx){
      if(treeThumbs[idx]) return treeThumbs[idx];
      if(tree3dFailed || !window.THREE) return null;
      try{
        if(!thumbRenderer){
          const cv = document.createElement("canvas");
          thumbRenderer = new THREE.WebGLRenderer({ canvas: cv, alpha:true, antialias:true, preserveDrawingBuffer:true });
          thumbRenderer.setPixelRatio(1);
          thumbRenderer.setSize(256, 320, false);
        }
        const scene = new THREE.Scene();
        treeStageLights(scene);
        const camera = new THREE.PerspectiveCamera(38, 256/320, .1, 100);
        frameTreeCamera(camera);
        const grp = buildTree3D(idx);
        grp.rotation.y = -.35;
        scene.add(grp);
        thumbRenderer.render(scene, camera);
        const url = thumbRenderer.domElement.toDataURL("image/png");
        scene.remove(grp); grp.rotation.y = 0;
        treeThumbs[idx] = url;
        return url;
      }catch(e){
        tree3dFailed = true;
        return null;
      }
    }
    function treeArtHTML(idx, h){
      const th = treeThumb(idx);
      if(th) return `<img src="${th}" height="${h}" alt="">`;
      return treeSVG(TREES[idx], idx + 1);
    }
    /* ---------- 解锁弹窗的实时 3D 展台：打开才建、关闭即销毁 ---------- */
    let treeStage = null;
    function stopTreeStage(){
      if(!treeStage) return;
      const st = treeStage; treeStage = null;
      st.dead = true;
      if(st.raf) cancelAnimationFrame(st.raf);
      if(st.group && st.group.parent) st.group.parent.remove(st.group);
      try{ st.renderer.dispose(); st.renderer.forceContextLoss(); }catch(e){}
      if(st.canvas && st.canvas.parentNode) st.canvas.parentNode.removeChild(st.canvas);
    }
    function startTreeStage(idx){
      const boxEl = $("#successTree");
      stopTreeStage();
      boxEl.innerHTML = "";
      if(tree3dFailed || !window.THREE){ boxEl.innerHTML = treeSVG(TREES[idx], idx + 1); return; }
      const cv = document.createElement("canvas");
      let renderer;
      try{
        renderer = new THREE.WebGLRenderer({ canvas: cv, alpha:true, antialias:true });
      }catch(e){
        tree3dFailed = true;
        boxEl.innerHTML = treeSVG(TREES[idx], idx + 1);
        return;
      }
      const W = Math.max(260, boxEl.clientWidth || 320), H = 216;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(W, H, false);
      cv.style.width = "100%"; cv.style.height = "100%";
      boxEl.appendChild(cv);
      const scene = new THREE.Scene();
      treeStageLights(scene);
      const camera = new THREE.PerspectiveCamera(38, W/H, .1, 100);
      const grp = buildTree3D(idx);
      scene.add(grp);
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const st = { renderer, canvas: cv, group: grp, raf: 0, dead: false,
        rotY: -.35, camH: 7.0, zoom: 1, drag: false, lastX: 0, lastY: 0, pinch: 0 };
      treeStage = st;
      const ptrs = new Map();
      cv.addEventListener("pointerdown", e=>{
        try{ cv.setPointerCapture(e.pointerId); }catch(err){}
        ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if(ptrs.size === 2){
          const pp = [...ptrs.values()];
          st.pinch = Math.hypot(pp[0][0]-pp[1][0], pp[0][1]-pp[1][1]);
        }
        st.drag = true; st.lastX = e.clientX; st.lastY = e.clientY;
      });
      cv.addEventListener("pointermove", e=>{
        if(!ptrs.has(e.pointerId)) return;
        ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if(ptrs.size === 2){
          const pp = [...ptrs.values()];
          const d = Math.hypot(pp[0][0]-pp[1][0], pp[0][1]-pp[1][1]);
          if(st.pinch) st.zoom = Math.min(1.6, Math.max(.65, st.zoom * (d/st.pinch)));
          st.pinch = d;
          return;
        }
        if(!st.drag) return;
        st.rotY += (e.clientX - st.lastX) * .011;
        st.camH = Math.min(9.6, Math.max(3.8, st.camH - (e.clientY - st.lastY) * .02));
        st.lastX = e.clientX; st.lastY = e.clientY;
      });
      const endP = e=>{
        ptrs.delete(e.pointerId);
        if(ptrs.size === 0){ st.drag = false; st.pinch = 0; }
      };
      cv.addEventListener("pointerup", endP);
      cv.addEventListener("pointercancel", endP);
      cv.addEventListener("wheel", e=>{
        e.preventDefault();
        st.zoom = Math.min(1.6, Math.max(.65, st.zoom * (e.deltaY < 0 ? 1.09 : .92)));
      }, { passive:false });
      const loop = ()=>{
        if(st.dead || treeStage !== st) return;
        if(!st.drag && !reduced) st.rotY += .005;
        grp.rotation.y = st.rotY;
        const off = new THREE.Vector3(6.85, st.camH - 5.1, 16.8);
        off.setLength(18.2 / st.zoom);
        camera.position.set(off.x, off.y + 5.1, off.z);
        camera.lookAt(0, 5.1, 0);
        renderer.render(scene, camera);
        st.raf = requestAnimationFrame(loop);
      };
      st.raf = requestAnimationFrame(loop);
    }


    /* ============================================================
       地标数据 + 场景
       ============================================================ */
    /* 地标数据：sig = 三个招牌关（烟花秀 / 灯序 / 摩天轮），
       game = 本轮新增的七个独立小游戏（见各 open* 函数）。 */
    const LM = [
      { id:"meixi",   name:"梅溪湖",       short:"梅溪湖",   x:128, y:150, tree:7, game:"catch", lng:112.9024548, lat:28.19967,
        sky:["#274b73","#cfe8f5"], ground:"#1d4e5e", },
      { id:"bowuyuan",name:"湖南博物院",   short:"湖南博物院", x:752, y:118, tree:2, game:"link", lng:112.9883389, lat:28.2153910,
        sky:["#3a4a6b","#f0d9ae"], ground:"#5c5340", },
      { id:"kaifu",   name:"开福寺",       short:"开福寺",   x:636, y:196, tree:9, lng:112.9726072, lat:28.2278732,
        sky:["#2c3e63","#f5deb0"], ground:"#33513c", sig:"simon" },
      { id:"shijie",  name:"世界之窗",     short:"世界之窗", x:884, y:238, tree:8, lng:113.0494073, lat:28.2402199,
        sky:["#1d3a6e","#bcd9f2"], ground:"#2c4a3e", sig:"coaster" },
      { id:"yuelu",   name:"岳麓山 · 爱晚亭", short:"岳麓山", x:150, y:330, tree:1, game:"spot", lng:112.9321703, lat:28.1840081,
        sky:["#274b63","#f7cf9a"], ground:"#2f5233", },
      { id:"juzizhou",name:"橘子洲头",     short:"橘子洲头", x:368, y:446, tree:0, lng:112.9547925, lat:28.171082,
        sky:["#2a4470","#f6cf9e"], ground:"#2f5d43", sig:"fireworks" },
      { id:"ifs",     name:"IFS 国金中心", short:"IFS国金",  x:556, y:330, tree:3, game:"stack", lng:112.9730974, lat:28.1956763,
        sky:["#1a2c50","#a9c6e8"], ground:"#39434f", },
      { id:"buxingjie",name:"黄兴路步行街", short:"步行街",  x:566, y:428, tree:4, game:"memory", lng:112.9708879, lat:28.1947447,
        sky:["#33284f","#f2b8a0"], ground:"#4a3040", },
      { id:"dufu",    name:"杜甫江阁",     short:"杜甫江阁", x:472, y:486, tree:5, game:"puzzle", lng:112.9630605, lat:28.1884645,
        sky:["#22355c","#cfe0f2"], ground:"#274b5e", },
      { id:"tianxin", name:"天心阁",       short:"天心阁",   x:664, y:548, tree:6, game:"stroke", lng:112.9758666, lat:28.1871623,
        sky:["#2c3a5e","#f0d3a0"], ground:"#4c4636", },
    ];

    const done = new Set();
    let currentLM = null;
    /* 每关的小游戏进度在本次游玩内保留（关掉弹窗再进来不丢失）：
       { finished:bool, sig:{ 各小游戏自己的进度字段 } } */
    const decorState = {};
    let gameState = null;

    