# NIGHTSHIFT 宵峠

[ブラウザでプレイ](https://kumi0708.github.io/nightshift-touge/)

深夜の峠からスタートし、走行距離に合わせて夜が明ける Three.js 製のドリフトゲーム。カーブの内側に向かって車を滑らせると得点が入ります。

![宵峠の左カーブをドリフトで走る車](gameplay.png)

| 操作 | キー |
| --- | --- |
| 加速・減速 | ↑ ↓ または W S |
| ステアリング | ← → または A D |
| ドリフト | Space |
| リトライ | R |

スマートフォンでは画面下のタッチボタンを使えます。

## サウンド

走行開始と同時にオリジナル曲「SLIPSTREAM」（155 BPM・約2分29秒）が流れます。高速走行やドリフトの連続加点に合わせ、リズムにシンバルとタムが重なります。進捗80%で次の2小節区切りからラストサビに入り、ゴールまで繰り返します。SOUND で BGM、エンジン、タイヤ・SE の音量を個別に変更できます。M キーで一括消音・解除。音量と消音状態はブラウザに保存します。

エンジンは Web Audio で合成し、回転数、アクセル開度、シフトチェンジで音を変化させています。タイヤ音は横滑りとブレーキ、速度、雪道に連動します。排気の低音はエンジン回転数と連動し、風切り音は速度に応じて左右に広がります。ドリフト時は車体の振れに合わせてタイヤ音が移動し、土坂峠のトンネルでは車の音が反響します。車両選択に戻ると再生を停止します。

### SLIPSTREAM — Credits

Drum samples provided by DrumGizmo.org. [MuldjordKit](https://freepats.zenvoid.org/Percussion/acoustic-drum-kit.html) recorded by Lars Muldjord, FreePats stereo version by Roberto, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The drum samples were sequenced, layered, equalized and compressed. Guitar parts use [FreePats Electric Guitar FSBS dist1](https://freepats.zenvoid.org/ElectricGuitar/distorted-electric-guitar.html) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), pitched, edited and mixed with original synthesizer parts.

通常のプレイやビルドには収録済みの MP3 を使います。曲を再生成する場合は Python に numpy、scipy、soundfile、pedalboard、lameenc をインストールし、`python3 tools/compose.py` を実行してください。初回のみ FreePats の音源をダウンロードします。

## 車両選択

アニメ本編の主要な走り屋と対戦相手を中心に、旧車や借用車を含む50仕様を収録。同じ車もドライバー別に選択できます。名前・車名・型式・駆動方式で検索し、矢印キーで選択、Enterでコースへ移動。「スタート」またはEnterで3秒のカウントダウンが始まり、GO! と同時に発進・計測開始。Rでスタート待機に戻ります。走行中にCまたはEscで選択に戻ると、その走行はリセットされます。次回は前回走った車が選択されます。

加速・旋回・ドリフトの数値はゲーム内の相対評価です。後方・斜め・側面の3視点で車を確認できます。車種別の側面の輪郭と寸法をもとに3D形状を生成します。全長・全幅・全高・ホイールベースはゲーム用の近似値です。色や細部は独自アレンジです。車種の参考に[登場人物と搭乗車両の一覧](https://newikis.com/ja/頭文字Dの登場人物)を使用しました。非公式のファン制作ゲームです。

## コース選択

「コースへ」ボタンの上でコースと方向を選びます。全21コース、両方向で42通り。前回の選択を記憶し、自己ベストはコースと方向ごとに保存します。

| エリア | コース |
| --- | --- |
| 群馬・長野 | 秋名山、赤城山、妙義山、碓氷峠 |
| 栃木 | いろは坂、もみじライン、塩那、八方ヶ原 |
| 埼玉・群馬 | 正丸峠、定峰峠、間瀬峠、土坂峠 |
| 茨城 | 筑波山・フルーツライン |
| 神奈川・静岡 | ヤビツ峠、長尾峠、七曲り、箱根ターンパイク、椿ライン |
| 追加ステージ | 秋名山・雪、秋名湖、宵峠（オリジナル） |

[作中の舞台一覧](https://www.piroriro.com/entry/initiald-touge-location)と[筑波山などの地域情報](https://initiald.fan/ja/regions/)を参考に選定しました。地形、カーブの配置、コース長、走行方向はゲーム独自の設定です。背景は共通で、道幅・勾配・カーブ・路面などに違いがあります。

## 開発

Node.js 24 で動作確認しています。

```sh
npm ci
node test-routes.mjs
npm run dev
```

本番ビルドは `npm run build` で dist に出力されます。main への push で GitHub Pages にデプロイします。

## 素材

路面と斜面には Poly Haven の [Asphalt 02](https://polyhaven.com/a/asphalt_02) と [Rock Wall 08](https://polyhaven.com/a/rock_wall_08) を使用しています。背景、杉、車体のテクスチャには生成画像を使っています。
