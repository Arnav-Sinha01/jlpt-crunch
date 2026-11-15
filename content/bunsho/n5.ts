import type { BunshoSrc } from './_schema';

// N5 文章の文法. Like the real paper, N5 text is spaced between phrases and uses kana where the kanji is above N5.
export const items: BunshoSrc[] = [
  {
    id: 'n5-b01', title: 'わたしの 町',
    text: `# わたしの 町
>> マリア・ロペス

わたしは スペインの 小さい 町から 来ました。わたしの 町には 大きい 店が ありません。__1__、きれいな 山と 川が あります。
夏は 毎日 川で およぎました。冬は 雪が たくさん ふります。__2__ 時、友だちと 山で スキーを します。
日本に 来てから、まだ {一|いっ}かいも 町に 帰って __3__。来年の 夏、家族に 会いに __4__。`,
    qs: [
      [['でも', 'だから', 'それから', 'では'], 'conj', 'No big shops, BUT beautiful mountains and rivers: a contrast, so でも. だから (so) would need a result, and それから (and then) is for the next action in time.'],
      [['その', 'この', 'どの', 'あれ'], 'demo', 'その 時 = at that time, pointing back to winter when it snows. どの is a question word, and あれ can’t come before a noun.'],
      [['いません', 'いました', 'ください', 'みます'], 'form', 'まだ…ていません = not yet. With まだ and 一かいも (not even once) the sentence must be negative, so 帰って いません.'],
      [['帰りたいです', '帰りました', '帰って いました', '帰りませんでした'], 'end', '来年の 夏 (next summer) is the future, so only the wish 帰りたいです fits. The other three are past.'],
    ],
    en: 'My town. — Maria Lopez. I come from a small town in Spain. There are no big shops in my town. But there are beautiful mountains and a river. In summer I swam in the river every day. In winter it snows a lot. At that time I ski in the mountains with friends. Since coming to Japan I haven’t been back to my town even once. Next summer I want to go home to see my family.',
  },
  {
    id: 'n5-b02', title: 'すきな 食べもの',
    text: `# すきな 食べもの

（1）アンナ・コワルスキ
わたしは すしが すきです。国では 魚を あまり 食べません__1__、日本に 来て はじめて すしを 食べました。とても おいしかったです。今は 一週間__2__ {一|いっ}かい すしやへ 行きます。

（2）トム・ベイカー
わたしは ラーメンが すきです。学校の 近くに 安くて おいしい ラーメンやが あります。きのうも 友だちと __3__。でも、きのうは 店の 前に 人が たくさん いました。わたしたちは 30分 __4__。`,
    qs: [
      [['から', 'まで', 'や', 'と'], 'particle', 'から gives the reason: they don’t eat much fish at home, so she first ate sushi in Japan. まで (until), や and と (and) don’t join two sentences like this.'],
      [['に', 'で', 'を', 'が'], 'particle', 'Frequency: 一週間に 一かい = once a week. Time span + に + number of times.'],
      [['行きました', '行きます', '行きたいです', '行って ください'], 'end', 'きのうも (yesterday too) is past, so 行きました.'],
      [['まちました', 'まって いません', 'まちませんか', 'まちましょう'], 'end', 'A diary of what happened: there were many people, so we waited 30 minutes, まちました. まちませんか and まちましょう are invitations, not reports.'],
    ],
    en: 'Food I like. (1) Anna Kowalski: I like sushi. In my country we don’t eat much fish, so I ate sushi for the first time when I came to Japan. It was very good. Now I go to a sushi restaurant once a week. (2) Tom Baker: I like ramen. Near the school there is a cheap, tasty ramen shop. Yesterday I went with a friend again. But yesterday there were lots of people in front of the shop. We waited 30 minutes.',
  },
  {
    id: 'n5-b03', title: 'わたしの 日曜日',
    text: `# わたしの 日曜日
>> ワン・リ

日曜日は いつも 朝 おそく おきます。__1__、先週の 日曜日は 7時に おきました。友だちと 海へ 行きましたから。
海までは 電車で 2時間 かかりました。海は とても きれいでした。わたしたちは 海で およいだり、すなの 上で ねたり __2__。
昼ごはんは 海の 近くの 店で 食べました。魚が とても おいしかったです。__3__ 店は 駅から 遠いですが、人が たくさん いました。
夜 うちに 帰ってから、すぐ __4__。とても つかれましたから。`,
    qs: [
      [['でも', 'それから', 'だから', 'そして'], 'conj', 'Usually he gets up late, BUT last Sunday at 7: a contrast, でも. そして / それから just add the next thing.'],
      [['しました', 'いました', 'ありました', 'なりました'], 'form', 'The pattern is ～たり ～たり する: およいだり ねたり しました (swam, lay on the sand and so on).'],
      [['その', 'それ', 'あの', 'どの'], 'demo', 'その 店 = the shop just mentioned. それ can’t go before a noun. あの is for something the reader also knows, and the reader doesn’t know this shop.'],
      [['ねました', 'ねませんでした', 'ねて います', 'ねましょう'], 'end', 'He was very tired (つかれましたから), so he went to bed right away: ねました.'],
    ],
    en: 'My Sunday. — Wang Li. On Sundays I always get up late. But last Sunday I got up at 7, because I went to the sea with a friend. It took two hours by train to the sea. The sea was very beautiful. We swam in the sea and lay on the sand. We ate lunch at a restaurant near the sea. The fish was delicious. That restaurant is far from the station, but there were lots of people. After I got home at night, I went to bed right away, because I was very tired.',
  },
  {
    id: 'n5-b04', title: 'わたしの へや',
    text: `# わたしの へや
>> ジョン・スミス

わたしの へやは アパートの 3かいに あります。へやは あまり 広くないです。__1__、まどが 大きくて、明るいです。
まどの 近くに つくえが あります。わたしは 毎ばん その つくえで 日本語を __2__。
つくえの 上には 家族の しゃしんが あります。しゃしんを 見ると、家族に 会いたく __3__。
来月、母が 日本へ 来ます。母に わたしの へやを 見せたいです。__4__、今週は へやを きれいに します。`,
    qs: [
      [['でも', 'それに', 'だから', 'それから'], 'conj', 'Not very big, BUT the window is big and bright: a contrast, でも. それに adds a point in the same direction (and also).'],
      [['べんきょうします', 'べんきょうしませんか', 'べんきょうしたいですか', 'べんきょうして ください'], 'end', '毎ばん (every night) + a plain statement about his habit: べんきょうします. The others are an invitation, a question and a request.'],
      [['なります', 'します', 'あります', 'です'], 'form', 'い-adjective → ～く なります: 会いたく なります = I start to want to see them.'],
      [['だから', 'でも', 'それでは', 'まだ'], 'conj', 'Mum is coming and he wants to show her the room, SO he will clean it this week: だから.'],
    ],
    en: 'My room. — John Smith. My room is on the third floor of an apartment building. It isn’t very big. But the window is big, and it’s bright. There is a desk near the window. Every night I study Japanese at that desk. On the desk there is a photo of my family. When I look at it, I start to miss them. Next month my mother is coming to Japan. I want to show her my room. So this week I’ll clean it up.',
  },
  {
    id: 'n5-b05', title: 'すきな きせつ',
    text: `# すきな きせつ
>> キム・ミンジ

わたしは 春が いちばん すきです。春は あたたかくて、花が たくさん さきます。
日本の 春は さくらが 有名です。わたしは 去年、はじめて さくらを 見ました。友だち__1__ 公園へ 行って、さくらの 下で おべんとうを 食べました。
さくらは __2__、少し ピンクでした。とても きれいでした。
ことしも さくらを 見に 行きたいです。友だちは 国へ 帰りました__3__、ことしは 一人で __4__。`,
    qs: [
      [['と', 'を', 'が', 'に'], 'particle', 'Who she went with: 友だちと = with a friend.'],
      [['白くて', '白いで', '白で', '白いくて'], 'form', 'Joining an い-adjective to the next phrase: 白い → 白くて. 白いで and 白いくて don’t exist.'],
      [['から', 'まで', 'より', 'へ'], 'particle', 'The friend went home, SO this year she will go alone: から gives the reason.'],
      [['行きます', '行きました', '行きませんでした', '行って いました'], 'end', 'ことしも 見に 行きたい… she is talking about her plan, so the future 行きます.'],
    ],
    en: 'My favourite season. — Kim Minji. I like spring best. Spring is warm and lots of flowers bloom. Spring in Japan is famous for cherry blossoms. Last year I saw cherry blossoms for the first time. I went to the park with a friend and ate a packed lunch under the trees. The blossoms were white and a little pink. They were very beautiful. I want to go and see them this year too. My friend has gone back to her country, so this year I’ll go alone.',
  },
  {
    id: 'n5-b06', title: '日本語の べんきょう',
    text: `# 日本語の べんきょう
>> アリ・ハサン

わたしは 半年前__1__ 日本語を べんきょうして います。毎日 学校で 4時間 べんきょうします。
ひらがなと かたかなは __2__ 書けます。でも、かんじは まだ むずかしいです。かんじは たくさん ありますから、毎日 10こ__3__ おぼえます。
先生は「かんじの 本を 毎日 読んで ください」と 言いました。きのう 本やで やさしい かんじの 本を __4__。きょうから 読みます。`,
    qs: [
      [['から', 'まで', 'で', 'に'], 'particle', 'He started half a year ago and is still studying (～て います): 半年前から = since half a year ago. まで would mean until.'],
      [['もう', 'まだ', 'あまり', 'ぜんぜん'], 'adverb', 'もう 書けます = can already write them. The next sentence contrasts: でも、かんじは まだ むずかしい. あまり and ぜんぜん need a negative verb.'],
      [['ずつ', 'で', 'を', 'へ'], 'particle', 'Number + ずつ = that many each time: 10こずつ = ten a day.'],
      [['買いました', '買います', '買いたいです', '買って ください'], 'end', 'きのう (yesterday) is past: 買いました. He starts reading it today.'],
    ],
    en: 'Studying Japanese. — Ali Hassan. I have been studying Japanese since half a year ago. Every day I study for four hours at school. I can already write hiragana and katakana. But kanji are still difficult. There are a lot of kanji, so I learn ten each day. My teacher said, “Read a kanji book every day.” Yesterday I bought an easy kanji book at a bookshop. I’ll start reading it today.',
  },
  {
    id: 'n5-b07', title: 'わたしの 家族',
    text: `# わたしの 家族
>> サラ・ブラウン

わたしの 家族は 4人です。父と 母と 兄と わたしです。
父は ぎんこうで はたらいて います。毎朝 7時に 家を 出ます。母は りょうり__1__ とても じょうずです。母の 作る ケーキは とても おいしいです。
兄は 大学生です。兄は スポーツが すきで、__2__ サッカーを して います。
わたしは 今 日本に いますから、家族に 会えません。__3__、毎週 日曜日に 電話で 話します。家族の こえを 聞くと、げんきに __4__。`,
    qs: [
      [['が', 'を', 'に', 'で'], 'particle', 'じょうず (good at) takes が for the skill: りょうりが じょうずです.'],
      [['よく', 'あまり', 'ぜんぜん', 'まだ'], 'adverb', 'He likes sports, so he OFTEN plays football: よく. あまり and ぜんぜん need a negative verb.'],
      [['でも', 'だから', 'それから', 'そして'], 'conj', 'She can’t see her family, BUT they talk on the phone every Sunday: でも.'],
      [['なります', 'します', 'あります', 'いきます'], 'form', 'な-adjective → ～に なります: げんきに なります = I cheer up.'],
    ],
    en: 'My family. — Sarah Brown. There are four of us: my father, mother, older brother and me. My father works at a bank. He leaves home at 7 every morning. My mother is very good at cooking. The cakes she makes are really delicious. My brother is a university student. He likes sport and often plays football. I am in Japan now, so I can’t see my family. But we talk on the phone every Sunday. When I hear their voices, I cheer up.',
  },
  {
    id: 'n5-b08', title: 'たんじょうび',
    text: `# たんじょうび
>> マイ・グエン

先週の 土曜日は わたしの たんじょうびでした。クラスの 友だちが わたしの アパートに 来て、パーティーを しました。
友だちは わたし__1__ きれいな 花と 大きい ケーキを くれました。とても うれしかったです。
わたしたちは ケーキを 食べたり、歌を __2__ しました。__3__、みんなで しゃしんを とりました。
パーティーは 夜 10時に おわりました。とても たのしい たんじょうびでした。らいねんの たんじょうびも みんなと パーティーを __4__。`,
    qs: [
      [['に', 'を', 'で', 'が'], 'particle', 'The receiver of くれました takes に: わたしに くれました.'],
      [['歌ったり', '歌って', '歌う', '歌いました'], 'form', 'The first verb is 食べたり, so the second must be ～たり too: 食べたり 歌ったり しました.'],
      [['それから', 'でも', 'だから', 'まだ'], 'conj', 'The next event in time: after the cake and songs, THEN we took photos. でも would need a contrast.'],
      [['したいです', 'しました', 'して いました', 'しませんでした'], 'end', 'らいねん (next year) is the future, so only the wish したいです fits.'],
    ],
    en: 'My birthday. — Mai Nguyen. Last Saturday was my birthday. My classmates came to my apartment and we had a party. My friends gave me beautiful flowers and a big cake. I was very happy. We ate cake and sang songs. Then we all took photos together. The party finished at 10 at night. It was a really fun birthday. Next year I want to have a party with everyone again.',
  },
  {
    id: 'n5-b09', title: 'わたしの すきな 店',
    text: `# わたしの すきな 店
>> ルイス・ガルシア

学校の 近くに 小さい きっさてんが あります。わたしは この 店が とても すきです。
店の 中は しずかで、いつも きれいな 音楽が 聞こえます。__1__、コーヒーが とても おいしいです。
わたしは 毎日 学校が おわって__2__、店で 1時間ぐらい しゅくだいを します。
店の 人は とても しんせつです。きのう、わたしが かさを __3__ 来ましたから、店の 人が かさを かして くれました。
あした、その かさを かえしに __4__。`,
    qs: [
      [['そして', 'でも', 'だから', 'じゃあ'], 'conj', 'Another good point added to the first (quiet, nice music, AND good coffee): そして. でも would need a contrast.'],
      [['から', 'まで', 'より', 'ので'], 'particle', '～て から = after doing: after school finishes, he does homework at the shop.'],
      [['もたないで', 'もって', 'もちますから', 'もちたいで'], 'form', '～ないで 来る = come without doing: he came without an umbrella, so the staff lent him one. With もって the lending makes no sense.'],
      [['行きます', '行きました', '行って いません', '行きませんか'], 'end', 'あした (tomorrow) is the future: 行きます. 行きませんか is an invitation.'],
    ],
    en: 'My favourite shop. — Luis Garcia. Near the school there is a small coffee shop. I like this shop a lot. It’s quiet inside, and you can always hear nice music. And the coffee is really good. Every day after school I do my homework there for about an hour. The staff are very kind. Yesterday I came without an umbrella, so they lent me one. Tomorrow I’ll go and return it.',
  },
  {
    id: 'n5-b10', title: 'きょうとへの りょこう',
    text: `# きょうとへの りょこう
>> エマ・ミラー

先月、友だちと 二人で きょうとへ 行きました。きょうとは 古い おてらが たくさん ある 町です。
わたしたちは しんかんせんで 行きました。東京から きょうとまで 2時間半ぐらい __1__。
きょうとでは おてらを 三つ 見ました。どれも __2__ きれいでした。でも、人が とても 多かったです。
夜は ゆうめいな レストランで 晩ごはんを 食べました。その レストランは 友だちの お兄さん__3__ おしえて くれました。
きょうとは とても すばらしい 町でした。__4__ いつか 行きたいです。`,
    qs: [
      [['かかりました', 'ありました', 'しました', 'なりました'], 'form', 'Time taken for a journey: 2時間半ぐらい かかりました.'],
      [['とても', 'あまり', 'ぜんぜん', 'もう'], 'adverb', 'A positive adjective (きれいでした) takes とても. あまり and ぜんぜん need a negative.'],
      [['が', 'を', 'で', 'へ'], 'particle', 'Who did the kind act with くれました is marked が: お兄さんが おしえて くれました.'],
      [['また', 'もう', 'まだ', 'よく'], 'adverb', 'また = again: she wants to go back one day. もう いつか and まだ いつか don’t make sense.'],
    ],
    en: 'A trip to Kyoto. — Emma Miller. Last month I went to Kyoto with a friend. Kyoto is a city with many old temples. We went by shinkansen. It took about two and a half hours from Tokyo to Kyoto. In Kyoto we saw three temples. All of them were very beautiful. But there were a lot of people. At night we had dinner at a famous restaurant. My friend’s brother told us about that restaurant. Kyoto was a wonderful city. I want to go again some day.',
  },
];
