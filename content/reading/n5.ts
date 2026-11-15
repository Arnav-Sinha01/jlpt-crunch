import type { PassageSrc } from './_schema';

// N5 読解. Like the real paper, N5 text is spaced between phrases and uses kana where the kanji is above N5.
export const passages: PassageSrc[] = [
  // ------------------------------------------------------------------ 短文 (short)
  {
    id: 'n5-s01', kind: 'short', title: 'A memo on the table',
    text: `マリアさんへ

きょうは 午後から 雨が ふりますから、かさを 持って 行って ください。
ばんごはんは れいぞうこの 中に あります。わたしは 9時ごろ 帰りますから、一人で 先に 食べて ください。

>> ゆみこ`,
    qs: [['マリアさんは きょうの ばんごはんを どう しますか。', ['れいぞうこの 中の ものを 一人で 食べます。', '9時ごろ ゆみこさんと いっしょに 食べます。', 'れいぞうこに ばんごはんを 入れて おきます。', 'ばんごはんを 作って、ゆみこさんを まちます。'],
      'The memo says dinner is in the fridge and to eat it first, alone (一人で 先に 食べて ください). Yumiko comes home around 9, but she does not say they will eat together.']],
    en: 'To Maria. It will rain from this afternoon, so please take an umbrella. Dinner is in the fridge. I will be home around nine, so please eat first on your own. — Yumiko',
  },
  {
    id: 'n5-s02', kind: 'short', title: 'Yesterday (a diary)',
    text: `きのうは 日曜日でした。朝 友だちと 公園で テニスを しました。昼ごはんは 駅の 近くの きっさてんで サンドイッチを 食べました。午後は 雨でしたから、うちで 本を 読みました。夜は 早く ねました。`,
    qs: [['この 人は きのうの 午後、何を しましたか。', ['うちで 本を 読みました。', '公園で テニスを しました。', 'きっさてんで サンドイッチを 食べました。', '早く ねました。'],
      '午後は 雨でしたから、うちで 本を 読みました. Tennis was in the morning (朝), the sandwich was lunch (昼ごはん), and going to bed early was at night (夜).']],
    en: 'Yesterday was Sunday. In the morning I played tennis in the park with a friend. For lunch I ate a sandwich at a coffee shop near the station. In the afternoon it rained, so I read a book at home. At night I went to bed early.',
  },
  {
    id: 'n5-s03', kind: 'short', title: 'A note on the classroom door',
    text: `学生の みなさんへ

あしたの 日本語の クラスは 101きょうしつでは ありません。2かいの 205きょうしつです。時間は いつもと 同じです。9時までに 来て ください。じしょを わすれないで ください。

>> 山田`,
    qs: [['学生は あした 何を しなければ なりませんか。', ['じしょを 持って、9時までに 205きょうしつへ 行きます。', 'じしょを 持って、9時までに 101きょうしつへ 行きます。', '205きょうしつに じしょを おいて 帰ります。', 'いつもより 早く 学校へ 来ます。'],
      'The class moves from room 101 to room 205 on the second floor; the time is the same as usual (時間は いつもと 同じです), and you must not forget your dictionary (わすれないで ください).']],
    en: 'To all students. Tomorrow’s Japanese class is not in classroom 101. It is in classroom 205 on the second floor. The time is the same as usual. Please come by nine. Don’t forget your dictionary. — Yamada',
  },
  {
    id: 'n5-s04', kind: 'short', title: 'An invitation to a film',
    text: `リンさん

あした いっしょに えいがを 見ませんか。わたしは 午前中 アルバイトが ありますから、2時の えいがは ちょっと……。4時半の えいがは どうですか。4時に 駅の 前で 会いましょう。

>> 田中`,
    qs: [['田中さんは リンさんと 何時の えいがを 見たいですか。', ['4時半の えいが', '4時の えいが', '2時の えいが', '午前中の えいが'],
      'Tanaka works in the morning, so the 2:00 film is difficult (ちょっと…… is a soft “no”). He suggests the 4:30 film; 4:00 is only when they meet at the station.']],
    en: 'Lin, would you like to see a film with me tomorrow? I have my part-time job in the morning, so the two o’clock film is a bit… How about the four-thirty film? Let’s meet in front of the station at four. — Tanaka',
  },
  {
    id: 'n5-s05', kind: 'short', title: 'Kim introduces herself',
    text: `はじめまして。キムです。かんこくから 来ました。今 東京の 大学で 日本語を べんきょうして います。毎朝 7時に 起きて、8時半に 大学へ 行きます。わたしは りょうりが 好きです。土曜日と 日曜日は よく 友だちに かんこくの りょうりを 作ります。どうぞ よろしく おねがいします。`,
    qs: [['キムさんは 土曜日と 日曜日に よく 何を しますか。', ['友だちに りょうりを 作ります。', '大学で 日本語を べんきょうします。', 'かんこくへ 帰ります。', '7時に 起きて、大学へ 行きます。'],
      'The text says 土曜日と 日曜日は よく 友だちに かんこくの りょうりを 作ります. Studying at university and getting up at 7 are what she does every morning on weekdays.']],
    en: 'Nice to meet you. I’m Kim. I came from Korea. I’m now studying Japanese at a university in Tokyo. Every morning I get up at seven and go to the university at eight-thirty. I like cooking. On Saturdays and Sundays I often cook Korean food for my friends. I look forward to getting to know you.',
  },
  {
    id: 'n5-s06', kind: 'short', title: 'Please buy milk',
    text: `ジョンさんへ

すみませんが、学校の 帰りに スーパーで ぎゅうにゅうを 2本 買って ください。パンは まだ ありますから、いりません。それから、たまごも おねがいします。お金は テーブルの 上に あります。

>> ケン`,
    qs: [['ジョンさんは 何を 買いますか。', ['ぎゅうにゅうと たまご', 'ぎゅうにゅうと パン', 'パンと たまご', 'ぎゅうにゅうと パンと たまご'],
      'Milk (2 bottles) and also eggs (たまごも おねがいします). There is still bread, so it is not needed (いりません).']],
    en: 'To John. Sorry, but on your way home from school please buy two bottles of milk at the supermarket. We still have bread, so we don’t need any. And eggs too, please. The money is on the table. — Ken',
  },
  {
    id: 'n5-s07', kind: 'short', title: 'Library opening hours',
    text: `# としょかんの 時間

としょかんは 月曜日が 休みです。
火曜日から 金曜日までは、朝 9時から 夜 7時まで あいて います。
土曜日と 日曜日は、朝 10時から 午後 5時までです。`,
    qs: [['としょかんが あいて いるのは いつですか。', ['水曜日の 夜 6時', '月曜日の 朝 10時', '土曜日の 夜 6時', '日曜日の 朝 9時'],
      'Wednesday is a weekday, open 9:00–19:00, so 6 pm is fine. Monday is closed; Saturday closes at 5 pm; Sunday opens at 10, not 9.']],
    en: 'Library hours. The library is closed on Mondays. Tuesday to Friday it is open from 9 am to 7 pm. On Saturdays and Sundays it is open from 10 am to 5 pm.',
  },
  {
    id: 'n5-s08', kind: 'short', title: 'A postcard from Hokkaido',
    text: `ゆかさん、お元気ですか。
わたしは 今 北海道に います。きのうは 雪が たくさん ふりましたから、ホテルの 近くで 雪の 写真を とりました。とても さむいですが、たのしいです。あしたは 友だちと スキーを します。土曜日に 東京へ 帰ります。

>> まり`,
    qs: [['まりさんは あした 何を しますか。', ['友だちと スキーを します。', 'ホテルの 近くで 雪の 写真を とります。', '東京へ 帰ります。', 'ホテルで 休みます。'],
      'あしたは 友だちと スキーを します. The photos were yesterday (きのう), and she goes back to Tokyo on Saturday.']],
    en: 'Yuka, how are you? I’m in Hokkaido now. Yesterday it snowed a lot, so I took photos of the snow near the hotel. It’s very cold, but it’s fun. Tomorrow I’m going skiing with a friend. I’ll go back to Tokyo on Saturday. — Mari',
  },
  {
    id: 'n5-s09', kind: 'short', title: 'A phone message',
    text: `アリさん

けさ 山下さんから 電話が ありました。あしたの パーティーは 6時からでは なくて、7時からに なりました。ばしょは 同じです。山下さんの うちです。

>> トム`,
    qs: [['アリさんは あした 何時に どこへ 行きますか。', ['7時に 山下さんの うちへ 行きます。', '6時に 山下さんの うちへ 行きます。', '7時に トムさんの うちへ 行きます。', '6時に パーティーの 店へ 行きます。'],
      'The party changed from 6 to 7 (6時からでは なくて、7時からに なりました); the place is the same, Yamashita’s house.']],
    en: 'Ali. Yamashita phoned this morning. Tomorrow’s party is not from six; it is now from seven. The place is the same: Yamashita’s house. — Tom',
  },
  {
    id: 'n5-s10', kind: 'short', title: 'My room',
    text: `わたしの へやは 2かいに あります。あまり 広くないですが、まどが 大きいですから、明るいです。まどの 近くに つくえが あって、つくえの 上には パソコンと 時計が あります。ベッドは ドアの よこに あります。`,
    qs: [['この 人の へやは どんな へやですか。', ['広くないですが、明るい へやです。', '広くて、明るい へやです。', 'まどが 小さくて、くらい へやです。', '1かいに ある、明るい へやです。'],
      'あまり 広くないですが…明るいです: not very big, but bright because the window is big. The room is on the 2nd floor.']],
    en: 'My room is on the second floor. It isn’t very big, but the window is large, so it’s bright. There is a desk near the window, and on the desk are a computer and a clock. The bed is beside the door.',
  },

  // ------------------------------------------------------------------ 中文 (mid)
  {
    id: 'n5-m01', kind: 'mid', title: 'My Saturdays',
    text: `# わたしの 土曜日

わたしは 毎週 土曜日に 近くの プールへ 行きます。朝 9時に うちを 出て、10時から 11時半まで およぎます。プールの あとで、駅の 前の パンやで パンを 買って、公園で 食べます。

先週の 土曜日は、プールが 休みでした。それで、友だちの ダニエルさんと 山へ 行きました。山の 上は すずしくて、とても きれいでした。帰りに 二人で ラーメンを 食べました。また 行きたいです。`,
    qs: [
      ['この 人は いつも 土曜日に 何を しますか。', ['プールで およいで、パンを 公園で 食べます。', 'ダニエルさんと 山へ 行きます。', '駅の 前の パンやで はたらきます。', 'ダニエルさんと ラーメンを 食べます。'],
        'The first paragraph is the usual Saturday (毎週): swim, buy bread at the bakery, eat it in the park. The mountain and the ramen were only last Saturday.'],
      ['先週の 土曜日、どうして 山へ 行きましたか。', ['プールが 休みだったからです。', '山の 上が すずしいからです。', 'ダニエルさんが 行きたかったからです。', 'ラーメンを 食べたかったからです。'],
        'プールが 休みでした。それで…山へ 行きました: それで (so, because of that) links the pool being closed to the trip.'],
    ],
    en: 'My Saturdays. Every Saturday I go to the pool nearby. I leave home at nine and swim from ten to eleven-thirty. After the pool I buy bread at the bakery in front of the station and eat it in the park. Last Saturday the pool was closed. So I went to the mountains with my friend Daniel. It was cool at the top and very beautiful. On the way back the two of us ate ramen. I want to go again.',
  },
  {
    id: 'n5-m02', kind: 'mid', title: 'Trains in Japan',
    text: `わたしの 国では、電車は あまり べんりでは ありません。駅が 少なくて、電車も 1時間に 1本ぐらいです。それで、みんな 車で 会社や 学校へ 行きます。

日本に 来て、びっくりしました。東京の 電車は 2分か 3分に 1本 来ます。そして、時間に おくれません。でも、朝は 人が とても 多いです。わたしは 毎朝 7時半の 電車に のりますが、いつも せきが ありません。来月から 少し 早く うちを 出て、7時の 電車に のりたいです。`,
    qs: [
      ['この 人の 国では、どうして みんな 車で 会社や 学校へ 行きますか。', ['電車が あまり べんりでは ないからです。', '電車の 中に 人が 多いからです。', '電車が 時間に おくれるからです。', '車の ほうが 安いからです。'],
        'Trains there are not convenient: few stations, about one train an hour. それで (so) everyone drives. Crowding is about Tokyo, and price is never mentioned.'],
      ['この 人は 来月から どう したいですか。', ['7時の 電車に のりたいです。', '7時半の 電車に のりたいです。', '車で 学校へ 行きたいです。', '国へ 帰りたいです。'],
        'The 7:30 train never has a free seat, so from next month the writer wants to leave a little earlier and take the 7:00 train.'],
    ],
    en: 'In my country trains are not very convenient. There are few stations, and only about one train an hour. So everyone goes to work or school by car. When I came to Japan I was surprised. In Tokyo a train comes every two or three minutes, and they are never late. But in the morning there are a lot of people. I take the 7:30 train every morning, but there is never a seat. From next month I want to leave home a little earlier and take the 7:00 train.',
  },
  {
    id: 'n5-m03', kind: 'mid', title: 'A present for Mother',
    text: `来週の 金曜日は 母の たんじょうびです。きのう、わたしは 兄と いっしょに プレゼントを 買いに 行きました。

はじめに デパートで かばんを 見ました。いい かばんが ありましたが、高かったです。それから、花やへ 行きました。母は 花が 大好きですから、赤い 花を 買いました。

たんじょうびには、兄が ケーキを 作ります。兄は りょうりが じょうずです。わたしは カードを 書きます。`,
    qs: [
      ['二人は どうして デパートで かばんを 買いませんでしたか。', ['高かったからです。', 'いい かばんが なかったからです。', '母は かばんが きらいだからです。', '花やへ 行きたかったからです。'],
        'いい かばんが ありましたが、高かったです: there was a good bag, but it was expensive. The が (but) is the key.'],
      ['母の たんじょうびに、兄は 何を しますか。', ['ケーキを 作ります。', 'カードを 書きます。', '赤い 花を 買います。', 'かばんを あげます。'],
        'たんじょうびには、兄が ケーキを 作ります. The writer (わたし) is the one who writes the card.'],
    ],
    en: 'Next Friday is my mother’s birthday. Yesterday I went with my older brother to buy a present. First we looked at bags in a department store. There was a nice bag, but it was expensive. Then we went to a flower shop. Mother loves flowers, so we bought red flowers. On her birthday my brother will make a cake. He is good at cooking. I will write a card.',
  },
  {
    id: 'n5-m04', kind: 'mid', title: 'Learning kanji',
    text: `わたしは 4月から 日本語学校で べんきょうして います。クラスは 月曜日から 金曜日まで、9時から 12時半までです。午後は 学校の としょしつで しゅくだいを します。

はじめは かんじが とても むずかしかったです。でも、先生が「毎日 五つ おぼえましょう」と 言いました。それで、毎晩 ねる 前に、新しい かんじを 五つ ノートに 書きます。今は 200ぐらい わかります。`,
    qs: [
      ['この 人は 午後 何を しますか。', ['としょしつで しゅくだいを します。', '日本語の クラスに 出ます。', '先生と かんじを べんきょうします。', 'うちで ねます。'],
        '午後は 学校の としょしつで しゅくだいを します. Classes are in the morning, 9:00–12:30.'],
      ['この 人は 毎晩 何を しますか。', ['ねる 前に、かんじを 五つ 書きます。', 'ねる 前に、かんじを 200 書きます。', '先生に かんじを 五つ ききます。', 'としょしつで かんじの 本を 読みます。'],
        'The teacher said to learn five a day, so every night before bed (毎晩 ねる 前に) the writer writes five new kanji in a notebook. 200 is how many they know now.'],
    ],
    en: 'I have been studying at a Japanese language school since April. Classes are Monday to Friday, from nine to twelve-thirty. In the afternoon I do my homework in the school library. At first kanji were very hard. But my teacher said, “Let’s learn five every day.” So every night before bed I write five new kanji in my notebook. Now I know about two hundred.',
  },
  {
    id: 'n5-m05', kind: 'mid', title: 'A thank-you letter',
    text: `さとうさん

先週は ありがとう ございました。さとうさんの うちで 食べた すきやきは とても おいしかったです。わたしの 国には すきやきが ありませんから、はじめて 食べました。

日曜日に 行った おてらも よかったです。人が 少なくて、しずかでした。わたしは おてらの 前で 写真を たくさん とりました。来週 その 写真を 持って 行きます。いっしょに 見ましょう。

>> マイク`,
    qs: [
      ['マイクさんは すきやきを いつ はじめて 食べましたか。', ['先週、さとうさんの うちで', '日曜日に、おてらの 前で', '国で、かぞくと', '来週、さとうさんと'],
        'The sukiyaki he ate at Sato’s house last week (先週…さとうさんの うちで 食べた すきやき) was his first, because there is no sukiyaki in his country.'],
      ['マイクさんは 来週 何を しますか。', ['さとうさんに 写真を 見せます。', 'おてらへ 写真を とりに 行きます。', 'さとうさんと すきやきを 作ります。', '国へ 帰ります。'],
        '来週 その 写真を 持って 行きます。いっしょに 見ましょう: he will bring the temple photos and look at them with Sato.'],
    ],
    en: 'Dear Sato, Thank you for last week. The sukiyaki I ate at your house was delicious. There is no sukiyaki in my country, so it was my first time. The temple we went to on Sunday was good too. There were few people and it was quiet. I took a lot of photos in front of the temple. I’ll bring them next week. Let’s look at them together. — Mike',
  },

  // ------------------------------------------------------------------ 情報検索 (info)
  {
    id: 'n5-i01', kind: 'info', title: 'Cooking classes',
    text: `# りょうり教室の おしらせ

|* クラス | {日|ひ} | 時間 | りょうり | お金 |
| A | 6月3日（土） | 10:00～12:00 | すし | 1,500円 |
| B | 6月4日（日） | 14:00～16:00 | てんぷら | 1,200円 |
| C | 6月10日（土） | 14:00～16:00 | カレー | 800円 |
| D | 6月11日（日） | 10:00～12:00 | ラーメン | 1,000円 |

- 電話で 名前を 言って ください。`,
    qs: [['アンさんは 土曜日か 日曜日の 午後に りょうりを ならいたいです。お金は 1,000円までです。どの クラスが いいですか。', ['C', 'A', 'B', 'D'],
      'Afternoon classes are B and C. B costs 1,200 yen, over the 1,000-yen limit, so only C (Saturday 14:00, curry, 800 yen) fits. D is cheap enough but in the morning.']],
    en: 'Cooking class notice. A: Sat 3 June, 10–12, sushi, 1,500 yen. B: Sun 4 June, 14–16, tempura, 1,200 yen. C: Sat 10 June, 14–16, curry, 800 yen. D: Sun 11 June, 10–12, ramen, 1,000 yen. Please phone and give your name.',
  },
  {
    id: 'n5-i02', kind: 'info', title: 'Bus times to the station',
    text: `# 「みなみ公園前」から 駅までの バス

|* | 月～金 | 土・日 |
| 7時 | 10分　30分　50分 | 30分 |
| 8時 | 10分　30分　50分 | 00分　30分 |
| 9時 | 20分　50分 | 00分　30分 |

- 駅まで 15分 かかります。`,
    qs: [['リーさんは 土曜日、9時に 駅で 友だちに 会います。9時までに 駅に つきたいです。いちばん おそい バスは 何時ですか。', ['8時30分', '8時50分', '9時', '8時'],
      'On Saturday the buses are 8:00, 8:30, 9:00… The ride takes 15 minutes, so 8:30 arrives 8:45 and 9:00 arrives 9:15 (too late). 8:50 runs only Monday–Friday. 8:00 also arrives in time, but it is not the latest.']],
    en: 'Buses from Minami Park to the station. Mon–Fri: 7:10, 7:30, 7:50, 8:10, 8:30, 8:50, 9:20, 9:50. Sat–Sun: 7:30, 8:00, 8:30, 9:00, 9:30. It takes 15 minutes to the station.',
  },
  {
    id: 'n5-i03', kind: 'info', title: 'This week’s supermarket deals',
    text: `# やまだスーパー　今週の 安い もの

|* {日|ひ} | 安い もの |
| 月・火 | たまご　10こ　180円 |
| 水・木 | ぎゅうにゅう　1本　150円 |
| 金 | パン　ぜんぶ　100円 |
| 土・日 | りんご　3こ　200円 |

- 毎日 午後 6時から、さかなが 半分の ねだんに なります。`,
    qs: [['キムさんは 金曜日の 夜 7時に スーパーへ 行きます。何が 安いですか。', ['パンと さかな', 'パンと たまご', 'さかなだけ', 'りんごと さかな'],
      'Friday’s deal is bread (all 100 yen), and every day from 6 pm fish is half price, so at 7 pm on Friday both are cheap. Eggs are Mon–Tue and apples Sat–Sun.']],
    en: 'Yamada Supermarket: this week’s deals. Mon–Tue: 10 eggs 180 yen. Wed–Thu: milk 150 yen a bottle. Fri: all bread 100 yen. Sat–Sun: 3 apples 200 yen. Every day from 6 pm, fish is half price.',
  },
  {
    id: 'n5-i04', kind: 'info', title: 'A language school week',
    text: `# 日本語学校　1週間の よてい

|* | 午前（9:00～12:00） | 午後（1:00～3:00） |
| 月 | ぶんぽう | かんじ |
| 火 | かいわ | ― |
| 水 | ぶんぽう | としょしつで しゅくだい |
| 木 | かいわ | かんじの テスト |
| 金 | ぶんぽう | ― |

- 「―」の 日の 午後は、じゅぎょうが ありません。`,
    qs: [['かんじの テストの 前の 日、午後は 何を しますか。', ['としょしつで しゅくだいを します。', 'かんじの じゅぎょうに 出ます。', 'かいわの じゅぎょうに 出ます。', 'じゅぎょうは ありません。'],
      'The kanji test is Thursday afternoon, so the day before is Wednesday, whose afternoon is homework in the library. Kanji class is Monday; “no class” is Tuesday and Friday.']],
    en: 'Japanese school weekly schedule. Mornings 9–12, afternoons 1–3. Mon: grammar / kanji. Tue: conversation / –. Wed: grammar / homework in the library. Thu: conversation / kanji test. Fri: grammar / –. On days marked “–” there is no class in the afternoon.',
  },
  {
    id: 'n5-i05', kind: 'info', title: 'Rubbish days',
    text: `# ごみを 出す 日

|* ごみ | 出す 日 |
| もえる ごみ（かみ、生ごみ など） | 月曜日と 木曜日 |
| ペットボトル、びん | 水曜日 |
| ふるい 新聞、ざっし | 土曜日 |

- 朝 8時までに 出して ください。
- 夜は 出さないで ください。`,
    qs: [['アリさんは ふるい 新聞と ペットボトルを 出したいです。いつ 出しますか。', ['ペットボトルは 水曜日の 朝、新聞は 土曜日の 朝', 'ペットボトルも 新聞も 水曜日の 朝', 'ペットボトルは 月曜日の 朝、新聞は 木曜日の 朝', 'ペットボトルは 水曜日の 夜、新聞は 土曜日の 夜'],
      'Plastic bottles go out on Wednesday and old newspapers on Saturday, both by 8 am; the notice says not to put rubbish out at night.']],
    en: 'Rubbish days. Burnable rubbish (paper, food waste, etc.): Monday and Thursday. Plastic bottles and glass bottles: Wednesday. Old newspapers and magazines: Saturday. Put rubbish out by 8 am. Please don’t put it out at night.',
  },
];
