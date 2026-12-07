"use strict";
/* ============================================================
       背景音乐（本轮新增）：WebAudio 程序化合成，不引任何外部音频
       文件，两首均为公有领域圣诞旋律——
       · 通关前：《平安夜》慢速钢琴版（正弦 + 泛音列模拟钢琴音色、
         左手分解和弦、低音量），氛围平缓安静；
       · 通关后：《铃儿响叮当》明快版（节奏加密、音色更亮、铃铛
         音色在弱拍点缀）。
       两曲各自无缝循环；通关瞬间（grandFinale）交叉淡入淡出切换。
       播放通道（修复「进页面没听到音乐」）：主通道是 <audio> 媒体
       元素播 assets/bgm-calm.mp3 / bgm-lively.mp3（同一套旋律与
       合成参数离线渲染，音符尾音绕回循环开头、无缝衔接）。原因有
       三：① iOS 的静音键会把 WebAudio（ambient 会话）整个静音，
       媒体元素走媒体通道不受影响；② 纯 WebAudio 版主总线 .3 ×
       旋律 .30，峰值只有满幅约 9%，手机外放几乎听不见，音频文件
       已按峰值 .69/.84 渲染；③ 旧版解锁只有首次点按一次机会，
       resume 没成功就永久静音，现在每次点按都会检查并恢复播放。
       媒体文件加载失败时自动回退到下面的 WebAudio 合成引擎
       （总线音量已提到 .5）。合成引擎与开福寺钟声共用同一个
       AudioContext（getSharedAudioCtx），钟声直达出口、峰值更高。
       开关状态存 localStorage（csxmas-bgm-on），默认开；受浏览器
       自动播放限制，首次点按页面后才真正出声，两个音频元素都在
       首次点按里一并解锁，通关切换时才能直接出声。切后台暂停、
       回前台恢复。
       ============================================================ */
    function getSharedAudioCtx(){
      if(getSharedAudioCtx._ctx) return getSharedAudioCtx._ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      try{ getSharedAudioCtx._ctx = new AC(); }catch(e){ return null; }
      return getSharedAudioCtx._ctx;
    }
    const BGM_KEY = "csxmas-bgm-on";
    let bgmOn = true;
    try{ bgmOn = localStorage.getItem(BGM_KEY) !== "0"; }catch(e){}
    const bgm = { started:false, bus:null, decks:{}, timer:null, wasHidden:false };

    /* 钢琴音色：基频 + 3 个泛音的正弦叠加，快速起音、指数衰减 */
    function bgmPiano(dest, t, midi, dur, vol){
      const ac = getSharedAudioCtx(); if(!ac) return;
      const f = 440 * Math.pow(2, (midi - 69) / 12);
      const g = ac.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + .012);
      g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(.45, dur));
      g.connect(dest);
      [[1, 1], [2, .32], [3, .12], [4, .05]].forEach(h => {
        const o = ac.createOscillator();
        o.type = "sine"; o.frequency.value = f * h[0];
        const og = ac.createGain(); og.gain.value = h[1];
        o.connect(og); og.connect(g);
        o.start(t); o.stop(t + Math.max(.5, dur) + .05);
      });
    }
    /* 铃铛音色：基频 + 非谐泛音（2.76 / 5.4 倍），衰减更快、更脆 */
    function bgmBellTone(dest, t, midi, vol){
      const ac = getSharedAudioCtx(); if(!ac) return;
      const f = 440 * Math.pow(2, (midi - 69) / 12);
      [[1, 1, 1.15], [2.76, .5, .55], [5.4, .22, .28]].forEach(p => {
        const o = ac.createOscillator();
        o.type = "sine"; o.frequency.value = f * p[0];
        const g = ac.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol * p[1], t + .006);
        g.gain.exponentialRampToValueAtTime(.0001, t + p[2]);
        o.connect(g); g.connect(dest);
        o.start(t); o.stop(t + p[2] + .05);
      });
    }
    /* 曲目展开为步进事件列：每步 { dt:距上一步秒数, ev:[[midi,时长,音量,音色], ...] }，
       音色 "p" = 钢琴、"b" = 铃铛；调度器按步推进，步列走完即回到开头，无缝循环 */
    function bgmBuildCalm(){
      // 《平安夜》C 调 6/8：单位 = 十六分音符 .32s，一小节 12 单位，共 8 小节
      const U = .32;
      const mel = [ // [midi, 单位数]，midi 0 = 休止
        [67,3],[64,1],[67,6],[0,2],
        [72,6],[72,3],[69,3],
        [69,3],[72,1],[69,3],[67,1],[64,4],
        [69,3],[69,1],[72,3],[69,1],[67,1],[64,3],
        [69,3],[69,1],[65,3],[62,1],[65,4],
        [72,6],[67,3],[64,3],
        [67,3],[64,1],[67,6],[0,2],
        [60,12]
      ];
      const chords = [[48,52,55],[48,52,55],[53,57,60],[48,52,55],[53,57,60],[48,52,55],[48,52,55],[48,52,55]]; // C C F C F C C C
      const melEv = {}; let u = 0;
      mel.forEach(n => { if(n[0]) melEv[u] = n; u += n[1]; });
      const steps = [];
      for(let i = 0; i < u; i++){
        const ev = [];
        if(melEv[i]) ev.push([melEv[i][0], melEv[i][1] * U * .96, .30, "p"]);
        const iu = i % 12;
        if(iu % 2 === 0){ // 左手分解和弦：每八分音符一个音，根-五-三-五-根-三
          const ch = chords[Math.floor(i / 12) % chords.length];
          const seq = [ch[0], ch[2], ch[1], ch[2], ch[0], ch[1]];
          ev.push([seq[iu / 2], U * 2.4, .115, "p"]);
        }
        steps.push({ dt: U, ev });
      }
      return steps;
    }
    function bgmBuildLively(){
      // 《铃儿响叮当》副歌 C 调 4/4：单位 = 八分音符 .215s，一小节 8 单位，共 16 小节
      const U = .215;
      const mel = [
        [64,2],[64,2],[64,4], [64,2],[64,2],[64,4],
        [64,2],[67,2],[60,3],[62,1], [64,8],
        [65,2],[65,2],[65,3],[65,1], [65,2],[64,2],[64,2],[64,1],[64,1],
        [64,2],[62,2],[62,2],[64,2], [62,4],[67,4],
        [64,2],[64,2],[64,4], [64,2],[64,2],[64,4],
        [64,2],[67,2],[60,3],[62,1], [64,8],
        [65,2],[65,2],[65,3],[65,1], [65,2],[64,2],[64,2],[64,2],
        [67,2],[67,2],[65,2],[62,2], [60,8]
      ];
      const chords = [ // C C F C / F C G G / C C F C / F C G C（每小节 [根,三,五]）
        [48,52,55],[48,52,55],[53,57,60],[48,52,55],
        [53,57,60],[48,52,55],[43,47,50],[43,47,50],
        [48,52,55],[48,52,55],[53,57,60],[48,52,55],
        [53,57,60],[48,52,55],[43,47,50],[48,52,55]
      ];
      const melEv = {}; let u = 0;
      mel.forEach(n => { if(n[0]) melEv[u] = n; u += n[1]; });
      const steps = [];
      for(let i = 0; i < u; i++){
        const ev = [];
        const bar = Math.floor(i / 8), iu = i % 8, ch = chords[bar % chords.length];
        if(melEv[i]){
          ev.push([melEv[i][0], melEv[i][1] * U * .92, .27, "p"]);
          if(melEv[i][1] >= 2) ev.push([melEv[i][0] + 12, 0, .038, "b"]); // 长音上叠一层八度铃铛微光
        }
        if(iu === 0) ev.push([ch[0], U * 1.8, .20, "p"]);       // 低音：小节头与中点各一下
        if(iu === 4) ev.push([ch[0], U * 1.8, .17, "p"]);
        if(iu === 2 || iu === 6){ ev.push([ch[1], U * 1.2, .085, "p"]); ev.push([ch[2], U * 1.2, .085, "p"]); } // 和弦顿音
        if(bar % 2 === 0 && iu === 3) ev.push([ch[2] + 24, 0, .045, "b"]); // 铃铛弱拍点缀
        if(bar % 2 === 0 && iu === 7) ev.push([ch[0] + 24, 0, .045, "b"]);
        if(bar % 2 === 1 && iu === 5) ev.push([ch[1] + 24, 0, .04, "b"]);
        steps.push({ dt: U, ev });
      }
      return steps;
    }
    function bgmDeckStart(deck, fadeSec){
      const ac = getSharedAudioCtx(); if(!ac || !bgm.bus || !deck) return;
      if(!deck.gain){ deck.gain = ac.createGain(); deck.gain.gain.value = 0; deck.gain.connect(bgm.bus); }
      const t = ac.currentTime;
      deck.gain.gain.cancelScheduledValues(t);
      deck.gain.gain.setValueAtTime(deck.gain.gain.value, t);
      deck.gain.gain.linearRampToValueAtTime(1, t + (fadeSec || 1.2));
      deck.playing = true;
      deck.idx = 0;
      deck.nextT = t + .08;
    }
    function bgmDeckStop(deck, fadeSec){
      if(!deck) return;
      deck.playing = false; // 调度器停推进；已排程的尾音在淡出增益下自然收尾
      if(!deck.gain) return;
      const ac = getSharedAudioCtx(); if(!ac) return;
      const t = ac.currentTime;
      deck.gain.gain.cancelScheduledValues(t);
      deck.gain.gain.setValueAtTime(deck.gain.gain.value, t);
      deck.gain.gain.linearRampToValueAtTime(0, t + (fadeSec || 1.2));
    }
    function bgmTick(){
      const ac = getSharedAudioCtx(); if(!ac) return;
      Object.keys(bgm.decks).forEach(k => {
        const deck = bgm.decks[k];
        if(!deck.playing) return;
        while(deck.nextT < ac.currentTime + 1.1){
          const step = deck.steps[deck.idx], t = deck.nextT;
          step.ev.forEach(e => {
            if(e[3] === "b") bgmBellTone(deck.gain, t, e[0], e[2]);
            else bgmPiano(deck.gain, t, e[0], e[1], e[2]);
          });
          deck.nextT += step.dt;
          deck.idx = (deck.idx + 1) % deck.steps.length;
        }
      });
    }
    function bgmPhase(){ return finaleDone ? "lively" : "calm"; }
    /* ---------- 播放驱动：<audio> 媒体元素为主通道 ---------- */
    const bgmCalmEl = $("#bgmCalmEl"), bgmLivelyEl = $("#bgmLivelyEl");
    let bgmMediaOK = !!(bgmCalmEl && bgmLivelyEl);
    const bgmFadeTimers = {};
    function bgmEl(name){ return name === "lively" ? bgmLivelyEl : bgmCalmEl; }
    function bgmFade(el, to, sec, thenPause){
      if(!el) return;
      const key = el.id;
      if(bgmFadeTimers[key]) clearInterval(bgmFadeTimers[key]);
      const from = el.volume, steps = Math.max(1, Math.round(sec / .05)), dv = (to - from) / steps;
      let n = 0;
      bgmFadeTimers[key] = setInterval(() => {
        n++;
        el.volume = Math.min(1, Math.max(0, from + dv * n));
        if(n >= steps){
          clearInterval(bgmFadeTimers[key]); delete bgmFadeTimers[key];
          el.volume = to;
          if(thenPause){ try{ el.pause(); }catch(e){} }
        }
      }, 50);
    }
    function bgmMediaPlay(name, fadeSec){
      const el = bgmEl(name); if(!el) return;
      el.volume = 0;
      const p = el.play();
      if(p && p.catch) p.catch(() => bgmMediaFail());
      bgmFade(el, 1, fadeSec || 1.2, false);
    }
    function bgmMediaStop(name, fadeSec){
      const el = bgmEl(name); if(!el || el.paused) return;
      bgmFade(el, 0, fadeSec || .8, true);
    }
    function bgmMediaFail(){
      if(!bgmMediaOK) return;
      bgmMediaOK = false; // 媒体文件不可用：切回 WebAudio 合成引擎继续播
      try{ bgmCalmEl.pause(); bgmLivelyEl.pause(); }catch(e){}
      if(bgmOn && bgm.started) bgmSynthStartPhase(1.0);
    }
    if(bgmMediaOK) [bgmCalmEl, bgmLivelyEl].forEach(el => el.addEventListener("error", bgmMediaFail));
    /* ---------- WebAudio 合成引擎（兜底通道） ---------- */
    function bgmSynthStartPhase(fadeSec){
      const ac = getSharedAudioCtx(); if(!ac) return;
      if(ac.state === "suspended") ac.resume();
      if(!bgm.bus){ bgm.bus = ac.createGain(); bgm.bus.gain.value = .5; bgm.bus.connect(ac.destination); }
      if(!bgm.decks.calm){
        bgm.decks.calm = { steps: bgmBuildCalm(), idx: 0, nextT: 0, playing: false, gain: null };
        bgm.decks.lively = { steps: bgmBuildLively(), idx: 0, nextT: 0, playing: false, gain: null };
      }
      const deck = bgm.decks[bgmPhase()];
      if(deck && !deck.playing) bgmDeckStart(deck, fadeSec || 1.2);
      if(!bgm.timer) bgm.timer = setInterval(bgmTick, 280);
    }
    function bgmEnsureStarted(){
      if(bgm.started || !bgmOn) return;
      bgm.started = true;
      if(bgmMediaOK){
        // 两个元素都在这次手势里解锁：当前阶段的淡入播放；另一个先
        // 静音播一下再暂停，通关切换时（非手势时刻）才能直接出声
        const other = bgmEl(bgmPhase() === "calm" ? "lively" : "calm");
        if(other){
          other.volume = 0;
          const op = other.play(); if(op && op.catch) op.catch(() => {});
          setTimeout(() => { try{ other.pause(); other.currentTime = 0; }catch(e){} }, 150);
        }
        bgmMediaPlay(bgmPhase(), 1.6); // 已通关状态进入则直接是欢快版
      } else {
        bgmSynthStartPhase(1.6);
      }
    }
    function bgmOnFinale(){
      if(!bgm.started || !bgmOn) return; // 没在播时不强行出声；之后开启/点按会按当前阶段选曲
      if(bgmMediaOK){
        if(bgmLivelyEl && !bgmLivelyEl.paused) return;
        bgmMediaStop("calm", 2.5);
        bgmMediaPlay("lively", 2.5);
      } else {
        if(bgm.decks.lively && bgm.decks.lively.playing) return;
        bgmDeckStop(bgm.decks.calm, 2.5);
        bgmDeckStart(bgm.decks.lively, 2.5);
      }
    }
    const BGM_ICON_ON = `<svg viewBox="0 0 24 24" width="21" height="21" fill="rgba(255,217,122,.14)" stroke="#ffd97a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
    const BGM_ICON_OFF = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#8fa3bd" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="2.5" y1="2.5" x2="21.5" y2="21.5" stroke="#e0685c"/></svg>`;
    const bgmBtn = $("#musicBtn");
    function bgmUpdateBtn(){
      if(!bgmBtn) return;
      bgmBtn.innerHTML = bgmOn ? BGM_ICON_ON : BGM_ICON_OFF;
      bgmBtn.classList.toggle("off", !bgmOn);
      bgmBtn.setAttribute("aria-label", bgmOn ? "关闭背景音乐" : "打开背景音乐");
    }
    function bgmSetOn(on){
      bgmOn = on;
      try{ localStorage.setItem(BGM_KEY, on ? "1" : "0"); }catch(e){}
      bgmUpdateBtn();
      if(on){
        if(!bgm.started){ bgmEnsureStarted(); return; }
        if(bgmMediaOK) bgmMediaPlay(bgmPhase(), 1.0); // 从当前阶段曲目淡入
        else bgmSynthStartPhase(1.0);
      } else if(bgm.started){
        if(bgmMediaOK){ bgmMediaStop("calm", .7); bgmMediaStop("lively", .7); } // 淡出停止
        else Object.keys(bgm.decks).forEach(k => bgmDeckStop(bgm.decks[k], .7));
      }
    }
    if(bgmBtn) bgmBtn.addEventListener("click", () => bgmSetOn(!bgmOn));
    bgmUpdateBtn();
    // 自动播放限制：默认开，但首次点按/按键后才真正启动出声；
    // 之后每次点按都顺带自检一次：该播的曲目停着就拉起来，
    // 解锁没成功也不会再像旧版那样永久静音
    ["pointerdown", "touchend", "click", "keydown"].forEach(ev =>
      document.addEventListener(ev, () => {
        if(!bgmOn) return;
        if(!bgm.started){ bgmEnsureStarted(); return; }
        if(bgmMediaOK){
          const el = bgmEl(bgmPhase());
          if(el && el.paused && !bgmFadeTimers[el.id]) bgmMediaPlay(bgmPhase(), .6);
        } else {
          const ac = getSharedAudioCtx();
          if(ac && ac.state === "suspended") ac.resume();
        }
      }, { passive: true }));
    // 切后台暂停、回前台恢复（仅当是本系统主动暂停时才恢复，不抢用户的关）
    document.addEventListener("visibilitychange", () => {
      if(document.hidden){
        if(bgm.started && bgmOn){
          bgm.wasHidden = true;
          Object.keys(bgmFadeTimers).forEach(k => { clearInterval(bgmFadeTimers[k]); delete bgmFadeTimers[k]; });
          if(bgmMediaOK) [bgmCalmEl, bgmLivelyEl].forEach(el => { if(el && !el.paused) el.pause(); });
          else { const ac = getSharedAudioCtx(); if(ac && ac.state === "running") ac.suspend(); }
        }
      } else if(bgm.wasHidden){
        bgm.wasHidden = false;
        if(bgmOn && bgm.started){
          if(bgmMediaOK) bgmMediaPlay(bgmPhase(), .8);
          else { const ac = getSharedAudioCtx(); if(ac) ac.resume(); }
        }
      }
    });

    