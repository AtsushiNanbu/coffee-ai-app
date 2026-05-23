const apiKeySection = document.getElementById('api-key-section');
const inputSection = document.getElementById('input-section');
const resultSection = document.getElementById('result-section');
const loadingSection = document.getElementById('loading');
const apiKeyInput = document.getElementById('api-key-input');
const saveKeyBtn = document.getElementById('save-key-btn');
const generateBtn = document.getElementById('generate-btn');
const resetBtn = document.getElementById('reset-btn');

// 初期表示の切り替え
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('gemini_api_key')) {
    apiKeySection.style.display = 'none';
    inputSection.style.display = 'block';
  } else {
    apiKeySection.style.display = 'block';
  }
});

// APIキーの保存
saveKeyBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (key) {
    localStorage.setItem('gemini_api_key', key);
    apiKeySection.style.display = 'none';
    inputSection.style.display = 'block';
    alert('キーを保存しました！');
  } else {
    alert('キーを入力してください');
  }
});

// リセットボタン
resetBtn.addEventListener('click', () => {
  resultSection.style.display = 'none';
  inputSection.style.display = 'block';
});

// レシピ生成ボタン
generateBtn.addEventListener('click', async () => {
  const taste = document.getElementById('taste-input').value.trim();
  const conditions = document.getElementById('conditions-input').value.trim();
  const apiKey = localStorage.getItem('gemini_api_key');

  if (!taste) return alert('出したい味を入力してください！');

  inputSection.style.display = 'none';
  loadingSection.style.display = 'block';

  // AIへの指示書（プロンプト）
  const promptText = "あなたはコーヒー抽出の科学者です。\n" +
    "以下の条件から抽出パラメーターを計算し、JSONフォーマットのみを出力してください。\n\n" +
    "【入力情報】\n" +
    "出したい味: " + taste + "\n" +
    "固定条件: " + (conditions || "特になし") + "\n\n" +
    "【出力JSONキー】\n" +
    "{\"analysis\": \"味の科学的解釈\", \"grind\": \"推奨する挽き目と理由\", \"temp\": \"推奨する湯温(℃)と理由\", \"ratio\": \"粉とお湯の比率と総湯量\", \"time\": \"全体の時間と分割注水の回数\", \"agitation\": \"攪拌の有無と方法\", \"water\": \"おすすめの水質\", \"comment\": \"ワンポイントアドバイス\"}";

  await callGeminiAPI(promptText, apiKey);
});

// Gemini APIとの通信
async function callGeminiAPI(prompt, key) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=' + key;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7 }
      })
    });
    
    if (!res.ok) throw new Error('通信失敗。APIキーが間違っている可能性があります。');
    
    const data = await res.json();
    let aiText = data.candidates[0].content.parts[0].text;
    
    // AIが不要な記号をつけてきた場合に取り除く
    aiText = aiText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const resultJson = JSON.parse(aiText);
    
    // 画面に反映
    document.getElementById('res-analysis').textContent = resultJson.analysis || '-';
    document.getElementById('res-grind').textContent = resultJson.grind || '-';
    document.getElementById('res-temp').textContent = resultJson.temp || '-';
    document.getElementById('res-ratio').textContent = resultJson.ratio || '-';
    document.getElementById('res-time').textContent = resultJson.time || '-';
    document.getElementById('res-agitation').textContent = resultJson.agitation || '-';
    document.getElementById('res-water').textContent = resultJson.water || '-';
    document.getElementById('res-comment').textContent = resultJson.comment || '-';

    loadingSection.style.display = 'none';
    resultSection.style.display = 'block';
  } catch (e) {
    alert('エラーが発生しました: ' + e.message);
    loadingSection.style.display = 'none';
    inputSection.style.display = 'block';
  }
}