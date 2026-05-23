// ==========================================
// app.js (前半：UI制御とAPIキー保存)
// ==========================================

// 画面の各要素を取得
const apiKeySection = document.getElementById('api-key-section');
const inputSection = document.getElementById('input-section');
const resultSection = document.getElementById('result-section');
const loadingSection = document.getElementById('loading');

const apiKeyInput = document.getElementById('api-key-input');
const saveKeyBtn = document.getElementById('save-key-btn');
const generateBtn = document.getElementById('generate-btn');
const resetBtn = document.getElementById('reset-btn');

// 初期化処理：画面読み込み時にAPIキーがあるかチェック
document.addEventListener('DOMContentLoaded', () => {
  const savedKey = localStorage.getItem('gemini_api_key');
  if (savedKey) {
    // キーがあれば入力画面を表示
    apiKeySection.style.display = 'none';
    inputSection.style.display = 'block';
  } else {
    // なければキー設定画面を表示
    apiKeySection.style.display = 'block';
  }
});

// APIキーの保存ボタンを押した時の処理
saveKeyBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (key) {
    localStorage.setItem('gemini_api_key', key); // スマホ本体に保存
    apiKeySection.style.display = 'none';
    inputSection.style.display = 'block';
    alert('APIキーを本体に保存しました！');
  } else {
    alert('APIキーを入力してください。');
  }
});

// リセットボタン（別の条件で試す）を押した時の処理
resetBtn.addEventListener('click', () => {
  resultSection.style.display = 'none';
  inputSection.style.display = 'block';
  // 以前の入力を少し残したい場合は、taste-inputのクリア処理は外してもOKです
  document.getElementById('taste-input').value = '';
});

// ==========================================
// app.js (中盤：Geminiへ送るプロンプトの準備)
// ==========================================

// レシピ生成ボタンを押した時の処理
generateBtn.addEventListener('click', async () => {
  const taste = document.getElementById('taste-input').value.trim();
  const conditions = document.getElementById('conditions-input').value.trim();
  const apiKey = localStorage.getItem('gemini_api_key');

  if (!taste) {
    alert('出したい味（目標）を入力してください！');
    return;
  }

  // 画面の切り替え：入力欄を隠してローディングを表示
  inputSection.style.display = 'none';
  loadingSection.style.display = 'block';

  // AIに渡すためのシステム指示（プロンプト）を作成
  // ※ここで「JSONフォーマットで返して」と強く指示します
  const promptText = `
あなたはコーヒー抽出の科学者です。ユーザーの入力から最適なハンドドリップの抽出パラメーターを算出し、必ず以下のJSONフォーマットのみを出力してください。Markdownの装飾(バッククォートなど)は含めず、純粋なJSON文字列だけを返してください。

【入力情報】
出したい味: ${taste}
固定条件: ${conditions || '特になし'}

【出力JSONのキーと内容】
{
  "analysis": "味の科学的解釈(例: TDS高めで甘味を引き出す等)",
  "grind": "推奨する挽き目とその理由",
  "temp": "推奨する湯温(℃)と理由",
  "ratio": "粉とお湯の比率と総湯量",
  "time": "全体の時間と分割注水の回数",
  "agitation": "攪拌の有無と方法",
  "water": "おすすめの水質",
  "comment": "ドリップ時のワンポイントアドバイス"
}
`;

  // APIと通信する関数を実行（この関数は後半で定義します）
  await callGeminiAPI(promptText, apiKey);
});

// ==========================================
// app.js (後半：APIとの通信と画面への反映)
// ==========================================

async function callGeminiAPI(promptText, apiKey) {
  // Gemini APIのエンドポイント (高速で賢い gemini-1.5-flash モデルを使用)
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + apiKey;

  try {
    // APIへリクエストを送信
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: promptText }]
        }],
        // 出力のブレを少なくするための設定（任意ですが安定します）
        generationConfig: {
          temperature: 0.7
        }
      })
    });

    if (!response.ok) {
      throw new Error('通信に失敗しました。APIキーが間違っている可能性があります。');
    }

    const data = await response.json();
    
    // AIの返答テキストを取得
    let aiText = data.candidates[0].content.parts[0].text;
    
    // AIが ```json と 
``` でテキストを囲んでしまった場合、それを取り除く
    aiText = aiText.replace(/```json/g, '').replace(/```/g, '').trim();

    // テキストをJSONオブジェクトとして解釈（パース）
    const resultJson = JSON.parse(aiText);

    // 画面の各項目にデータをセット
    document.getElementById('res-analysis').textContent = resultJson.analysis;
    document.getElementById('res-grind').textContent = resultJson.grind;
    document.getElementById('res-temp').textContent = resultJson.temp;
    document.getElementById('res-ratio').textContent = resultJson.ratio;
    document.getElementById('res-time').textContent = resultJson.time;
    document.getElementById('res-agitation').textContent = resultJson.agitation;
    document.getElementById('res-water').textContent = resultJson.water;
    document.getElementById('res-comment').textContent = resultJson.comment;

    // ローディングを隠して、結果画面を表示
    loadingSection.style.display = 'none';
    resultSection.style.display = 'block';

  } catch (error) {
    console.error('エラー:', error);
    alert('エラーが発生しました。\n出したい味の表現を変えるか、APIキーを確認してください。\n詳細: ' + error.message);
    
    // エラー時は元の入力画面に戻す
    loadingSection.style.display = 'none';
    inputSection.style.display = 'block';
  }
}