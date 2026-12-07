"use strict";
/* ============================================================
       初始化
       ============================================================ */
    initNightMap();
    refreshProgress();
    // 雪与烟花都是集齐 10 棵树后的庆祝氛围：收集阶段地图保持纯净夜景，
    // 开局不下雪；若会话状态已是集齐，进图直接恢复庆典氛围（雪 + 烟花
    // 续排在 lifeStart 里按 finaleDone 处理）
    if(done.size === 10){ finaleDone = true; setSnowLevel(150, .95); try{ activateEggs(); }catch(e){} try{ activateXmas(); }catch(e){} }
