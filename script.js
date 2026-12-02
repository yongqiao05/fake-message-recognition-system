
document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("scamForm");
    const messageInput = document.getElementById("messageInput");
    const submitBtn = document.getElementById("submitBtn");
    const charCount = document.getElementById("charCount");
    const clearBtn = document.getElementById("clearBtn");

    // 更新輸入字數與按鈕狀態
    function updateInput() {
        const text = messageInput.value.trim();

        charCount.textContent = messageInput.value.length + " 字";
        submitBtn.disabled = text.length === 0;
    }

    // 監聽輸入內容
    messageInput.addEventListener("input", updateInput);

    // 清空輸入框
    clearBtn.addEventListener("click", function () {
        messageInput.value = "";
        updateInput();
        messageInput.focus();
    });

    // 防止重複提交
    form.addEventListener("submit", function () {
        if (messageInput.value.trim().length === 0) {
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "分析中...";
    });

    // 初始化
    updateInput();
});
