/**
 * 罐罐日記：建立「分享我家貓的評價」表單（只要跑一次）
 *
 * 用法：
 * 1. 打開 https://script.google.com → 新專案，把這整份貼上去
 * 2. 上方選 setupReviewForm → 按「執行」，第一次會要你授權（建立表單和試算表）
 * 3. 部署 → 新增部署作業 → 類型選「網頁應用程式」→ 執行身分「我」、存取權「所有人」→ 部署
 * 4. 看「執行記錄」：會印出表單網址、要貼進 App 的那幾行，和讀取網址要加的 key
 *
 * 會建立：
 * - 一份 Google 表單：不收 email、不用登入
 * - 一份回應試算表，最後多兩欄：
 *     「通過」：有寫心得或暱稱的評價，你打勾才公開（之後設了 Claude 金鑰就改成自動審）
 *     「隱藏」：勾了就下架，任何評價都適用
 * - 一個只有 GitHub Action 讀得到的網址（要帶 key）：吐出沒被隱藏的評價 CSV，
 *   之後由 Action 轉成 reviews.json。試算表本身不公開。
 * - 同一個網址也收 App 送來的「有幫助」（POST，不用 key），記在「讚」分頁
 *
 * 改了這份程式碼之後：部署 → 管理部署作業 → 編輯 → 版本選「新版本」→ 部署（網址不變）
 */
function setupReviewForm() {
  var form = FormApp.create('罐罐日記｜分享我家貓的評價');
  form.setDescription(
    '分享你家貓咪對這款罐頭的反應，會顯示在罐罐日記的「別人家的貓怎麼說」。\n' +
    '評價會公開，請不要填真實姓名、電話、email 或其他個人資料。廣告、不相關或不友善的留言會被下架。'
  );
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(true);
  form.setConfirmationMessage('謝謝分享！一小時內會出現在 App 裡。');

  var keepNote = '從 App 打開會自動填好，不用改';
  var brand = form.addTextItem().setTitle('品牌').setHelpText(keepNote).setRequired(true);
  var line = form.addTextItem().setTitle('系列').setHelpText(keepNote);
  var flavor = form.addTextItem().setTitle('口味').setHelpText(keepNote).setRequired(true);
  form.addMultipleChoiceItem().setTitle('你家貓咪的反應').setChoiceValues(['愛吃', '普通', '不吃']).setRequired(true);
  form.addParagraphTextItem().setTitle('一句話心得（選填）').setHelpText('例如：連湯都舔光、只吃肉不喝湯。最多 200 字')
    .setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(200).build());
  form.addTextItem().setTitle('暱稱（選填）').setHelpText('會顯示在評價旁邊，不填就顯示「匿名」。最多 20 字')
    .setValidation(FormApp.createTextValidation().requireTextLengthLessThanOrEqualTo(20).build());
  form.addCheckboxItem().setTitle('公開同意').setChoiceValues(['我同意這則評價公開顯示在罐罐日記裡']).setRequired(true);

  // 回應試算表（不公開，只有你看得到）
  var ss = SpreadsheetApp.create('罐罐日記｜評價回應');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();
  Utilities.sleep(3000);
  var responses = ss.getSheets().filter(function (s) { return s.getFormUrl(); })[0];
  if (!responses) throw new Error('找不到回應分頁，請再執行一次');

  // 回應欄位：A 時間戳記、B 品牌、C 系列、D 口味、E 反應、F 心得、G 暱稱、H 公開同意、I 通過、J 隱藏
  responses.getRange(1, APPROVE_COL, 1, 2).setValues([['通過', '隱藏']]).setFontWeight('bold');
  // 只設驗證、不寫入值：格子保持空白，表單新回應才不會被擠到後面
  responses.getRange(2, APPROVE_COL, 1999, 2)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  responses.setFrozenRows(1);
  ss.getSheets().filter(function (s) { return !s.getFormUrl(); }).forEach(function (s) { ss.deleteSheet(s); });

  // 讀取用的 key：只放在 GitHub 的 Secret 裡
  var key = Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperties({ SHEET_ID: ss.getId(), SHEET_NAME: responses.getName(), KEY: key });

  // 預先填入用的欄位代碼
  var prefill = form.createResponse()
    .withItemResponse(brand.createResponse('__BRAND__'))
    .withItemResponse(line.createResponse('__LINE__'))
    .withItemResponse(flavor.createResponse('__FLAVOR__'))
    .toPrefilledUrl();
  function entryFor(marker) {
    var m = prefill.match(new RegExp('(entry\\.\\d+)=' + marker));
    return m ? m[1] : '（找不到）';
  }

  Logger.log('表單（給人填）：' + form.getPublishedUrl());
  Logger.log('回應試算表（只有你看得到）：' + ss.getUrl());
  Logger.log(
    '\n貼進 CatFoodDiary/Features/Cats/SettingsView.swift 的 AppLinks：\n' +
    '    static let shareFormURLString = "' + form.getPublishedUrl() + '"\n' +
    '    private enum ShareField {\n' +
    '        static let brand = "' + entryFor('__BRAND__') + '"\n' +
    '        static let line = "' + entryFor('__LINE__') + '"\n' +
    '        static let flavor = "' + entryFor('__FLAVOR__') + '"\n' +
    '    }'
  );
  Logger.log(
    '\n部署成網頁應用程式後，把「網頁應用程式網址」加上 ?key=' + key + '\n' +
    '整串設成 canned-diary-site repo 的 Secret：REVIEWS_SOURCE_URL（不要貼在公開的地方）'
  );
}

var APPROVE_COL = 9;
var HIDE_COL = 10;

var LIKE_SHEET = '讚';
var LIKE_LIMIT = 50000;

/**
 * App 按「有幫助」送來的讚：只收評價代號（reviews.json 的 id）和一組隨機的手機代號，
 * 記在同一份試算表的「讚」分頁。同一支手機對同一則重複按，統計時只算一次。
 */
function doPost(e) {
  var p = (e && e.parameter) || {};
  var review = String(p.like || '');
  var device = String(p.device || '');
  if (!/^[0-9a-f]{16}$/.test(review) || !/^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i.test(device)) {
    return ContentService.createTextOutput('bad');
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return ContentService.createTextOutput('busy');
  try {
    var ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
    var sheet = ss.getSheetByName(LIKE_SHEET);
    if (!sheet) {
      sheet = ss.insertSheet(LIKE_SHEET);
      sheet.appendRow(['時間', '評價', '手機']);
      sheet.setFrozenRows(1);
    }
    if (sheet.getLastRow() > LIKE_LIMIT) return ContentService.createTextOutput('full');
    // 前面加 ' 讓試算表當成文字，全數字的代號才不會被轉成數字
    sheet.appendRow([new Date(), "'" + review, device.toUpperCase()]);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

/** 每則評價有幾支不同的手機按過讚 */
function likeCounts(ss) {
  var sheet = ss.getSheetByName(LIKE_SHEET);
  var out = [['review', 'likes']];
  if (!sheet) return out;
  var seen = {}, counts = {};
  sheet.getDataRange().getValues().slice(1).forEach(function (r) {
    var review = String(r[1]);
    var pair = review + '|' + r[2];
    if (!/^[0-9a-f]{16}$/.test(review) || seen[pair]) return;
    seen[pair] = true;
    counts[review] = (counts[review] || 0) + 1;
  });
  Object.keys(counts).forEach(function (k) { out.push([k, counts[k]]); });
  return out;
}

/** GitHub Action 讀取用：帶對 key 才吐出沒被勾「隱藏」的評價 CSV；加 &likes=1 改吐讚數 */
function doGet(e) {
  var props = PropertiesService.getScriptProperties();
  if (!e || !e.parameter || e.parameter.key !== props.getProperty('KEY')) {
    return ContentService.createTextOutput('forbidden');
  }
  if (e.parameter.likes === '1') {
    return ContentService.createTextOutput(toCsv(likeCounts(SpreadsheetApp.openById(props.getProperty('SHEET_ID')))))
      .setMimeType(ContentService.MimeType.CSV);
  }
  var sheet = SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getSheetByName(props.getProperty('SHEET_NAME'));
  var rows = sheet.getDataRange().getValues().slice(1);
  var out = [['brand', 'line', 'flavor', 'rating', 'comment', 'nickname', 'date', 'approved']];
  rows.forEach(function (r) {
    if (!r[1] || r[HIDE_COL - 1] === true) return;
    var day = r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Taipei', 'yyyy-MM-dd') : '';
    out.push([r[1], r[2], r[3], r[4], r[5], r[6], day, r[APPROVE_COL - 1] === true ? 'TRUE' : '']);
  });
  return ContentService.createTextOutput(toCsv(out)).setMimeType(ContentService.MimeType.CSV);
}

function toCsv(rows) {
  return rows.map(function (row) {
    return row.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\n');
}
