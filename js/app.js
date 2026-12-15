/* ============================================================
   保單計劃書生成器 — 應用邏輯
   ============================================================ */
(function () {
  "use strict";

  const state = {
    planId: "single",
    version: "full",
    pages: [],
    hlMode: null,
    clickColor: "edit",
    zoom: 1
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const esc = (s) =>
    String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  function plan() {
    return PLANS[state.planId] || SINGLE_PLAN;
  }

  function availablePages(planId) {
    return Object.keys(PAGES).filter((k) => {
      const p = PAGES[k];
      if (planId === "annual" && (k === "basicPlan" || k === "cashWithdraw")) return false;
      if (planId === "single" && k === "planSummary") return false;
      return true;
    });
  }

  function defaultPages(planId, version) {
    const avail = availablePages(planId);
    const set = version === "edited" ? PAGE_SETS.edited : PAGE_SETS.full;
    const picked = set.filter((k) => avail.includes(k));
    /* 保險套：確保至少有 2 頁 */
    if (picked.length < 2) {
      avail.slice(0, Math.min(3, avail.length)).forEach((k) => picked.push(k));
    }
    return picked;
  }

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* ---------------- 頁面元件 ---------------- */

  function pageShell(key, inner, opts) {
    opts = opts || {};
    const pageNo = opts.pageNo || "";
    const footerLeft = opts.footerLeft || "友邦保险（国际）有限公司";
    return (
      '<section class="doc-page" data-page="' + key + '">' +
        '<header class="doc-header">' +
          '<div class="logo"><div class="aia">AIA</div><div class="aia-sub">AIA GROUP</div></div>' +
          '<div class="doc-type">分红保单销售说明文件' +
            '<span class="small">' + (opts.subtitle || "Dividend Policy Sales Disclosure Document") + "</span>" +
          "</div>" +
        "</header>" +
        '<div class="org">友邦保险（国际）有限公司</div>' +
        '<div class="plan-line"><span class="prefix">计划：</span><span class="name">' +
          esc(plan().planName) +
        "</span></div>" +
        '<div class="red-rule"></div>' +
        '<div class="doc-body">' + inner + "</div>" +
        '<div class="doc-foot-note">' +
          "此乃说明文件而非契约。保单条款及条件，请参阅保单契约。" +
        "</div>" +
        '<footer class="doc-footer">' +
          "<span>" + esc(footerLeft) + "</span>" +
          '<span class="pg">P.' + esc(pageNo) + "</span>" +
        "</footer>" +
      "</section>"
    );
  }

  /* ---------------- 第 1 頁：建議書摘要 + 保障摘要 ---------------- */
  function pageCover() {
    const p = plan();
    const isAnnual = state.planId === "annual";
    const premiumLabel = isAnnual ? "年繳保費" : "整付保費";
    const totalLabel = isAnnual ? "投保時年繳總保費" : "投保時整付總保費";

    const inner =
      '<div class="notice-box">' +
        '<div class="title">重要事项：</div>' +
        "此文件仅概括说明阁下保单的预计退保发还金额及身故赔偿额，旨在显示任何非保证金额的比重，" +
        "并阐明保证金额及非保证金额之分段。保证金额的变动，不会影响保单文件内所订明的条款及细则。" +
      "</div>" +
      '<h2 class="sec">1. 建议书摘要：' + esc(p.planName) + "</h2>" +
      '<table class="kv">' +
        "<tr>" +
          "<th>受保人姓名</th><td>" + esc(p.insured) + "</td>" +
          "<th>年齡</th><td>" + esc(p.age) + "</td>" +
          "<th>性別</th><td>" + esc(p.sex) + "</td>" +
          "<th>保單貨幣</th><td>" + esc(p.currency) + "</td>" +
        "</tr>" +
      "</table>" +
      '<p class="p small">(i) 基本保單</p>' +
      '<h2 class="sec">2. 保障摘要</h2>' +
      '<table class="doc-table">' +
        "<thead>" +
          "<tr>" +
            "<th style=\"width:24%\">保障項目</th>" +
            "<th>基本金額(1)</th>" +
            "<th>投保時<br/>保額(2)</th>" +
            "<th>投保時<br/>" + esc(premiumLabel) + "</th>" +
            "<th>保費供款<br/>年期</th>" +
            "<th>保障<br/>年期</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          "<tr>" +
            "<td class=\"lbl\">" + esc(p.shortPlan) + "</td>" +
            "<td>" + esc(p.basicAmount) + "</td>" +
            "<td>" + esc(p.sumAssured) + "</td>" +
            "<td>" + esc(p.annualPremium) + "</td>" +
            "<td>" + esc(p.payTerm) + "</td>" +
            "<td>" + esc(p.coverage) + "</td>" +
          "</tr>" +
          "<tr>" +
            "<td class=\"lbl\">首 12 個月意外身故赔偿</td>" +
            "<td>-</td>" +
            "<td>" + esc(p.accident) + "</td>" +
            "<td>0.00</td>" +
            "<td>不适用</td>" +
            "<td>1</td>" +
          "</tr>" +
        "</tbody>" +
      "</table>" +
      '<p class="p tiny">(1) 保险业监管局(IA)保费征费，说明文件内身故赔偿总额内之数值。<br/>' +
      "(2) " + esc(p.shortPlan) + "之投保时保额相等于首个保单年度终结时之保证身故赔偿额" +
      "（保单的其他适用货币同等币值金额）。</p>" +
      '<p class="p small">此报价是特别为在香港投保的非香港及非澳门身份证持有人而设。' +
      "本建议书只可在香港作寿险销售用途。此乃说明文件而非契约。保单条款及条件，请参阅保单契约。" +
      "由 2018 年 1 月 1 日起，所有保单持有人均需向保险业监管局为其新缮发及现行香港保单缴纳保费征费；" +
      "自 2021 年 4 月 1 日起签发的保单，征费率为 0.10％。" +
      "保费征费详情，请浏览我们的网站 www.aia.com.hk/useful-information。</p>" +
      '<table class="kv" style="margin-top:14px">' +
        "<tr>" +
          "<th style=\"width:auto\">" + totalLabel + "（已包括保费征费）</th>" +
          "<td class=\"bold\">" + esc(p.totalPremium) + "</td>" +
        "</tr>" +
      "</table>" +
      '<p class="p tiny">「我们」、「我们的」、「本公司」或「友邦」是指友邦保险（国际）有限公司' +
      "（于百慕达注册）。</p>";

    return pageShell("cover", inner, { pageNo: "1", subtitle: "Dividend Policy Sales Disclosure Document" });
  }

  /* ---------------- 3. 基本計劃 – 說明摘要 ---------------- */
  function pageBasicPlan() {
    const p = plan();
    if (!p.premiumTable || p.premiumTable.length === 0) {
      const inner = '<h2 class="sec">3. 基本計劃 – 說明摘要</h2>' +
        '<div class="empty-note">此計劃的基本計劃表格資料暫未載入。' +
        "請以保單說明文件中的數字填入資料檔（js/data.js）。</div>";
      return pageShell("basicPlan", inner, { pageNo: "2" });
    }

    const head1 =
      "<tr>" +
        "<th rowspan=\"2\" style=\"width:9%\">保單<br/>年度</th>" +
        "<th colspan=\"6\">退保發還金額</th>" +
        "<th colspan=\"4\">身故賠償額</th>" +
      "</tr>";
    const head2 =
      "<tr>" +
        "<th>總額</th><th>繳付保費</th><th>保證現金</th><th>復歸紅利</th><th>終期分紅</th><th>總額</th>" +
        "<th>保證金額*</th><th>復歸紅利</th><th>終期分紅</th><th>總額</th>" +
      "</tr>";

    const rows = p.premiumTable
      .map(
        (r) =>
          "<tr>" +
            "<td class=\"lbl\">" + esc(r[0]) + "</td>" +
            r.slice(1).map((v) => "<td class=\"num\">" + esc(v) + "</td>").join("") +
          "</tr>"
      )
      .join("");

    const inner =
      '<h2 class="sec">3. 基本計劃 – 說明摘要</h2>' +
      '<p class="p small">下表旨在显示在悲观及乐观情景下对退保发还金额的影响。' +
      "这两种情景是分别假设投资回报低于及高于现时预计的投资回报，并假设其他相关影响因素（如索偿经验、开支因素及续保率因素）维持不变而计算。" +
      "此等情景仅用以表达因应本保单的投资政策及目标而对本公司预计回报可能引致的差异，作参考用途。" +
      "这两种情景并不代表实际投资回报的上限和下限，而实际支付的非保证金额或会比所显示者较高。</p>" +
      '<table class="doc-table">' +
        "<thead>" + head1 + head2 + "</thead>" +
        "<tbody>" + rows + "</tbody>" +
      "</table>" +
      '<p class="p tiny">(A) 保單價值 (A)。以上摘要說明：請參考說明部份。' +
      "* 保證身故賠償將相等於整付保費的 105％。若然保證現金價值 (A) 於某年度比該價值高，則以較高者為准。</p>" +
      '<p class="p tiny">金價值 (A)。以上摘要說明：請參考說明部份。' +
      "此報價是特別為在香港投保的非香港及非澳門身份證持有人而設。" +
      "本建議書只可在香港作壽險銷售用途。此乃說明文件而非合約。保單條款及條件，請參閱保單合約。</p>";

    return pageShell("basicPlan", inner, { pageNo: "2" });
  }

  /* ---------------- 2. 預期退保還金總額摘要 + 3. 靈活提取 + 4. 貨幣轉換 ---------------- */
  function pageBenefits() {
    const isAnnual = state.planId === "annual";
    const rows =
      isAnnual
        ? "<tr><td class=\"lbl\">20</td><td class=\"num\">2,093,514</td></tr>" +
          "<tr><td class=\"lbl\">30</td><td class=\"num\">4,391,078</td></tr>"
        : "";

    const tableHtml = rows
      ? '<table class="doc-table" style="width:55%">' +
        "<thead><tr><th>保單年度終結</th><th>預期退保發還總額</th></tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
        "</table>"
      : "";

    const inner =
      '<h2 class="sec">2. 預期退保發還總額摘要：</h2>' +
      '<p class="p small">保單年度終結</p>' +
      tableHtml +
      '<p class="p tiny">預期退保發還總額相等於保證現金價值、非保證復歸紅利（如有）的現金價值、' +
      "非保證終期分紅（如有）的現金價值及任何現金價值。" +
      "本摘要內容只供您作參考之用。請閱讀本建議書其他部分，以更全面了解您的保單。</p>" +
      '<h3 class="sub">3. 靈活提取選項：</h3>' +
      '<p class="p small">在基本保單的第 5 個保單年度結束或保費繳付期結束後（以較後者為準），' +
      "您可以申請提取保單的一定保單價值，並指定一名代領人接收該提取款項。代領人必須符合我們" +
      "要求由我們不時決定。您行使此選項的申請受限於適用的法律、我們現行的規則和條款以及" +
      "我們不時決定。我們保留權利可隨時自行決定暫停及／或終止您於此選項下的指示，" +
      "或撤銷此選項下的指示。保留不時更改適用於靈活提款選項的行政規則之權利。" +
      "請參閱產品簡介以了解靈活提取選項。</p>" +
      '<h3 class="sub">4. 貨幣轉換選項：</h3>' +
      '<p class="p small">您可從美元及港元選擇保單貨幣，助您捉緊全球動態帶來的機會，' +
      "提供財富成長潛力和理財需要。您可將保單貨幣轉換為另一貨幣並維持保單年期，" +
      "受保人亦毋須健康審查。您的保證及非保證保單須與基本計劃之貨幣相同。" +
      "一旦現有附加合約未能提供相關新貨幣，當貨幣轉換申請獲得接納後（調高或調低），" +
      "您的保障亦會跟隨轉換選項後轉換至財富盈活系列之最新計劃。" +
      "於每個保單年度結束後起計 30 日內，每个保單年度可申請此選項一次。" +
      "契約將會被終止。請參閱產品簡介（包括保障一覽及主要產品風險）以了解貨幣轉換選項。</p>";

    return pageShell("benefits", inner, { pageNo: "3" });
  }

  /* ---------------- 方案摘要（編輯版） ---------------- */
  function pagePlanSummary() {
    const s = PLAN_SUMMARY;
    const cards =
      '<div class="sum-card"><span class="tag">1</span>' +
        "<div class=\"cap\">" + esc(s.pay.label) + "</div>" +
        '<div class="num">' + esc(s.pay.value) + "</div></div>" +
      '<div class="sum-card"><span class="tag">2</span>' +
        "<div class=\"cap\">" + esc(s.term.label) + "</div>" +
        '<div class="num">' + esc(s.term.value) + "</div></div>" +
      '<div class="sum-card"><span class="tag">3</span>' +
        "<div class=\"cap\">" + esc(s.total.label) + "</div>" +
        '<div class="num">' + esc(s.total.value) + "</div></div>";

    const accrRows = s.accrual
      .map((r) => "<tr><td class=\"lbl\">" + esc(r[0]) + "</td><td class=\"num\">" + esc(r[1]) + "</td><td class=\"num\">" + esc(r[2]) + "</td></tr>")
      .join("");

    const phases = s.phases
      .map(
        (ph) =>
          '<div class="phase">' +
            '<span class="ph-tag">' + esc(ph.tag) + "</span>" +
            '<div class="ph-title">' + esc(ph.title) + "</div>" +
            '<div class="ph-note">' + esc(ph.note) + "<br/>" + esc(ph.sub) + "</div>" +
            '<div class="ph-total">' + esc(ph.total) + "</div>" +
          "</div>"
      )
      .join("");

    const t = s.totals;
    const inner =
      '<div class="summary-hero">' +
        '<div class="t">' + esc(s.title) + "</div>" +
        '<p class="p small" style="margin:8px 0 0 0">以下摘要說明本保單之繳費方案、帳戶價值增長及提取安排。' +
        "所有數字均為預計值，實際結果可能因投資表現、費用及市場狀況而有所不同。</p>" +
      "</div>" +
      '<div class="summary-cards">' + cards + "</div>" +
      '<h3 class="sub" style="margin:22px 28px 0 28px">帳戶價值概覽</h3>' +
      '<table class="doc-table accr-table" style="margin:8px 28px 0 28px; width:auto; min-width:520px">' +
        "<thead><tr><th style=\"text-align:left\">保單年度 / 年齡</th><th>帳戶價值（美金）</th><th>折合人民幣</th></tr></thead>" +
        "<tbody>" + accrRows + "</tbody>" +
      "</table>" +
      '<div class="phase-grid">' + phases + "</div>" +
      '<div class="summary-totals">' +
        '<div class="total-box"><div class="big">' + esc(t.gross) + "</div>" +
          '<div class="cap">' + esc(t.grossNote) + "<br/>" + esc(t.grossCny) + "</div></div>" +
        '<div class="total-box"><div class="big">' + esc(t.cash) + "</div>" +
          '<div class="cap">' + esc(t.cashLabel) + "</div></div>" +
        '<div class="total-box"><div class="big">' + esc(t.withdrawn) + "</div>" +
          '<div class="cap">' + esc(t.withdrawnLabel) + "</div></div>" +
        '<div class="total-box"><div class="big">' + esc(t.net) + "</div>" +
          '<div class="cap">' + esc(t.netLabel) + "<br/>" + esc(t.premiumLabel) + " " + esc(t.premium) + "</div></div>" +
      "</div>" +
      '<div class="summary-notes">' +
        "<div>" +
          '<p class="p">18–22 歲：每年提取 150,000 美金，共 5 年。</p>' +
          '<p class="p">30 歲：提取 600,000 美金，作創業／成家立業金。</p>' +
          '<p class="p">60 歲起：每年提取 1,000,000 美金（約 670 萬人民幣），即總保費的 133%。</p>' +
        "</div>" +
        "<div>" +
          '<p class="p">60–85 歲：共 26 年，累計約 2600.0 万美金（約 1.74 億人民幣）。</p>' +
          '<p class="p">可一直提取至 100 歲：共 41 年，累計約 4100.0 万美金。</p>' +
          '<p class="p">85 歲結餘：約 1220.8 万美金（約 8,179 萬人民幣）。保單可退保自用，或隨時更換受保人作財富傳承。</p>' +
        "</div>" +
      "</div>" +
      '<div class="doc-foot-note">' +
        "註：以上數字為預計值，僅作參考用途，不代表保單會實現的回報。" +
        "紅利及分紅並不保證，實際發放可能與上述不同。" +
      "</div>";

    return pageShell("planSummary", inner, {
      pageNo: "2",
      subtitle: "Plan Summary"
    });
  }

  /* ---------------- 詳細說明 ---------------- */
  function pageDetail() {
    const inner =
      '<h2 class="sec">詳細說明</h2>' +
      '<p class="p">以下說明旨在協助您理解本建議書所涉及的保單條款、紅利及分紅機制、退保及現金提取安排，' +
      "以及保單價值的保證與非保證分別。</p>" +
      '<h3 class="sub">1. 保單價值與紅利／分紅</h3>' +
      '<p class="p small">本計劃是一份終身分紅保單。保單內金錢價值及由第 3 個保單年度終結時起，最少每年公布一次非保證的復歸紅利及終期分紅。' +
      "現金價值及任何紅利及分紅鎖定帳戶餘額（如適用）及價值保障帳戶餘額（如適用）均非保證。" +
      "保單持有人可選擇不行使紅利及分紅鎖定選項及價值保障選項；上述預期數字假定不選擇該等選項。</p>" +
      '<h3 class="sub">2. 退保與現金提取</h3>' +
      '<p class="p small">於保單取消或終止時，保單將支付保單內任何累積的復歸紅利現金價值，以及任何保單價值。' +
      "每次部分退保或現金提取，須以本公司指定表格以書面向本公司提出申請。" +
      "任何現金提取會因此而降低保單的將來價值以及保單價值的可持續性和潛在增長。" +
      "實際提取的金額及年期可能不會持續，會根據實際支付之非保證金額而調整。" +
      "現金提取（以上所示）將首先由可提現的復歸紅利及其相關的任何終期分紅中扣除；" +
      "若提取金額超過可提現紅利現金價值的餘款，則從保單內扣除。</p>" +
      '<h3 class="sub">3. 身故賠償</h3>' +
      '<p class="p small">保人身故時，根據身故賠償的計算，我們將向您的指定保單受益人支付保單內任何復歸紅利。' +
      "保單身故賠償總額內之數值已包括保費徵費。保證身故賠償將相等於整付保費的 105％（整付計劃），" +
      "或相等於每年繳費的 105％（年繳計劃）。" +
      "投保時保額相等于首個保單年度終結時之保證身故賠償額。</p>" +
      '<h3 class="sub">4. 重要提示</h3>' +
      '<p class="p small">此文件仅概括说明阁下保单的预计退保发还金额及身故赔偿额，旨在显示任何非保证金额的比重，' +
      "并阐明保证金额及非保证金额之分段。保证金额的变动的影响，而绝不影响保单文件内所订明的条款及细则。" +
      "这两种情景并不代表实际投资回报的上限和下限，而实际支付的非保证金额或会比所显示者较高。" +
      "此乃说明文件而非契约。保单条款及条件，请参阅保单契约。</p>" +
      '<div class="notice-box" style="margin-top:18px">' +
        '<div class="title">聲明：</div>' +
        "本文件僅供參考，不構成保單條款、要約或任何投資建議。" +
        "保單的實際給付取決於保單契約的條款及條件，亦可能因費用、稅項及市場變化而異。" +
        "如有任何問題，請聯絡您的受薪推介人。" +
      "</div>";

    return pageShell("detail", inner, { pageNo: "4" });
  }

  /* ---------------- 現金提取舉例 ---------------- */
  function pageCashWithdraw() {
    const p = plan();
    const rows = p.cashRows || [];
    if (rows.length === 0) {
      const inner = '<h2 class="sec">現金提取舉例</h2>' +
        '<div class="empty-note">此計劃的現金提取舉例資料暫未載入。' +
        "請以保單說明文件中的數字填入資料檔（js/data.js）。</div>";
      return pageShell("cashWithdraw", inner, { pageNo: "5" });
    }

    const chunk = 36;
    const pages = [];
    for (let i = 0; i < rows.length; i += chunk) {
      pages.push(rows.slice(i, i + chunk));
    }

    return pages
      .map((chunkRows, idx) => {
        const trs = chunkRows
          .map(
            (r) =>
              "<tr>" +
                "<td class=\"lbl\">" + esc(r[0]) + "</td>" +
                "<td class=\"lbl\">" + esc(r[1]) + "</td>" +
                "<td class=\"num\">" + esc(r[2]) + "</td>" +
                "<td class=\"num\">" + esc(r[3]) + "</td>" +
                "<td class=\"num\">" + esc(r[4]) + "</td>" +
                "<td class=\"num bold\">" + esc(r[5]) + "</td>" +
              "</tr>"
          )
          .join("");

        const inner =
          '<h2 class="sec">現金提取舉例</h2>' +
          '<p class="p small">下表顯示以每年提取 15,000 美金（或相應數字）為前提，於各保單年度終結時可提取的保單價值。' +
          "每次提取均須以書面提出申請，實際金額可能因保單價值及費用而異。</p>" +
          '<table class="doc-table cash">' +
            "<thead>" +
              "<tr>" +
                "<th rowspan=\"2\" style=\"width:12%\">保單<br/>年齡</th>" +
                "<th rowspan=\"2\" style=\"width:12%\">保單<br/>年度</th>" +
                "<th colspan=\"4\">現金提取金額</th>" +
              "</tr>" +
              "<tr>" +
                "<th>保證金額 (A)<br/>由保證現金提取</th>" +
                "<th>非保證金額 (B)<br/>由復歸紅利提取</th>" +
                "<th>非保證金額 (C)<br/>由終期分紅提取</th>" +
                "<th>總額<br/>(A)+(B)+(C)</th>" +
              "</tr>" +
            "</thead>" +
            "<tbody>" + trs + "</tbody>" +
          "</table>" +
          '<p class="p tiny">注：(1) 請參考現金提取舉例內的現金提取金額說明以了解細分之保證及非保證現金提取金額。' +
          "(2) 上述每個保單年度提及的「現金提取金額的保證金額」及「現金提取後之保單價值」均以結單時預期的基本金額來計算。" +
          "每次部分退保後的實際基本金額可能會反映，故隨後實際的保證金額及提取後之保單價值可能會不同。</p>" +
          '<p class="p tiny">提示：於理解此說明時，請參閱此建議書內分紅保單銷售說明文件第 6 部份的說明。' +
          "8. 每次現金提取，須使用本公司的指定表格以書面向本公司提出申請。</p>";

        return pageShell("cashWithdraw", inner, {
          pageNo: String(6 + idx),
          subtitle: "Cash Withdrawal Illustration"
        });
      })
      .join("");
  }

  /* ---------------- 渲染 ---------------- */
  function render() {
    const p = plan();
    const pagesHost = $("#pages");
    const html = state.pages.map((key) => {
      if (key === "cover") return pageCover();
      if (key === "basicPlan") return pageBasicPlan();
      if (key === "benefits") return pageBenefits();
      if (key === "planSummary") return pagePlanSummary();
      if (key === "detail") return pageDetail();
      if (key === "cashWithdraw") return pageCashWithdraw();
      return "";
    });

    pagesHost.innerHTML = html.join("");
    autoTag();
    $("#pageCounter").textContent = state.pages.length + " 頁";
    applyHighlight();
    renderPageList();
  }

  function renderPageList() {
    const host = $("#pageList");
    const avail = availablePages(state.planId);
    host.innerHTML = state.pages
      .map((key, i) => {
        const meta = PAGES[key];
        const on = avail.includes(key);
        return (
          '<div class="page-item' + (on ? "" : " off") + '" data-key="' + key + '">' +
            '<span class="idx">' + (i + 1) + "</span>" +
            '<span class="lbl">' + esc(meta.label) + "</span>" +
            '<span class="state">' + (on ? "顯示" : "省略") + "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  /* ---------------- 高亮 ---------------- */
  const TAG_RULES = {
    cover: [
      ["table.kv td", "edit"],
      ["table.kv tr:last-child td", "key"],
      ["table.doc-table tbody tr:nth-child(1) td:nth-child(n+2)", "key"],
      [".notice-box", "warn"],
      [".tiny", "warn"]
    ],
    basicPlan: [
      ["table.doc-table tbody td:nth-child(n+2)", "key"],
      [".tiny", "warn"]
    ],
    benefits: [
      ["table.doc-table tbody td:nth-child(n+2)", "key"],
      [".tiny", "warn"]
    ],
    planSummary: [
      [".sum-card .num", "key"],
      [".accr-table tbody td:nth-child(n+2)", "key"],
      [".total-box .big", "key"],
      [".phase", "key"],
      [".summary-notes", "warn"],
      [".doc-foot-note", "warn"]
    ],
    detail: [
      [".notice-box", "warn"],
      [".p.small", "warn"]
    ],
    cashWithdraw: [
      ["table.doc-table tbody td:nth-child(n+3)", "key"],
      [".tiny", "warn"]
    ]
  };

  function autoTag() {
    $$(".doc-page").forEach((page) => {
      $$("[data-hl]", page).forEach((el) => el.removeAttribute("data-hl"));
      const key = page.dataset.page;
      const rules = TAG_RULES[key] || [];
      rules.forEach(([sel, color]) => {
        $$(sel, page).forEach((el) => {
          if (!el.dataset.hl) el.dataset.hl = color;
        });
      });
    });
  }

  function applyHighlight() {
    $$(".hl").forEach((el) => el.classList.remove("hl"));
    if (!state.hlMode) return;
    $$("[data-hl]").forEach((el) => {
      if (el.dataset.hl === state.hlMode) el.classList.add("hl");
    });
  }

  function bindHighlightModes() {
    $$(".hl-btn[data-hlmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.hlmode;
        state.hlMode = state.hlMode === mode ? null : mode;
        $$(".hl-btn[data-hlmode]").forEach((b) => b.classList.toggle("active", b.dataset.hlmode === state.hlMode));
        applyHighlight();
      });
    });
    $("#clearHl").addEventListener("click", () => {
      state.hlMode = null;
      $$(".hl-btn[data-hlmode]").forEach((b) => b.classList.remove("active"));
      $$(".hl").forEach((el) => el.classList.remove("hl"));
      toast("已清除高亮");
    });
  }

  function bindClickToHighlight() {
    $("#preview").addEventListener("click", (e) => {
      const page = e.target.closest(".doc-page");
      if (!page) return;
      const el =
        e.target.closest("p, td, th, h2, h3, .sum-card, .phase, .total-box, .notice-box, .hero, .summary-hero") ||
        e.target.closest(".doc-body");
      if (!el) return;
      const color = state.clickColor;
      el.dataset.hl = color;
      el.classList.remove("hl");
      if (state.hlMode) el.classList.add("hl");
      toast("已套用高亮：" + (state.clickColor === "edit" ? "編輯欄位" : state.clickColor === "key" ? "關鍵數字" : "風險提示"));
    });
  }

  /* ---------------- 表單 ---------------- */
  function bindForm() {
    const map = {
      "f-insured": "insured",
      "f-age": "age",
      "f-sex": "sex",
      "f-currency": "currency",
      "f-planName": "planName",
      "f-basic": "basicAmount",
      "f-assured": "sumAssured",
      "f-premium": "annualPremium",
      "f-term": "payTerm",
      "f-total": "totalPremium",
      "f-accident": "accident"
    };

    Object.keys(map).forEach((id) => {
      const input = document.getElementById(id);
      const key = map[id];
      input.value = plan()[key] || "";
      input.addEventListener("input", () => {
        plan()[key] = input.value;
        render();
      });
    });

    $("#f-sex").addEventListener("change", function () {
      plan().sex = this.value;
      render();
    });

    $("#planType").addEventListener("change", function () {
      state.planId = this.value;
      state.pages = defaultPages(state.planId, state.version);
      syncForm();
      render();
    });

    $("#docVersion").addEventListener("change", function () {
      state.version = this.value;
      state.pages = defaultPages(state.planId, state.version);
      render();
    });

    $("#clickColor").addEventListener("change", function () {
      state.clickColor = this.value;
    });
  }

  function syncForm() {
    const p = plan();
    const map = {
      "f-insured": "insured",
      "f-age": "age",
      "f-sex": "sex",
      "f-currency": "currency",
      "f-planName": "planName",
      "f-basic": "basicAmount",
      "f-assured": "sumAssured",
      "f-premium": "annualPremium",
      "f-term": "payTerm",
      "f-total": "totalPremium",
      "f-accident": "accident"
    };
    Object.keys(map).forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = p[map[id]] || "";
    });
    $("#f-sex").value = p.sex || "男";
    $("#dataHint").textContent =
      "資料來源：js/data.js（" + (state.planId === "single" ? "環宇盈活" : "財富盈活") + "）。" +
      (state.planId === "single"
        ? "基本計劃表格與現金提取表格已提取自 PDF。"
        : "此版本以方案摘要及保障及利益摘要為主；詳細表格資料可後續補入。");
  }

  /* ---------------- 頁面管理 ---------------- */
  function bindPageManager() {
    $("#pageList").addEventListener("click", (e) => {
      const item = e.target.closest(".page-item");
      if (!item) return;
      const key = item.dataset.key;
      const i = state.pages.indexOf(key);
      if (i >= 0) state.pages.splice(i, 1);
      else state.pages.push(key);
      render();
    });

    $("#btnAddPage").addEventListener("click", () => {
      const avail = availablePages(state.planId).filter((k) => !state.pages.includes(k));
      if (!avail.length) return toast("沒有可新增的頁面");
      state.pages.push(avail[0]);
      render();
    });

    $("#btnRemovePage").addEventListener("click", () => {
      if (!state.pages.length) return;
      state.pages.pop();
      render();
    });

    $("#btnReset").addEventListener("click", () => {
      state.pages = defaultPages(state.planId, state.version);
      render();
      toast("已重設為預設頁面");
    });

    $("#btnSample").addEventListener("click", () => {
      state.planId = state.planId === "single" ? "annual" : "single";
      $("#planType").value = state.planId;
      state.pages = defaultPages(state.planId, state.version);
      syncForm();
      render();
      toast("已切換範例：" + (state.planId === "single" ? "環宇盈活（整付）" : "財富盈活（5 年年繳）"));
    });
  }

  /* ---------------- 匯出 ---------------- */
  async function exportHtml() {
    const pagesHtml = $$(".doc-page").map((p) => p.outerHTML).join("\n");
    let css = "";
    try {
      css = await (await fetch("styles.css")).text();
    } catch (e) {
      css = "";
    }
    const doc =
      "<!DOCTYPE html><html lang=\"zh-Hant\"><head><meta charset=\"UTF-8\">" +
      "<title>保單計劃書</title><style>" +
      css +
      " body{background:#fff} .preview{padding:0} .app-bar,.panel,.preview-toolbar,.toast{display:none!important} " +
      ".app-body{display:block} .pages{gap:0} .doc-page{box-shadow:none;margin:0 auto}" +
      "@media print{.doc-page{width:210mm;height:297mm;box-shadow:none;margin:0;page-break-after:always;break-after:page}}" +
      "</style></head><body><main class=\"preview\"><div class=\"pages\">" +
      pagesHtml +
      "</div></main></body></html>";

    const blob = new Blob([doc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "proposal-" + state.planId + "-" + state.version + ".html";
    a.click();
    URL.revokeObjectURL(url);
    toast("已匯出 HTML");
  }

  function exportPdf() {
    window.print();
    toast("請在列印對話框選擇「另存為 PDF」");
  }

  /* ---------------- 瀏覽 / 縮放 ---------------- */
  function bindZoom() {
    const label = $("#zoomLabel");
    const setZoom = (z) => {
      state.zoom = Math.min(1.6, Math.max(0.5, z));
      label.textContent = Math.round(state.zoom * 100) + "%";
      $$(".doc-page").forEach((p) => {
        p.style.transform = state.zoom === 1 ? "" : "scale(" + state.zoom + ")";
        p.style.transformOrigin = "top center";
      });
    };
    $("#zoomIn").addEventListener("click", () => setZoom(state.zoom + 0.1));
    $("#zoomOut").addEventListener("click", () => setZoom(state.zoom - 0.1));
  }

  function bindPager() {
    let current = 0;
    const update = () => {
      const pages = $$(".doc-page");
      current = Math.min(current, Math.max(0, pages.length - 1));
      $("#pageCounter").textContent = Math.min(current + 1, pages.length) + " / " + pages.length + " 頁";
    };
    $("#prevPage").addEventListener("click", () => {
      current = Math.max(0, current - 1);
      const el = $$(".doc-page")[current];
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      update();
    });
    $("#nextPage").addEventListener("click", () => {
      current = Math.min($$(".doc-page").length - 1, current + 1);
      const el = $$(".doc-page")[current];
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      update();
    });
  }

  /* ---------------- 啟動 ---------------- */
  function init() {
    bindForm();
    bindPageManager();
    bindHighlightModes();
    bindClickToHighlight();
    bindZoom();
    bindPager();
    $("#btnPdf").addEventListener("click", exportPdf);
    $("#btnHtml").addEventListener("click", exportHtml);

    state.pages = defaultPages(state.planId, state.version);
    syncForm();
    render();

    /* 預設：開啟「關鍵數字」高亮，方便立即查看 */
    state.hlMode = "key";
    $$(".hl-btn[data-hlmode]").forEach((b) =>
      b.classList.toggle("active", b.dataset.hlmode === "key")
    );
    applyHighlight();
  }

  document.addEventListener("DOMContentLoaded", init);
})();