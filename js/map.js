"use strict";
/* ============================================================
       苹果地图式 3D 夜景地图
       引擎：MapLibre GL JS (WebGL) + OpenFreeMap 免费矢量瓦片 (免 key)
       真实长沙路网/水系/建筑轮廓 + fill-extrusion 按真实高度拉起 3D 楼块，
       夜景样式覆写 + 道路光带 + 雾效星空；10 个地标用专属精细模型标记突出。
       瓦片加载失败时退回程序化夜景示意（同样是密集楼块+光带，非手绘卡通）。
       ============================================================ */
    const markerEls = {};
    let navMap = null, mapOK = false, markersBuilt = false, pitch3D = true;
    const MAP_HOME = { center:[112.978, 28.203], zoom:11.35, pitch:52, bearing:-16 };

    function winGrid(x, y, cols, rows, dx, dy, w, h, seed){
      const rnd = mulberry(seed);
      let s = "";
      for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
        const p = rnd();
        if(p < 0.42) continue;
        const warm = rnd() > 0.35;
        s += `<rect x="${(x+c*dx).toFixed(1)}" y="${(y+r*dy).toFixed(1)}" width="${w}" height="${h}" fill="${warm ? "#ffca7a" : "#cfe6ff"}" opacity="${(0.35+rnd()*0.6).toFixed(2)}"/>`;
      }
      return s;
    }

    /* ---------- 地标专属精细模型（夜景版，按真实建筑形态绘制） ---------- */
    function landmarkModelNight(lm){
      const g = lm.id;
      const defs = `<defs>
        <linearGradient id="st-${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aeb9c4"/><stop offset="1" stop-color="#5d6874"/></linearGradient>
        <linearGradient id="gl-${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc0e8"/><stop offset=".55" stop-color="#3d6390"/><stop offset="1" stop-color="#223d5e"/></linearGradient>
        <linearGradient id="pt-${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f6f9"/><stop offset="1" stop-color="#93a9bd"/></linearGradient>
        <linearGradient id="bz-${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7150"/><stop offset="1" stop-color="#453723"/></linearGradient>
      </defs>`;
      let body = "";
      if(g==="juzizhou") body = `
        <polygon points="0,-96 -52,4 52,4" fill="rgba(255,190,90,.14)"/>
        <rect x="-34" y="-2" width="68" height="5" fill="#78838e"/>
        <rect x="-27" y="-12" width="54" height="10" fill="#8b96a1"/><rect x="-27" y="-12" width="54" height="3" fill="#a7b0b6"/>
        <rect x="-19" y="-21" width="38" height="9" fill="#9aa5af"/><rect x="-19" y="-21" width="38" height="3" fill="#a7b0b6"/>
        <rect x="-6" y="-27" width="12" height="6" fill="#e6dbc4"/>
        <path d="M-10 -27 L10 -27 L6 -33 L-6 -33 Z" fill="#3d5470"/>
        <path d="M-6 -33 L6 -33 L3.4 -38 L-3.4 -38 Z" fill="#3d5470"/>
        <circle cx="0" cy="-40" r="1.8" fill="#c9a227"/>
        <g fill="#f58a1f"><circle cx="-38" cy="-2" r="4.4"/><circle cx="38" cy="-2" r="4.4"/><circle cx="-27" cy="1" r="3.6"/><circle cx="27" cy="1" r="3.6"/></g>
        <g fill="#2e7d46"><circle cx="-38" cy="-6" r="6"/><circle cx="38" cy="-6" r="6"/></g>`;
      else if(g==="yuelu") body = `
        <polygon points="-52,2 -18,-44 8,2" fill="#14301d"/><polygon points="-4,2 24,-56 54,2" fill="#1a3d24"/>
        <polygon points="-4,2 24,-56 54,2 24,2" fill="rgba(160,220,255,.08)"/>
        <g transform="translate(2,-4)">
          <rect x="-15" y="-16" width="30" height="14" fill="#5a2318"/>
          <rect x="-10" y="-14" width="20" height="10" fill="#ffca7a" opacity=".92"/>
          <g fill="#8c2f24"><rect x="-13" y="-16" width="3.4" height="14"/><rect x="9.6" y="-16" width="3.4" height="14"/></g>
          <path d="M-21 -16 L21 -16 L13 -23 L-13 -23 Z" fill="#3a1f16"/>
          <path d="M-15 -23 L15 -23 L9 -30 L-9 -30 Z" fill="#47281b"/>
          <rect x="-4" y="-36" width="8" height="6" fill="#2c1a12"/>
        </g>
        <circle cx="-30" cy="-12" r="5" fill="#e2574c" opacity=".9"/><circle cx="34" cy="-16" r="4.2" fill="#e2574c" opacity=".85"/>
        <circle cx="40" cy="-66" r="6.5" fill="#fdf3c4"/>`;
      else if(g==="meixi") body = `
        <ellipse cx="0" cy="2" rx="50" ry="7" fill="#14406e"/>
        <ellipse cx="0" cy="1" rx="38" ry="4.4" fill="#2a6ea8" opacity=".55"/>
        <path d="M-48 0 C-44 -34 -22 -52 -2 -54 C-8 -30 -10 -12 -8 0 Z" fill="url(#pt-${g})"/>
        <path d="M48 0 C45 -40 26 -62 2 -64 C6 -36 8 -14 6 0 Z" fill="url(#pt-${g})" opacity=".92"/>
        <path d="M-20 0 C-16 -22 -6 -34 4 -36 C2 -20 2 -8 4 0 Z" fill="#c3d5e4"/>
        <path d="M-2 -54 C-8 -30 -10 -12 -8 0 M2 -64 C6 -36 8 -14 6 0" stroke="#7fe3ff" stroke-width="1.6" fill="none" opacity=".8"/>
        <rect x="-7" y="-7" width="14" height="7" fill="#ffca7a" opacity=".9"/>`;
      else if(g==="bowuyuan") body = `
        <rect x="-34" y="-2" width="68" height="5" fill="#57452e"/>
        <polygon points="-30,-2 -24,-30 24,-30 30,-2" fill="url(#bz-${g})"/>
        <polygon points="-38,-30 38,-30 30,-42 -30,-42" fill="#6d573c"/>
        <rect x="-38" y="-33" width="76" height="3" fill="#c9a86a" opacity=".8"/>
        ${winGrid(-26,-26,7,2,7.6,7,4.6,3.6,41)}
        <rect x="-2" y="-40" width="4" height="36" fill="#ffd98f" opacity=".85"/>
        <rect x="-8" y="-10" width="16" height="8" fill="#2c2115"/>`;
      else if(g==="kaifu") body = `
        <rect x="-26" y="-26" width="52" height="24" fill="#7c2d20"/>
        ${winGrid(-20,-20,5,2,8.4,7,4.4,3.4,53)}
        <path d="M-34 -26 C-18 -32 18 -32 34 -26 L26 -19 L-26 -19 Z" fill="#d9a441"/>
        <path d="M-24 -33 C-12 -38 12 -38 24 -33 L17 -27 L-17 -27 Z" fill="#e5b654"/>
        <rect x="-3" y="-42" width="6" height="6" fill="#8a5a1e"/>
        <rect x="-14" y="-12" width="28" height="10" fill="#5f2115"/>
        <circle cx="-40" cy="-14" r="4.6" fill="#e23c2e"/><circle cx="-40" cy="-14" r="8" fill="#e23c2e" opacity=".25"/>
        <circle cx="40" cy="-14" r="4.6" fill="#e23c2e"/><circle cx="40" cy="-14" r="8" fill="#e23c2e" opacity=".25"/>
        <line x1="-40" y1="-26" x2="-40" y2="-18" stroke="#c9a227" stroke-width="1.6"/><line x1="40" y1="-26" x2="40" y2="-18" stroke="#c9a227" stroke-width="1.6"/>`;
      else if(g==="shijie") body = `
        <g stroke="#ff8a66" stroke-width="2.6" fill="none"><circle cx="-16" cy="-38" r="24"/>
        <path d="M-16 -62 L-16 -14 M-40 -38 L8 -38 M-33 -55 L1 -21 M-33 -21 L1 -55" stroke-width="1.3"/></g>
        <g fill="#ffd94d"><circle cx="-16" cy="-62" r="3.4"/><circle cx="-16" cy="-14" r="3.4"/><circle cx="-40" cy="-38" r="3.4"/><circle cx="8" cy="-38" r="3.4"/></g>
        <circle cx="-16" cy="-38" r="4" fill="#f2b544"/>
        <path d="M-30 -14 L-24 0 M-2 -14 L4 0" stroke="#c65a3a" stroke-width="3"/>
        <polygon points="30,0 38,-52 46,0" fill="#9fb6c9"/><polygon points="38,-52 46,0 38,0" fill="#7590a8"/>
        <path d="M31 -18 L45 -18 M33 -32 L43 -32" stroke="#ffd98f" stroke-width="2"/>
        <circle cx="38" cy="-56" r="2.6" fill="#ff3b30"/>`;
      else if(g==="ifs") body = `
        <rect x="-46" y="-6" width="92" height="8" fill="#31465f"/>
        <rect x="-40" y="-96" width="27" height="92" fill="url(#gl-${g})"/>
        <rect x="2" y="-118" width="30" height="114" fill="url(#gl-${g})"/>
        ${winGrid(-37,-92,4,11,6.4,8,3.8,4.6,97)}
        ${winGrid(5,-114,4,14,6.6,7.8,3.8,4.6,131)}
        <text x="17" y="-122" text-anchor="middle" font-size="10.5" font-weight="800" fill="#ffd98f">IFS</text>
        <g transform="translate(0,-6)"><ellipse cx="-8" cy="-4" rx="7" ry="4.6" fill="#8d99a6"/><circle cx="-14" cy="-9" r="4" fill="#8d99a6"/><path d="M-17 -10 L-11 -8 M-11 -10 L-17 -8" stroke="#22303e" stroke-width="1.3"/>
        <ellipse cx="10" cy="-4" rx="7" ry="4.6" fill="#a7b2bd"/><circle cx="4" cy="-9" r="4" fill="#a7b2bd"/><path d="M1 -10 L7 -8 M7 -10 L1 -8" stroke="#22303e" stroke-width="1.3"/></g>`;
      else if(g==="buxingjie") body = `
        <g opacity=".92">
          <rect x="-42" y="-36" width="5" height="34" fill="#8c3b2a"/><rect x="37" y="-36" width="5" height="34" fill="#8c3b2a"/>
          <rect x="-46" y="-40" width="92" height="6" fill="#8c3b2a"/>
          <rect x="-32" y="-48" width="64" height="6" fill="#8c3b2a"/>
          <rect x="-19" y="-46.5" width="38" height="10" rx="1.5" fill="#a0271d"/>
          <text x="0" y="-39.5" text-anchor="middle" font-size="7.5" font-weight="800" fill="#ffe9a8">黄兴路步行街</text>
        </g>
        <rect x="-26" y="-3" width="52" height="5" fill="#78838e"/>
        <rect x="-10" y="-14" width="20" height="11" fill="#8b96a1"/>
        <rect x="-7" y="-23" width="14" height="9" fill="#9aa5af"/>
        <g fill="#8a6a34">
          <rect x="-3.6" y="-47" width="3" height="17"/><rect x="1" y="-47" width="3" height="17"/>
          <path d="M-6.4 -47 L6.4 -47 L4.6 -31 L-4.6 -31 Z"/>
          <path d="M-4.8 -63 L4.8 -63 L3.6 -47 L-3.6 -47 Z"/>
          <circle cx="0" cy="-67.5" r="4.5"/>
        </g>
        <path d="M-4.4 -61 L-10.5 -49 M4.4 -61 L9.5 -53" stroke="#8a6a34" stroke-width="2.6" stroke-linecap="round"/>
        <g><rect x="-34" y="-12" width="10" height="9" fill="#ff5d8f" opacity=".8"/><rect x="24" y="-12" width="10" height="9" fill="#5dd6ff" opacity=".8"/></g>`;
      else if(g==="dufu") body = `
        <rect x="-30" y="-4" width="60" height="6" fill="#5c5546"/>
        <g transform="translate(0,-4)">
          <rect x="-19" y="-16" width="38" height="12" fill="#e6dbc4"/>${winGrid(-15,-14,4,1,7.6,7,4.2,3.4,71)}
          <path d="M-26 -16 L26 -16 L17 -24 L-17 -24 Z" fill="#33506e"/>
          <rect x="-14" y="-36" width="28" height="12" fill="#e6dbc4"/>${winGrid(-10,-34,3,1,7,7,4,3.2,83)}
          <path d="M-20 -36 L20 -36 L13 -43 L-13 -43 Z" fill="#33506e"/>
          <rect x="-9" y="-54" width="18" height="11" fill="#e6dbc4"/>
          <path d="M-14 -54 L14 -54 L8 -61 L-8 -61 Z" fill="#3d5c80"/>
          <rect x="-1.4" y="-68" width="2.8" height="7" fill="#c9a86a"/>
        </g>`;
      else if(g==="tianxin") body = `
        <polygon points="-46,2 -38,-18 38,-18 46,2" fill="#4a4038"/>
        <g fill="#5d5044"><rect x="-38" y="-23" width="7" height="6"/><rect x="-24" y="-23" width="7" height="6"/><rect x="-10" y="-23" width="7" height="6"/><rect x="4" y="-23" width="7" height="6"/><rect x="18" y="-23" width="7" height="6"/><rect x="31" y="-23" width="7" height="6"/></g>
        <g transform="translate(0,-24)">
          <rect x="-15" y="-13" width="30" height="12" fill="#e6dbc4"/>${winGrid(-11,-11,3,1,7.4,7,4.2,3.4,61)}
          <path d="M-21 -13 L21 -13 L14 -20 L-14 -20 Z" fill="#6e4525"/>
          <path d="M-14 -20 L14 -20 L8 -27 L-8 -27 Z" fill="#7d5130"/>
        </g>
        <circle cx="-30" cy="-10" r="2.6" fill="#e23c2e"/><circle cx="30" cy="-10" r="2.6" fill="#e23c2e"/>`;
      return `<svg viewBox="-56 -128 112 136" aria-hidden="true">${defs}${body}</svg>`;
    }

    /* 兜底图专用标记：只有名字 + 大透明热区，没有任何光圈/贴图图标。
       真实地图模式下地标靠模型/真实建筑自身的灯光突出，不创建 HTML 标记。 */
    function createMarkerEl(lm){
      const el = document.createElement("div");
      el.className = "lm-hitmarker";
      el.setAttribute("role","button");
      el.setAttribute("aria-label", lm.name);
      el.tabIndex = 0;
      el.innerHTML = `<div class="lm-label">${lm.name}</div>`;
      el.addEventListener("click", ()=> openPlaceSheet(lm));
      el.addEventListener("keydown", e=>{ if(e.key==="Enter" || e.key===" "){ e.preventDefault(); openPlaceSheet(lm); } });
      markerEls[lm.id] = el;
      return el;
    }
    function buildMarkers(){
      if(markersBuilt) return;
      markersBuilt = true;
      if(mapOK && navMap) return; // 真实地图：地标模型/高亮/标注/点击都走地图图层
      LM.forEach(lm=>{
        const el = createMarkerEl(lm);
        el.style.left = (lm.x/10) + "%";
        el.style.top = (lm.y/7.4) + "%";
        $("#mapFallback").appendChild(el);
        if(done.has(lm.id)) el.classList.add("done");
      });
    }

    /* ---------- 地标突出方式（无光圈、无贴图） ----------
       本轮全量推广：10 个地标全部用 Three.js 精细模型（经 @dvt3d/maplibre-three-plugin
       的 MapScene 接入，与底图共用深度缓冲，版本组合见页首脚本注释），逐个按
       最出名形象与公开照片核对朝向；fill-extrusion 分部件模型（LM_PARTS）退居
       兜底：单个真模型构建失败只回退该地标，整层不健康时看门狗全量切换。
       保险丝：看门狗（scheduleLmWatchdog）自检插件模型层，不健康时自动切上
       extrusion 兜底；名字标注与点击热区独立于模型图层，
       名字层缺失时还有 HTML Marker 兜底——任何情况下 10 个模型 + 10 个名字都必须在。
       立面带窗格纹理 + 发光窗、有一层大门/入口、有屋顶结构，材质与夜里灯光
       和周围深色普通楼块拉开差距，一眼可辨。每个模型占地多边形内的底图建筑
       先被剔除（按多边形判定，不用半径），模型独占地面、一个模型一个点击热区。
       坐标全部来自 OpenStreetMap（Nominatim / Overpass，与底图同一套 WGS84 数据）：
       IFS 112.9730974,28.1956763 · 橘子洲问天台 112.9547925,28.171082
       黄兴像（司门口） 112.9708879,28.1947447 · 杜甫江阁 112.9630605,28.1884645
       天心阁 112.9758666,28.1871623 · 爱晚亭 112.9321703,28.1840081
       湖南博物院 112.9883389,28.2153910 · 开福寺 112.9726072,28.2278732
       梅溪湖大剧院 112.9024548,28.19967 · 世界之窗 113.0494073,28.2402199 */
    function offsetLngLat(lng, lat, dxM, dyM){
      const dLat = dyM / 111320;
      const dLng = dxM / (111320 * Math.cos(lat * Math.PI / 180));
      return [lng + dLng, lat + dLat];
    }
    function rectPoly(lng, lat, wM, dM, rotDeg, dxM, dyM){
      const c = offsetLngLat(lng, lat, dxM || 0, dyM || 0);
      const rot = (rotDeg || 0) * Math.PI / 180, co = Math.cos(rot), si = Math.sin(rot);
      const hw = wM / 2, hd = dM / 2;
      const corners = [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([x,y]) =>
        offsetLngLat(c[0], c[1], x * co - y * si, x * si + y * co));
      corners.push(corners[0]);
      return corners;
    }
    // 整体放大：除 IFS 外其余 9 个地标等比放大到约 2.0–2.2 倍（含高度；
    // 黄兴像地处司门口密集街区，取 1.8 倍避免压到相邻主干道）。
    // 系数在各处一致生效：真模型挂载时套一层等比缩放组（见 addLandmark3DLayer）、
    // 占地剔除范围（LM_FOOT 按系数扩围，见 clearFootprints）、点击热区高度
    // （LM_HIT_H 按系数，见 landmarkAtPoint）、fill-extrusion 兜底部件
    // （lmFallbackData 按系数缩放偏移/尺寸/高度）、地面光池半径（lmGlowPool）。
    // IFS 保持 1 倍原尺寸。
    const LM_SCALE = { ifs: 1, juzizhou: 2.15, buxingjie: 1.8, dufu: 2.1, tianxin: 2.05,
      yuelu: 2.05, bowuyuan: 2.1, kaifu: 2.05, meixi: 2.1, shijie: 2.1 };
    LM.forEach(l => { if(LM_SCALE[l.id] == null) LM_SCALE[l.id] = 2.1; });
    function lmScale(id){ return LM_SCALE[id] || 1; }
    // 模型占地（米，东西 × 南北，居中于地标坐标）：占地内的底图建筑会被剔除
    const LM_FOOT = {
      ifs:{ w:178, d:118 }, juzizhou:{ w:104, d:78 }, buxingjie:{ w:38, d:50 },
      dufu:{ w:40, d:50 }, tianxin:{ w:74, d:32 }, yuelu:{ w:64, d:52 },
      bowuyuan:{ w:120, d:66 }, kaifu:{ w:58, d:46 }, meixi:{ w:90, d:58 }, shijie:{ w:88, d:44 }
    };
    // 点击兜底判定用的模型屏幕高度（px，倾斜俯视下塔身在基座上方的投影范围）
    const LM_HIT_H = { ifs:330, juzizhou:45, buxingjie:58, dufu:88, tianxin:82, yuelu:48, bowuyuan:74, kaifu:64, meixi:84, shijie:118 };

    function lmPointsData(){
      return { type:"FeatureCollection",
        features: LM.map(lm => ({ type:"Feature",
          geometry:{ type:"Point", coordinates:[lm.lng, lm.lat] },
          properties:{ id: lm.id, name: lm.name, done: done.has(lm.id) } })) };
    }
    function updateLmSource(){
      if(mapOK && navMap && navMap.getSource("lm-points")){
        try{ navMap.getSource("lm-points").setData(lmPointsData()); }catch(e){}
      }
      // HTML 标注兜底启用时，同步已完成状态的颜色
      try{
        Object.keys(htmlLabelObjs).forEach(id => {
          htmlLabelObjs[id].el.classList.toggle("done", done.has(id));
        });
      }catch(e){}
    }
    /* ---------- 名字标注 / 点击热区：与 Three 模型图层完全解耦 ----------
       三者共用同一份 lm-points 数据（同一锚点坐标），但各自独立构建、独立 try：
       热区挂了不影响名字，模型图层挂了不影响这两者。名字层若最终仍建不起来，
       看门狗会启用 HTML Marker 标注（纯 DOM）保证 10 个名字必显示。 */
    function ensureLmSource(){
      if(navMap && !navMap.getSource("lm-points")){
        navMap.addSource("lm-points", { type:"geojson", data: lmPointsData() });
      }
    }
    function buildHitLayer(){
      if(!navMap) return;
      try{
        ensureLmSource();
        if(navMap.getLayer("lm-hit")) return;
        navMap.addLayer({ id:"lm-hit", type:"circle", source:"lm-points",
          paint:{ "circle-radius":["interpolate",["linear"],["zoom"],11,36,14,54,17,70],
            "circle-color":"#ffffff", "circle-opacity":0 } });
      }catch(e){}
    }
    function buildLabelLayer(){
      if(!navMap) return;
      try{
        ensureLmSource();
        if(navMap.getLayer("lm-labels")) return;
        const layers = (navMap.getStyle() && navMap.getStyle().layers) || [];
        const fontLayer = layers.find(l => l.type === "symbol" && l.layout && l.layout["text-font"]);
        const labelFont = fontLayer ? fontLayer.layout["text-font"] : ["Noto Sans Bold"];
        navMap.addLayer({ id:"lm-labels", type:"symbol", source:"lm-points",
          layout:{ "text-field":["get","name"], "text-font": labelFont, "text-size":13.5,
            "text-anchor":"top", "text-offset":[0, 1.5], "text-allow-overlap": true, "text-ignore-placement": true },
          paint:{ "text-color":"#ffffff", "text-halo-color":"rgba(5,10,24,.88)", "text-halo-width":1.8 } });
      }catch(e){}
    }
    function buildLandmarkLayers(){
      buildHitLayer();
      buildLabelLayer();
    }
    // 名字标注的最后兜底：HTML Marker（纯 DOM 元素，只依赖 MapLibre 本身）
    const htmlLabelObjs = {};
    let htmlLabelsOn = false;
    function buildHtmlLabels(){
      if(htmlLabelsOn || !navMap || !window.maplibregl) return;
      htmlLabelsOn = true;
      LM.forEach(lm => {
        try{
          const el = document.createElement("div");
          el.className = "lm-maplabel" + (done.has(lm.id) ? " done" : "");
          el.textContent = lm.name;
          el.setAttribute("role", "button");
          el.setAttribute("aria-label", lm.name);
          el.addEventListener("click", ev => { ev.stopPropagation(); openPlaceSheet(lm); });
          const mk = new maplibregl.Marker({ element: el, anchor: "top", offset: [0, 16] })
            .setLngLat([lm.lng, lm.lat]).addTo(navMap);
          htmlLabelObjs[lm.id] = { el: el, mk: mk };
        }catch(e){}
      });
    }

    /* ---------- 占地剔除：按占地多边形（不用半径）移除模型下方的底图建筑 ----------
       判定：建筑质心落入占地多边形、或任一轮廓顶点落入、或占地角点落入建筑轮廓，
       任一成立即剔除。结果累积保存（剔除后原件不再渲染，不能靠重复查询维持）。 */
    const clearState = { ids: new Set(), sig: "" };
    function featureCentroid(f){
      try{
        const g = f.geometry; if(!g) return null;
        const ring = g.type === "Polygon" ? g.coordinates[0]
          : g.type === "MultiPolygon" ? g.coordinates[0][0] : null;
        if(!ring || !ring.length) return null;
        let x = 0, y = 0;
        ring.forEach(p => { x += p[0]; y += p[1]; });
        return [x / ring.length, y / ring.length];
      }catch(e){ return null; }
    }
    function pointInPoly(pt, ring){
      let inside = false;
      for(let i = 0, j = ring.length - 1; i < ring.length; j = i++){
        const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
        if(((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) inside = !inside;
      }
      return inside;
    }
    function featureRings(f){
      const g = f.geometry; if(!g) return [];
      if(g.type === "Polygon") return g.coordinates;
      if(g.type === "MultiPolygon"){ const out = []; g.coordinates.forEach(p => p.forEach(r => out.push(r))); return out; }
      return [];
    }
    function buildingHitsFootprint(f, poly){
      const rings = featureRings(f);
      if(!rings.length) return false;
      const c = featureCentroid(f);
      if(c && pointInPoly(c, poly)) return true;
      for(const ring of rings) for(const v of ring){ if(pointInPoly(v, poly)) return true; }
      for(const v of poly) for(const ring of rings){ if(pointInPoly(v, ring)) return true; }
      return false;
    }
    function clearFootprints(){
      if(!mapOK || !navMap || !navMap.getLayer("buildings-3d")) return;
      LM.forEach(lm => {
        const fp = LM_FOOT[lm.id]; if(!fp) return;
        const fs = lmScale(lm.id);
        const poly = rectPoly(lm.lng, lm.lat, fp.w * fs, fp.d * fs, 0, 0, 0);
        const pt = navMap.project([lm.lng, lm.lat]);
        const box = [[pt.x - 320, pt.y - 320], [pt.x + 320, pt.y + 320]];
        let found = [];
        try{ found = navMap.queryRenderedFeatures(box, { layers: ["buildings-3d"] }); }catch(e){}
        found.forEach(f => {
          if(f.id === undefined || f.id === null || clearState.ids.has(f.id)) return;
          if(buildingHitsFootprint(f, poly)) clearState.ids.add(f.id);
        });
      });
      // 通关彩蛋建筑的占地同样剔除（仅通关后——通关前原建筑保持原样，
      // 彩蛋模型与气泡都不存在，地图上看不出任何痕迹）
      if(finaleDone){
        EGG_DEFS.forEach(egg => {
          const pos = egg3d.pos[egg.id] || egg.anchor;
          const es = eggScale(egg.id); // 占地剔除范围随放大后的新尺寸同步扩围
          const poly = rectPoly(pos[0], pos[1], egg.foot.w * es, egg.foot.d * es, 0, 0, 0);
          const pt = navMap.project(pos);
          const box = [[pt.x - 320, pt.y - 320], [pt.x + 320, pt.y + 320]];
          let found = [];
          try{ found = navMap.queryRenderedFeatures(box, { layers: ["buildings-3d"] }); }catch(e){}
          found.forEach(f => {
            if(f.id === undefined || f.id === null || clearState.ids.has(f.id)) return;
            if(buildingHitsFootprint(f, poly)) clearState.ids.add(f.id);
          });
        });
        // 通关圣诞氛围模型（十棵树/巨树/道具）的占地同样剔除，防底图
        // 楼块穿过树冠/树干（仅通关后，通关前原建筑保持原样）
        try{
          xmasClearSpots().forEach(sp => {
            const poly2 = rectPoly(sp.pos[0], sp.pos[1], sp.w, sp.d, 0, 0, 0);
            const pt2 = navMap.project(sp.pos);
            const box2 = [[pt2.x - 320, pt2.y - 320], [pt2.x + 320, pt2.y + 320]];
            let found2 = [];
            try{ found2 = navMap.queryRenderedFeatures(box2, { layers: ["buildings-3d"] }); }catch(e){}
            found2.forEach(f => {
              if(f.id === undefined || f.id === null || clearState.ids.has(f.id)) return;
              if(buildingHitsFootprint(f, poly2)) clearState.ids.add(f.id);
            });
          });
        }catch(e){}
      }
      // 过滤合成：地标/彩蛋/通关氛围的占地剔除（clearState.ids）与
      // 核心区自建建筑的替换隐藏（buildings.js 维护的 __coreHiddenIds）
      // 取并集——两套机制共用同一个 buildings-3d 过滤，互不覆盖。
      const coreIds = (typeof window !== "undefined" && window.__coreHiddenIds)
        ? Array.from(window.__coreHiddenIds) : [];
      const allIds = coreIds.length
        ? Array.from(new Set([...clearState.ids, ...coreIds])) : Array.from(clearState.ids);
      const sig = allIds.length + "/" + allIds.reduce((s, v) => s + (Number(v) || 0), 0);
      if(sig === clearState.sig) return;
      clearState.sig = sig;
      try{
        navMap.setFilter("buildings-3d",
          allIds.length ? ["!", ["in", ["id"], ["literal", allIds]]] : null);
      }catch(e){}
    }
    let clearTimer = null;
    function scheduleClear(){
      clearTimeout(clearTimer);
      clearTimer = setTimeout(clearFootprints, 450);
    }

    