/* ============================================================
   剧集数据共享层
   优先走 Python 后端接口（/api/series），后端不在时退回浏览器本地存储，
   这样同一套前台页面既能连远程后端，也能直接双击打开预览。
   如需连接异地后端：在页面里先设置 window.SERIES_API_BASE = 'https://你的穿透地址'
   ============================================================ */
(function (global) {
  var KEY = 'sph_series_v3';
  var API_BASE = (global.SERIES_API_BASE || '').replace(/\/+$/, '');

  /* 内置剧集：与「数据概览」原列表一致，仅在后端不可用时使用 */
  var SEED = [
    { id: 'seed-1',  name: '每天都有进账第2季',     cover: '素材2/e9281c3da356fe9d6d9361bf9945ead5.jpg', videos: 654, playsWan: 257.4, ownPlaysWan: 0, totalIncome: 4870.29,  adIncome: 3604.01,  incentiveIncome: 1266.28, deductIncome: 0, publishDate: '2026-11-20', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-2',  name: '每天都有进账',          cover: '素材2/2ae01b7f0d5d9ba7c6062954a7adca1d.jpg', videos: 982, playsWan: 664.3, ownPlaysWan: 0, totalIncome: 45927.63, adIncome: 36099.12, incentiveIncome: 9828.51,  deductIncome: 0, publishDate: '2026-11-17', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-3',  name: '每天进账一亿',          cover: '素材2/c120c44b5d54c45b0b0724c0916ab14f.jpg', videos: 129, playsWan: 36.8,  ownPlaysWan: 0, totalIncome: 386.04,   adIncome: 298.02,   incentiveIncome: 88.02,    deductIncome: 0, publishDate: '2026-11-14', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-4',  name: '穿书后我疯狂洗白第4季', cover: '素材2/e006f79e93d4b75d5b4b6083b104f56e.jpg', videos: 749, playsWan: 493.6, ownPlaysWan: 0, totalIncome: 10936.27, adIncome: 8289.69,  incentiveIncome: 2646.58,  deductIncome: 0, publishDate: '2026-11-10', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-5',  name: '穿书后我疯狂洗白第2季', cover: '素材2/22e8ee24b6716e7af55c7232f0bbb8ee.jpg', videos: 196, playsWan: 326.2, ownPlaysWan: 0, totalIncome: 7206.38,  adIncome: 5159.77,  incentiveIncome: 2046.61,  deductIncome: 0, publishDate: '2026-11-11', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-6',  name: '穿书后我疯狂洗白3',     cover: '素材2/861806dacec3aa51369dffad19c25118.jpg', videos: 867, playsWan: 573.5, ownPlaysWan: 0, totalIncome: 41384.20, adIncome: 29962.16, incentiveIncome: 11422.04, deductIncome: 0, publishDate: '2026-11-10', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-7',  name: '穿书后我疯狂洗白2',     cover: '素材2/e476800db2b49cb2837ac8e91dd61fb8.jpg', videos: 83,  playsWan: 27.4,  ownPlaysWan: 0, totalIncome: 213.78,   adIncome: 157.34,   incentiveIncome: 56.44,    deductIncome: 0, publishDate: '2026-11-07', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-8',  name: '穿书后我疯狂洗白',      cover: '素材2/e9281c3da356fe9d6d9361bf9945ead5.jpg', videos: 894, playsWan: 302.9, ownPlaysWan: 0, totalIncome: 6318.49,  adIncome: 5010.56,  incentiveIncome: 1307.93,  deductIncome: 0, publishDate: '2026-11-05', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-9',  name: '我带萌宝装穷认亲',      cover: '素材2/2ae01b7f0d5d9ba7c6062954a7adca1d.jpg', videos: 82,  playsWan: 13.7,  ownPlaysWan: 0, totalIncome: 47.63,    adIncome: 33.53,    incentiveIncome: 14.10,    deductIncome: 0, publishDate: '2026-11-03', type: 'IAA 广告变现', status: 'on', seed: true },
    { id: 'seed-10', name: '重生搞事业嫁良人',      cover: '素材2/c120c44b5d54c45b0b0724c0916ab14f.jpg', videos: 685, playsWan: 361.8, ownPlaysWan: 0, totalIncome: 8472.51,  adIncome: 6557.72,  incentiveIncome: 1914.79,  deductIncome: 0, publishDate: '2026-11-01', type: 'IAA 广告变现', status: 'on', seed: true }
  ];

  var memory = null;      /* 本地模式下的内存缓存 */
  var cache = [];         /* 当前剧集列表（后端或本地） */
  var mode = 'local';     /* 'api' = 已连接后端，'local' = 浏览器本地存储 */

  /* ==================== 本地存储兜底 ==================== */
  function readLocal() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (raw != null) return JSON.parse(raw);
      global.localStorage.setItem(KEY, JSON.stringify(SEED));
      return SEED.slice();
    } catch (e) {
      return null;
    }
  }

  function loadLocal() {
    var arr = readLocal();
    if (Object.prototype.toString.call(arr) !== '[object Array]') {
      arr = memory || SEED.slice();
    }
    memory = arr;
    return arr;
  }

  function saveLocal(list) {
    memory = list;
    try {
      global.localStorage.setItem(KEY, JSON.stringify(list));
    } catch (e) {}
  }

  /* ==================== 后端接口 ==================== */
  function request(method, path, body) {
    return new Promise(function (resolve, reject) {
      try {
        var opt = { method: method, headers: {} };
        if (body !== undefined) {
          opt.headers['Content-Type'] = 'application/json';
          opt.body = JSON.stringify(body);
        }
        global.fetch(API_BASE + path, opt).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        }).then(resolve).catch(reject);
      } catch (e) {
        reject(e);
      }
    });
  }

  /* 读取全部：优先后端，失败退回本地 */
  function fetchAll() {
    return request('GET', '/api/series').then(function (list) {
      if (Object.prototype.toString.call(list) !== '[object Array]') throw new Error('bad data');
      mode = 'api';
      cache = list;
      return { source: 'api', list: list };
    }).catch(function () {
      mode = 'local';
      cache = loadLocal();
      return { source: 'local', list: cache };
    });
  }

  /* 新增 */
  function create(item) {
    if (mode === 'api') {
      return request('POST', '/api/series', item).then(fetchAll);
    }
    var list = loadLocal();
    item.id = 's' + Date.now() + Math.floor(Math.random() * 1000);
    list.unshift(item);
    saveLocal(list);
    cache = list;
    return Promise.resolve({ source: 'local', list: list });
  }

  /* 修改 */
  function update(id, patch) {
    if (mode === 'api') {
      return request('PUT', '/api/series/' + id, patch).then(fetchAll);
    }
    var list = loadLocal();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        for (var k in patch) {
          if (Object.prototype.hasOwnProperty.call(patch, k)) list[i][k] = patch[k];
        }
        break;
      }
    }
    saveLocal(list);
    cache = list;
    return Promise.resolve({ source: 'local', list: list });
  }

  /* 删除 */
  function remove(id) {
    if (mode === 'api') {
      return request('DELETE', '/api/series/' + id).then(fetchAll);
    }
    var list = loadLocal().filter(function (x) { return x.id !== id; });
    saveLocal(list);
    cache = list;
    return Promise.resolve({ source: 'local', list: list });
  }

  /* 调整位置：-1 上移、+1 下移 */
  function move(id, delta) {
    var list = cache.slice();
    var i = -1;
    for (var k = 0; k < list.length; k++) {
      if (list[k].id === id) { i = k; break; }
    }
    var j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) {
      return Promise.resolve({ source: mode, list: cache });
    }
    var t = list[i];
    list[i] = list[j];
    list[j] = t;
    cache = list;
    if (mode === 'api') {
      return request('PUT', '/api/order', {
        ids: list.map(function (x) { return x.id; })
      }).then(fetchAll).catch(function () {
        return { source: 'api', list: cache };
      });
    }
    saveLocal(list);
    return Promise.resolve({ source: 'local', list: list });
  }

  /* 封面地址：后端上传的 /uploads/xx 需补上后端地址 */
  function resolveCover(c) {
    if (!c) return '';
    if (/^(data:|https?:)/i.test(c)) return c;
    if (c.charAt(0) === '/') return API_BASE + c;
    return c;
  }

  /* 2026-11-20 → 2026年11月20日 */
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(iso || '');
    return m ? (+m[1]) + '年' + (+m[2]) + '月' + (+m[3]) + '日' : (iso || '');
  }

  /* 播放量：0 显示 0，其余保留一位小数并加「万」 */
  function fmtWan(v) {
    v = Number(v) || 0;
    return v ? v.toFixed(1) + '万' : '0';
  }

  /* 金额：千分位 + 两位小数 */
  function fmtMoney(v) {
    v = Number(v) || 0;
    return '¥' + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  var STATUS = {
    on:   { cls: 'st ok',  text: '已上架',      bad: false },
    off:  { cls: 'st off', text: '已下架',      bad: false },
    fail: { cls: 'st bad', text: '版权审核失败', bad: true }
  };

  /* 上传图片 → 等比压缩成 dataURL（后端保存时会转成图片文件） */
  function readImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 300 / img.width);
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        cb(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () { cb(e.target.result); };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  global.SeriesStore = {
    KEY: KEY,
    API_BASE: API_BASE,
    SEED_COUNT: SEED.length,
    fetchAll: fetchAll,
    create: create,
    update: update,
    remove: remove,
    move: move,
    resolveCover: resolveCover,
    mode: function () { return mode; },
    fmtDate: fmtDate,
    fmtWan: fmtWan,
    fmtMoney: fmtMoney,
    status: function (k) { return STATUS[k] || STATUS.on; },
    readImage: readImage
  };
})(window);
