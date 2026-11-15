import type { BunshoSrc } from './_schema';

// N4 文章の文法. Spaced between phrases like the real paper.
export const items: BunshoSrc[] = [
  {
    id: 'n4-b01', title: '日本の 電車',
    text: `# 日本の 電車
>> チャン・ウェイ

日本に 来て、いちばん おどろいたのは 電車です。日本の 電車は 時間に とても 正確です。わたしの 国では、電車が 10分ぐらい おくれるのは ふつうです。__1__、日本では 1分 おくれただけで、駅の アナウンスで あやまります。はじめて その アナウンスを 聞いた とき、わたしは とても びっくりしました。
それに、朝の 電車は とても こんで います。はじめは 人が 多すぎて、なかなか 乗る ことが __2__。でも、今は もう なれました。
日本の 電車は 便利ですが、人が 多い 時間は 大変です。__3__、わたしは 毎朝 早く 家を 出て、すいて いる 電車に 乗る __4__。`,
    qs: [
      [['しかし', 'それで', 'それに', 'だから'], 'conj', 'Two opposite facts: at home a 10-minute delay is normal, BUT in Japan they apologise for one minute. しかし. それで / だから would need a result, それに adds a similar point.'],
      [['できませんでした', 'できました', 'できます', 'できて います'], 'end', 'はじめは (at first) + 人が 多すぎて (too many people) → he couldn’t get on: past negative. The next sentence, でも、今は もう なれました, confirms it.'],
      [['それで', 'ところが', 'それに', 'けれども'], 'conj', 'Crowded hours are hard, SO he leaves early: それで gives the result. ところが and けれども are contrasts.'],
      [['ように して います', 'ところです', 'はずです', 'そうです'], 'end', '～ように して いる = make a habit of doing. 毎朝 shows a habit. 乗る ところです = about to get on; はずです = should be; そうです = I hear.'],
    ],
    en: 'Japanese trains. — Zhang Wei. What surprised me most when I came to Japan was the trains. Japanese trains are very punctual. In my country it is normal for a train to be about ten minutes late. But in Japan, if a train is just one minute late, they apologise in a station announcement. The first time I heard it I was really surprised. Also, morning trains are very crowded. At first there were so many people that I couldn’t get on. But I’m used to it now. Japanese trains are convenient, but rush hour is hard. So every morning I make a point of leaving home early and taking an empty train.',
  },
  {
    id: 'n4-b02', title: 'はじめての アルバイト',
    text: `# はじめての アルバイト
>> ナタリー・デュボワ

わたしは 先月から 駅の 近くの パン屋で アルバイトを して います。はじめは 日本語が よく わからなくて、お客さんの 話が 聞き取れませんでした。
__1__ とき、店長が ゆっくり 話して、仕事を 一つずつ 教えて __2__。店長の おかげで、今は 一人で レジの 仕事が できるように なりました。
先週、ある お客さんに「日本語が 上手ですね」と 言われました。とても うれしかったです。
来月からは、パンを 作る 仕事も __3__ ことに なりました。少し 心配ですが、がんばりたいと __4__。`,
    qs: [
      [['そんな', 'どんな', 'あんな', 'そう'], 'demo', 'そんな とき = at times like that, pointing back to the situation just described (not understanding customers). あんな is for something the reader also remembers; そう can’t go before a noun.'],
      [['くれました', 'もらいました', 'あげました', 'やりました'], 'give', 'The manager is the subject (店長が) and did it for her: 教えて くれました. もらいました would need 店長に.'],
      [['させて もらう', 'させる', 'して もらう', 'して あげる'], 'give', '～させて もらう = be allowed to do: she will get to do the baking too. させる would mean making someone else do it; して もらう, having someone else do it.'],
      [['思って います', '思われて います', '思わせて います', '思って あげます'], 'voice', 'Her own feeling: がんばりたいと 思って います. The passive and causative change who is thinking.'],
    ],
    en: 'My first part-time job. — Nathalie Dubois. Since last month I’ve been working part-time at a bakery near the station. At first I didn’t understand Japanese well and couldn’t catch what customers said. At times like that, the manager spoke slowly and taught me the work one thing at a time. Thanks to her, I can now do the till on my own. Last week a customer told me, “Your Japanese is good.” I was very happy. From next month I’m going to be allowed to make bread too. I’m a little nervous, but I want to do my best.',
  },
  {
    id: 'n4-b03', title: 'ふるさとの お祭り',
    text: `# ふるさとの お祭り
>> ホセ・ロドリゲス

わたしの ふるさとでは、毎年 8月に 大きな お祭りが あります。お祭りの 日は、町の 人が みんな 道に 出て、夜 おそく__1__ おどります。
今年の 夏は、その お祭りに 日本人の 友だちを つれて 行く ことに しました。友だちは「外国の お祭りに 行くのは はじめてだ」と 言って、とても 楽しみに して います。
お祭りでは、いろいろな 食べ物を 売る 店が 出ます。わたしが いちばん 好きなのは、とうもろこしを やいた ものです。友だちにも ぜひ __2__ と 思います。
ただ、8月の ふるさとは とても あついです。友だちは あついのが にがてなので、それ__3__ 心配です。
でも、きっと 楽しい 旅行に __4__。`,
    qs: [
      [['まで', 'までに', 'から', 'ごろ'], 'particle', 'They dance continuously until late at night: まで (until, for a continuing action). までに is a deadline (by), used with a one-off action.'],
      [['食べて もらいたい', '食べて あげたい', '食べさせられたい', '食べられたい'], 'give', 'He wants his friend to eat it: 友だちに 食べて もらいたい. 食べて あげたい would mean he eats it for the friend.'],
      [['だけが', 'しか', 'ほど', 'より'], 'particle', 'それだけが 心配です = that is my only worry. しか needs a negative verb (それしか 心配じゃない).'],
      [['なると 思います', 'なろうと 思います', 'なっても いいです', 'なるそうです'], 'end', 'きっと + a guess about the future: なると 思います. なろうと 思う is a decision you make yourself (a trip can’t decide); なるそうです is hearsay.'],
    ],
    en: 'The festival in my hometown. — José Rodríguez. In my hometown there is a big festival every August. On the festival day everyone in town comes out into the streets and dances until late at night. This summer I’ve decided to take a Japanese friend to the festival. My friend said, “It’s my first time at a festival abroad,” and is really looking forward to it. At the festival there are stalls selling all kinds of food. My favourite is grilled corn. I want my friend to try it too. But my hometown is very hot in August. My friend doesn’t cope well with heat, so that is my only worry. Still, I think it will be a fun trip.',
  },
  {
    id: 'n4-b04', title: 'ルームメイト',
    text: `# ルームメイト
>> アナ・シルバ

わたしは 今、日本人の 学生と いっしょに 住んで います。ルームメイトの ゆかさんは とても 親切な 人です。
わたしが 日本に 来た ばかりの とき、ゆかさんは 市役所や 銀行へ いっしょに 行って __1__。一人だったら、きっと 何も できなかったと 思います。
ゆかさんは 料理が 上手で、毎晩 わたしに おいしい 料理を 作って くれます。__2__、わたしは 料理が ぜんぜん できません。__3__、週末は わたしが 部屋の そうじを する ことに しました。
来月、ゆかさんの たんじょうびが あります。わたしは ゆかさんに 国の 料理を 作って __4__ と 思って います。`,
    qs: [
      [['くれました', 'もらいました', 'あげました', 'さしあげました'], 'give', 'Yuka (ゆかさんは) did it for the writer: 行って くれました. あげました would be the writer doing something for someone.'],
      [['ところが', 'それに', 'だから', 'そこで'], 'conj', 'Yuka is a great cook, BUT the writer can’t cook at all: ところが. それに would add a similar fact.'],
      [['それで', 'それに', 'ところが', 'それとも'], 'conj', 'Because she can’t cook, she does the cleaning instead: それで (so / that’s why). それとも (or) is for questions.'],
      [['あげたい', 'くれたい', 'もらいたい', 'ほしい'], 'give', 'The writer will cook for Yuka: 作って あげたい. ～て くれたい doesn’t exist, and 作って もらいたい would mean Yuka cooks again.'],
    ],
    en: 'My roommate. — Ana Silva. I live with a Japanese student. My roommate Yuka is a very kind person. When I had just arrived in Japan, she went with me to the city office and the bank. On my own, I’m sure I couldn’t have done anything. Yuka is a good cook and makes me delicious food every night. But I can’t cook at all. So I’ve decided to clean our flat at weekends. Next month is Yuka’s birthday. I’m thinking of cooking her a dish from my country.',
  },
  {
    id: 'n4-b05', title: 'ごみの 出し方',
    text: `# ごみの 出し方
>> マイケル・ジョンソン

日本に 来て、ごみの 出し方が むずかしいと 思いました。わたしの 国では、ごみを 全部 いっしょに 出します。__1__、日本では、もえる ごみ、もえない ごみ、プラスチックなどに 分けなければ なりません。
はじめの ころ、わたしは ルールを よく 知らなかったので、ごみを まちがえて 出して __2__。次の {日|ひ}、となりの 人に「これは 今日の ごみでは ありませんよ」と 言われました。
その あと、市役所で もらった ごみの カレンダーを 冷蔵庫に はりました。今は カレンダーを 見て、正しく 出す __3__。
少し 大変ですが、ごみを 分けると、町が きれいに なるし、地球にも いいです。__4__ 考えると、日本の ルールは いい ルールだと 思います。`,
    qs: [
      [['しかし', 'だから', 'それに', 'すると'], 'conj', 'At home everything goes out together, BUT in Japan you must sort it: しかし.'],
      [['しまいました', 'おきました', 'みました', 'ありました'], 'form', '～て しまう = did it by mistake, with regret: まちがえて 出して しまいました. ～て おく is doing something in advance on purpose.'],
      [['ことが できます', 'ことが あります', 'はずが ありません', 'ところでした'], 'end', 'Now, with the calendar, he CAN put it out correctly: 出す ことが できます. ことが ある = sometimes; はずが ない = can’t possibly.'],
      [['そう', 'どう', 'ああ', 'そんな'], 'demo', 'そう 考えると = thinking about it that way, pointing back to the reasons just given. そんな needs a noun after it.'],
    ],
    en: 'Putting out rubbish. — Michael Johnson. When I came to Japan I found putting out rubbish difficult. In my country we put out all rubbish together. But in Japan you have to sort it into burnable, non-burnable, plastic and so on. At first I didn’t know the rules well, so I put my rubbish out wrong. The next day my neighbour told me, “This isn’t today’s rubbish.” After that I stuck the rubbish calendar I got from the city office on my fridge. Now I can put it out correctly by checking the calendar. It’s a bit of work, but sorting rubbish keeps the town clean and is good for the planet. Thinking of it that way, I think Japan’s rules are good rules.',
  },
  {
    id: 'n4-b06', title: 'ねこの ミミ',
    text: `# ねこの ミミ
>> リサ・ワン

わたしは 一人で アパートに 住んで います。去年、友だちから 小さい ねこを もらいました。名前は ミミです。
ミミが 来るまでは、仕事から 帰っても、部屋は いつも しずかで、少し さびしかったです。でも、今は ドアを 開けると、ミミが 走って __1__。
ミミは いたずらが 大好きです。先週は、わたしが 出かけて いる 間に、テーブルの 上の 花びんを __2__。
__3__ ミミですが、わたしが 病気で ねて いた 日は、ずっと そばに いて くれました。ミミは わたしの 大切な 家族です。これからも ミミを 大事に __4__ と 思います。`,
    qs: [
      [['きます', 'いきます', 'みます', 'おきます'], 'form', '走って くる = come running (towards the speaker). 走って いく would be running away from her.'],
      [['わって しまいました', 'わられて しまいました', 'わらせて しまいました', 'われて しまいました'], 'voice', 'ミミは is the subject and 花びんを is the object, so a transitive active verb: わる → わって しまいました. われる is intransitive and can’t take を.'],
      [['そんな', 'どんな', 'あんな', 'こんなに'], 'demo', 'そんな ミミ = Mimi, who (as just described) is so mischievous. こんなに needs an adjective or verb after it.'],
      [['したい', 'されたい', 'させたい', 'なりたい'], 'voice', 'She will take good care of Mimi: ミミを 大事に したい. The passive and causative change who does it.'],
    ],
    en: 'Mimi the cat. — Lisa Wang. I live alone in an apartment. Last year a friend gave me a little cat. Her name is Mimi. Before Mimi came, my room was always quiet when I got home from work, and I was a bit lonely. But now, when I open the door, Mimi comes running. Mimi loves mischief. Last week, while I was out, she broke the vase on the table. But that same Mimi stayed by my side all day when I was sick in bed. Mimi is my precious family. I want to keep taking good care of her.',
  },
  {
    id: 'n4-b07', title: '日本語の 勉強',
    text: `# 日本語の 勉強
>> キム・ジュン

わたしは 日本へ 来る 前に、国で 2年 日本語を 勉強しました。__1__、日本に 来た ばかりの ころは、日本人の 話が 速くて、ほとんど わかりませんでした。
そこで、わたしは 毎日 日本の ドラマを 見る ことに しました。はじめは 字幕が ないと わかりませんでしたが、3か月ぐらい 続けると、少しずつ 聞き取れる __2__。
また、わからない ことばが あった ときは、ノートに 書いて おいて、あとで 先生に __3__ ように して います。
今は 日本人の 友だちと 話すのが 楽しいです。日本語が もっと 上手に __4__、たくさんの 人と 話して みたいです。`,
    qs: [
      [['しかし', 'だから', 'それで', 'そして'], 'conj', 'Two years of study, BUT he still couldn’t follow people: しかし. だから / それで would make the not-understanding a result of studying.'],
      [['ように なりました', 'ように しました', 'ことに なりました', 'ことに しました'], 'end', 'Potential verb + ように なる = came to be able to: 聞き取れる ように なりました. ように する is making an effort; ことに する is a decision.'],
      [['聞く', '聞かれる', '聞かせる', '聞こえる'], 'voice', 'He asks the teacher: 先生に 聞く. 聞かれる (be asked) and 聞かせる (make listen) turn it around; 聞こえる is “be audible”.'],
      [['なったら', 'なると', 'なっても', 'なるし'], 'form', 'Once I get better, I want to…: なったら. ～と can’t be followed by a wish (～て みたい), and なっても means “even if”.'],
    ],
    en: 'Studying Japanese. — Kim Jun. Before coming to Japan I studied Japanese for two years in my country. But when I had just arrived, people spoke fast and I understood almost nothing. So I decided to watch a Japanese drama every day. At first I couldn’t understand without subtitles, but after about three months I gradually became able to catch what they said. Also, when there is a word I don’t know, I write it in a notebook and make a point of asking my teacher later. Now I enjoy talking with Japanese friends. Once my Japanese gets better, I want to try talking with lots of people.',
  },
  {
    id: 'n4-b08', title: '雪の 日',
    text: `# 雪の {日|ひ}
>> ラジ・クマール

わたしは インドの 南の 方の 出身なので、日本に 来るまで 雪を 見た ことが __1__。
今年の 1月、東京に 雪が ふりました。朝 起きて まどを 開けると、外が 真っ白でした。わたしは うれしくて、すぐ 外に 出て、雪で 遊びました。
__2__、その 日は 大変でした。電車が 止まって しまって、学校へ 行けなかったのです。それに、道が すべりやすくて、わたしは 2回も ころびそうに __3__。
次の {日|ひ}、日本人の 友だちに その 話を すると、「雪の 日は、すべりにくい くつを はいた __4__ いいよ」と 教えて くれました。`,
    qs: [
      [['ありませんでした', 'ありました', 'あります', 'いませんでした'], 'end', 'Until he came to Japan he had never seen snow: ～た ことが ありませんでした. ことが takes ある, not いる.'],
      [['しかし', 'それで', 'すると', 'たとえば'], 'conj', 'He was happy and played in the snow, BUT the day was hard: しかし. すると is “and then (I found)”.'],
      [['なりました', 'しました', 'ありました', 'いました'], 'form', 'ます-stem + そうに なる = almost do: ころびそうに なりました = nearly fell.'],
      [['ほうが', 'のが', 'ことが', 'ものが'], 'form', 'Advice: ～た ほうが いい = you’d better. The friend is telling him what to wear.'],
    ],
    en: 'A snowy day. — Raj Kumar. I’m from the south of India, so I had never seen snow until I came to Japan. This January it snowed in Tokyo. When I got up and opened the window, everything outside was white. I was so happy I went straight out and played in the snow. But that day was hard. The trains stopped and I couldn’t get to school. And the roads were slippery; twice I nearly fell over. The next day, when I told a Japanese friend about it, she said, “On snowy days you should wear shoes that don’t slip.”',
  },
  {
    id: 'n4-b09', title: '町の 図書館',
    text: `# 町の 図書館
>> ソフィア・ロッシ

わたしの アパートの 近くに、大きな 図書館が あります。わたしは 毎週 土曜日に その 図書館へ 行きます。
この 図書館では、本を 借りる だけでは __1__、いろいろな イベントも あります。先月は、子どもたちに 絵本を 読む イベントが ありました。わたしも 手伝いに 行って、外国の 絵本を 日本語で 読みました。
子どもたちは わたしの 話を とても 楽しそうに __2__。イベントの あと、一人の 女の子が「また 来てね」と 言って くれました。
今度は、わたしの 国の 歌を 子どもたちに __3__ つもりです。今から 練習して おかなければ __4__。`,
    qs: [
      [['なく', 'ない', 'あり', 'なければ'], 'form', '～だけでは なく = not only: you can not only borrow books, there are events too. ない can’t join two clauses with a comma.'],
      [['聞いて いました', '聞かれて いました', '聞かせて いました', '聞こえて いました'], 'voice', 'The children (子どもたちは) were listening to her story: 話を 聞いて いました. 聞こえる can’t take を.'],
      [['教えて あげる', '教えて もらう', '教えて くれる', '教わる'], 'give', 'She will teach the children: 子どもたちに 教えて あげる. 教わる and 教えて もらう mean she learns from them.'],
      [['なりません', 'できません', 'かまいません', 'ありません'], 'end', '～なければ なりません = must. ～なければ かまいません is not a pattern.'],
    ],
    en: 'The town library. — Sofia Rossi. There is a big library near my apartment. I go there every Saturday. At this library you can not only borrow books; there are all kinds of events too. Last month there was an event reading picture books to children. I went to help and read a foreign picture book in Japanese. The children listened to my story looking really happy. Afterwards a little girl said, “Come again!” Next time I plan to teach the children a song from my country. I must start practising now.',
  },
  {
    id: 'n4-b10', title: '先生への 手紙',
    text: `田中先生

お元気ですか。去年 先生の 日本語の クラスで 勉強した マリアです。
わたしは 今年の 4月から、大阪の 会社で 働いて います。会社の 人は みんな やさしいですが、仕事で 使う ことばは むずかしくて、毎日 辞書を 使って います。
先生の クラスでは、毎日 漢字の テストが ありましたね。__1__ ころは、テストが 大変だと 思って いました。でも、今は、その おかげで 仕事の メールが 読めるので、先生に とても 感謝して います。
来月、仕事で 東京へ 行く ことに __2__。もし 先生の ご都合が よければ、学校へ __3__ も いいでしょうか。
寒く なりましたので、お体に 気を つけて __4__。

>> マリア・ガルシア`,
    qs: [
      [['あの', 'この', 'その', 'どの'], 'demo', 'あの ころ = back then, a time both the writer and the teacher remember. When writer and reader share the memory, あの is used.'],
      [['なりました', 'いました', 'ありました', 'おきました'], 'end', 'A trip decided by her work: 行く ことに なりました. ことに takes なる or する, never いる or ある.'],
      [['うかがって', 'いらっしゃって', '来て', '行かれて'], 'form', 'Visiting your teacher calls for humble keigo: うかがう (humble 行く). いらっしゃる and 行かれる are respectful and only for the teacher’s own actions.'],
      [['ください', 'いただきます', 'さしあげます', 'まいります'], 'end', 'A closing wish for the reader: お体に 気を つけて ください (please take care of yourself).'],
    ],
    en: 'Dear Mr Tanaka, how are you? This is Maria, who studied in your Japanese class last year. Since April I’ve been working for a company in Osaka. Everyone at work is kind, but the words we use at work are difficult and I use a dictionary every day. In your class we had a kanji test every day, didn’t we. Back then I thought the tests were hard. But now, thanks to them, I can read work emails, and I’m very grateful to you. Next month I have to go to Tokyo for work. If it suits you, may I visit the school? It has turned cold, so please take care of yourself. — Maria Garcia',
  },
];
