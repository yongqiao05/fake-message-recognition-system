import re
from urllib.parse import urlparse
from ipaddress import ip_address


# ==========================================
# AI 輔助社群媒體詐騙訊息與假抽獎辨識系統
# ==========================================

# 1. 可疑關鍵字分類
KEYWORD_GROUPS = {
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
}

# 2. 擷取網址
URL_PATTERN = r"https?://[^\s<>\"']+|www\.[^\s<>\"']+"


def find_urls(message):
    """找出訊息中的網址"""
    return re.findall(URL_PATTERN, message)


# 3. 分析網址特徵
def analyze_url(url):
    reasons = []
    score = 0

    # 補上網址格式
    if url.startswith("www."):
        url = "http://" + url

    parsed = urlparse(url)
    host = parsed.hostname or ""

    # 檢查是否使用 HTTPS
    if parsed.scheme != "https":
        score += 1
        reasons.append("網址未使用 HTTPS 加密連線")

    # 檢查網址是否使用 IP 位址
    try:
        ip_address(host)
        score += 2
        reasons.append("網址使用 IP 位址作為主機名稱")
    except ValueError:
        pass

    # 檢查常見短網址服務
    short_domains = [
        "bit.ly", "tinyurl.com", "t.co",
        "reurl.cc", "shorturl.at"
    ]

    if any(host == domain or host.endswith("." + domain)
           for domain in short_domains):
        score += 2
        reasons.append("網址使用短網址服務，實際目的地不易辨識")

    # 檢查網址是否包含可疑字詞
    suspicious_words = [
        "gift", "winner", "claim", "prize",
        "verify", "bonus", "free"
    ]

    if any(word in host.lower() for word in suspicious_words):
        score += 1
        reasons.append("網址網域包含常見優惠或驗證相關字詞")

    return score, reasons


# 4. 分析訊息內容
def analyze_message(message):
    total_score = 0
    reasons = []

    # 關鍵字比對
    for group_name, keywords in KEYWORD_GROUPS.items():
        matched = [
            keyword for keyword in keywords
            if keyword in message
        ]

        if matched:
            total_score += 2
            reasons.append(
                f"偵測到「{group_name}」相關字詞："
                + "、".join(matched)
            )

    # 網址分析
    urls = find_urls(message)

    for url in urls:
        url_score, url_reasons = analyze_url(url)
        total_score += url_score
        reasons.extend(url_reasons)

    # 風險等級判斷
    if total_score >= 5:
        level = "高風險"
        advice = "請提高警覺，不要提供個資或進行付款。"
    elif total_score >= 2:
        level = "中風險"
        advice = "建議進一步確認訊息來源與活動真實性。"
    else:
        level = "低風險"
        advice = "目前未發現明顯可疑特徵，仍應確認來源。"

    return {
        "score": total_score,
        "level": level,
        "reasons": reasons,
        "advice": advice,
        "urls": urls
    }


# 5. 產生 AI 輔助分析提示
def generate_ai_prompt(message):
    safe_message = message.strip()

    prompt = f"""
請協助分析以下社群媒體訊息是否具有詐騙風險。

請從以下方向分析：
1. 是否有假抽獎或免費贈品的特徵？
2. 是否冒充官方帳號或知名品牌？
3. 是否要求提供個人資料、密碼或驗證碼？
4. 是否有可疑網址或付款要求？
5. 請列出判斷理由與安全建議。

待分析訊息：
「{safe_message}」

請注意：不要直接開啟訊息中的網址，
也不要將分析結果視為百分之百正確。
"""
    return prompt


# 6. 主程式
def main():
    print("=" * 50)
    print("AI 輔助社群媒體詐騙訊息與假抽獎辨識系統")
    print("=" * 50)

    message = input("\n請輸入要分析的訊息：\n> ")

    if not message.strip():
        print("訊息不可為空！")
        return

    result = analyze_message(message)

    print("\n========== 分析結果 ==========")
    print(f"風險分數：{result['score']}")
    print(f"風險等級：{result['level']}")
    print(f"安全建議：{result['advice']}")

    print("\n========== 可疑原因 ==========")

    if result["reasons"]:
        for index, reason in enumerate(result["reasons"], 1):
            print(f"{index}. {reason}")
    else:
        print("目前沒有偵測到明顯可疑特徵。")

    print("\n========== 網址資訊 ==========")

    if result["urls"]:
        for url in result["urls"]:
            print(f"- {url}")
    else:
        print("訊息中沒有偵測到網址。")

    print("\n========== AI 輔助分析提示 ==========")
    print(generate_ai_prompt(message))

    print("\n分析完成！")
    print("注意：本系統僅提供初步風險提醒，不代表詐騙機率。")


if __name__ == "__main__":
    main()