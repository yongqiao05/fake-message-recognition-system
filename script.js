
const KEYWORD_GROUPS = {
    "假抽獎與免費贈品": [
        "免費", "抽獎", "中獎", "得獎", "領取獎品",
        "免費贈品", "限量名額", "恭喜您"
    ],
    "急迫與催促用語": [
        "立即", "馬上", "限時", "即將失效",
        "逾期失效", "最後機會", "立即領取"
    ],
    "個資與帳號要求": [
        "輸入密碼", "驗證碼", "信用卡",
        "銀行帳戶", "個人資料", "登入帳號"
    ],
    "可疑付款要求": [
        "手續費", "匯款", "轉帳", "保證金",
        "先付款", "運費"
    ]
};

function findUrls(message) {
    const pattern = /https?:\/\/[^\s<>"']+|www\.[^\s<>"']+/gi;
    return (message.match(pattern) || []).map(url =>
        url.replace(/[.,!?;:，。！？；：）)】\]]+$/g, "")
    );
}

function isIpAddress(host) {
    if (host.includes(":")) return true;

    return /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(host);
}

function analyzeUrl(url) {
    let score = 0;
    const reasons = [];

    if (url.startsWith("www.")) {
        url = "http://" + url;
    }

    let parsed;

    try {
        parsed = new URL(url);
    } catch {
        return { score: 0, reasons: ["網址格式無法正確解析"] };
    }

    const host = parsed.hostname.toLowerCase();

    if (parsed.protocol !== "https:") {
        score += 1;
        reasons.push("網址未使用 HTTPS 加密連線");
    }

    if (isIpAddress(host)) {
        score += 2;
        reasons.push("網址使用 IP 位址作為主機名稱");
    }

    const shortDomains = [
        "bit.ly", "tinyurl.com", "t.co",
        "reurl.cc", "shorturl.at"
    ];

    if (shortDomains.some(domain =>
        host === domain || host.endsWith("." + domain)
    )) {
        score += 2;
        reasons.push("網址使用短網址服務，實際目的地不易辨識");
    }

    const suspiciousWords = [
        "gift", "winner", "claim", "prize",
        "verify", "bonus", "free"
    ];

    if (suspiciousWords.some(word => host.includes(word))) {
        score += 1;
        reasons.push("網址網域包含常見優惠或驗證相關字詞");
    }

    return { score, reasons };
}

function analyzeMessage(message) {
    let totalScore = 0;
    const reasons = [];

    for (const [groupName, keywords] of Object.entries(KEYWORD_GROUPS)) {
        const matched = keywords.filter(keyword =>
            message.includes(keyword)
        );

        if (matched.length > 0) {
            totalScore += 2;
            reasons.push(
                `偵測到「${groupName}」相關字詞：${matched.join("、")}`
            );
        }
    }

    const urls = findUrls(message);

    urls.forEach(url => {
        const result = analyzeUrl(url);
        totalScore += result.score;
        reasons.push(...result.reasons);
    });

    let level, advice;

    if (totalScore >= 5) {
        level = "高風險";
        advice = "請提高警覺，不要提供個資或進行付款。";
    } else if (totalScore >= 2) {
        level = "中風險";
        advice = "建議進一步確認訊息來源與活動真實性。";
    } else {
        level = "低風險";
        advice = "目前未發現明顯可疑特徵，仍應確認來源。";
    }

    return { score: totalScore, level, reasons, advice, urls };
}

function generateAiPrompt(message) {
    return `請協助分析以下社群媒體訊息是否具有詐騙風險。

請分析：
1. 是否有假抽獎或免費贈品特徵？
2. 是否冒充官方帳號或知名品牌？
3. 是否要求個人資料、密碼或驗證碼？
4. 是否有可疑網址或付款要求？
5. 請列出判斷理由與安全建議。

待分析訊息：
「${message}」

請勿直接開啟訊息中的網址，也不要將分析結果視為百分之百正確。`;
}

document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("scamForm");
    const input = document.getElementById("messageInput");
    const button = document.getElementById("submitBtn");
    const count = document.getElementById("charCount");
    const clear = document.getElementById("clearBtn");
    const resultArea = document.getElementById("resultArea");

    if (!form || !input || !button || !resultArea) {
        console.error("網頁必要元素不存在，請檢查 index.html 的 ID。");
        return;
    }

    input.addEventListener("input", function () {
        count.textContent = input.value.length + " 字";
        button.disabled = input.value.trim().length === 0;
    });

    clear.addEventListener("click", function () {
        input.value = "";
        count.textContent = "0 字";
        button.disabled = true;
        resultArea.hidden = true;
        input.focus();
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const message = input.value.trim();
        if (!message) return;

        const result = analyzeMessage(message);

        document.getElementById("riskLevel").textContent = result.level;
        document.getElementById("riskScore").textContent = result.score;
        document.getElementById("advice").textContent = result.advice;

        const reasonsList = document.getElementById("reasonsList");
        reasonsList.replaceChildren();

        if (result.reasons.length) {
            result.reasons.forEach(reason => {
                const li = document.createElement("li");
                li.textContent = reason;
                reasonsList.appendChild(li);
            });
        } else {
            const li = document.createElement("li");
            li.textContent = "目前沒有偵測到明顯可疑特徵。";
            reasonsList.appendChild(li);
        }

        const urlsList = document.getElementById("urlsList");
        urlsList.replaceChildren();

        if (result.urls.length) {
            result.urls.forEach(url => {
                const li = document.createElement("li");
                li.textContent = url;
                urlsList.appendChild(li);
            });
        } else {
            const li = document.createElement("li");
            li.textContent = "訊息中沒有偵測到網址。";
            urlsList.appendChild(li);
        }

        document.getElementById("aiPrompt").value =
            generateAiPrompt(message);

        resultArea.hidden = false;
        resultArea.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("copyPrompt").addEventListener("click", async function () {
        const prompt = document.getElementById("aiPrompt").value;

        try {
            await navigator.clipboard.writeText(prompt);
            this.textContent = "已複製！";
        } catch {
            document.getElementById("aiPrompt").select();
            alert("請使用 Ctrl+C 複製提示文字。");
        }
    });

    button.disabled = true;
});

