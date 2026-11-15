import type { PassageSrc } from './_schema';

// N4 読解. Spaced between phrases like the real paper; words above N4 get a （注） footnote as the exam does.
export const passages: PassageSrc[] = [
  // ------------------------------------------------------------------ 短文 (short)
  {
    id: 'n4-s01', kind: 'short', title: 'Email: the meeting has moved',
    text: `リーさん

あしたの 会議ですが、部長が 午前中 病院へ 行く ことに なったので、10時からでは なく、午後 2時からに なりました。場所は 3階の 会議室で、変わりません。
会議の 前に、先週 送った プリントを 読んで おいて ください。

>> 山本`,
    qs: [['リーさんは 会議の 前に 何を しなければ なりませんか。', ['先週 送られた プリントを 読んで おく。', '部長と いっしょに 病院へ 行く。', '3階の 会議室を 予約して おく。', '午前10時に 会議室へ 行く。'],
      '会議の 前に…読んで おいて ください. ～て おく = do it in advance. The room is the same as before (変わりません), so nothing needs booking, and the meeting moved from 10:00 to 14:00.']],
    en: 'Lee, about tomorrow’s meeting: the department head now has to go to hospital in the morning, so it is not from ten but from two in the afternoon. The place is unchanged, the third-floor meeting room. Before the meeting, please read the handout I sent last week. — Yamamoto',
  },
  {
    id: 'n4-s02', kind: 'short', title: 'Notice: lift inspection',
    text: `マンションに 住んで いる みなさまへ

12月5日（木）の 午前10時から 午後3時まで、エレベーターの 点検を します。この 時間は エレベーターが 使えませんので、階段を 使って ください。
ごめいわくを おかけしますが、よろしく おねがいします。

>> {管理人|かんりにん}
（注）点検：こわれて いないか、調べる こと`,
    qs: [['この お知らせで いちばん 言いたい ことは 何ですか。', ['12月5日の 午前10時から 午後3時までは、階段を 使って ほしい。', '12月5日は {一日中|いちにちじゅう}、エレベーターが 使えない。', 'エレベーターが こわれたので、早く 直して ほしい。', '12月5日の 午後3時までに、エレベーターを 点検して ほしい。'],
      'The lift is unavailable only 10:00–15:00 on 5 December, and residents are asked to use the stairs during that time. It is a routine check (点検), not a breakdown, and the manager does the check, not the residents.']],
    en: 'To all residents. On Thursday 5 December from 10 am to 3 pm we will inspect the lift. The lift cannot be used during this time, so please use the stairs. We apologise for the inconvenience. — The manager. (Note: 点検 = checking whether something is broken.)',
  },
  {
    id: 'n4-s03', kind: 'short', title: 'A cooking class (diary)',
    text: `先月から 料理教室に 通って います。最初は 野菜を 切るのも 下手で、時間が かかりました。でも、先生が 教えて くれた とおりに 練習したら、だんだん 早く 切れるように なりました。
先週は 家族に 天ぷらを 作って あげました。父が「店の 天ぷらより おいしい」と 言って くれて、とても うれしかったです。`,
    qs: [['この 人は どうして うれしかったのですか。', ['父が 作った 天ぷらを ほめて くれたから。', '料理教室の 先生に ほめられたから。', '野菜を 早く 切れるように なったから。', '店で おいしい 天ぷらを 食べたから。'],
      'The last sentence: father said it was better than a restaurant’s, and that made the writer very happy (～て くれて、うれしかった). Getting faster at cutting happened, but it is not what “うれしかった” refers to.']],
    en: 'Since last month I have been going to a cooking class. At first I was bad even at cutting vegetables, and it took a long time. But when I practised the way the teacher showed me, I gradually became able to cut faster. Last week I made tempura for my family. My father said, “This is better than tempura from a restaurant,” and I was very happy.',
  },
  {
    id: 'n4-s04', kind: 'short', title: 'A phone message at work',
    text: `田中さんへ

11時ごろ、ABC会社の 木村さんから 電話が ありました。来週 会う 日を 変えたいそうです。
木村さんは 午後は ずっと 外に いるので、田中さんから 電話を して ほしいと 言って いました。今日の 5時すぎなら、会社に いるそうです。

>> 森　11:15`,
    qs: [['田中さんは どう しなければ なりませんか。', ['今日の 5時すぎに、木村さんに 電話を する。', '今日の 午後、木村さんからの 電話を 待つ。', 'すぐに 木村さんに 電話を する。', '来週 会う 日を 決めて、森さんに 伝える。'],
      'Kimura wants Tanaka to call (田中さんから 電話を して ほしい), but Kimura is out all afternoon and back at the office after 5, so the call should be after 5 today, not right away.']],
    en: 'To Tanaka. Around 11, Kimura from ABC Company phoned. He wants to change the day you are meeting next week. He is out all afternoon, so he asked you to call him. He says he’ll be at the office after five today. — Mori, 11:15',
  },
  {
    id: 'n4-s05', kind: 'short', title: 'Children are visiting the school',
    text: `日本語学校の 学生の みなさんへ

来週の 金曜日に、近くの 小学校の 子どもたちが 学校に 遊びに 来ます。みなさんの 国の 話を したり、いっしょに ゲームを したり します。国の 写真や 絵はがきなどが あったら、持って 来て ください。
参加したい 人は、水曜日までに 事務所の 前の 紙に 名前を 書いて ください。`,
    qs: [['参加したい 学生は、まず 何を しますか。', ['水曜日までに 事務所の 前の 紙に 名前を 書く。', '国の 写真を 持って、小学校へ 行く。', '金曜日に 事務所へ 行って、名前を 言う。', '子どもたちと する ゲームを 考える。'],
      'The first step is signing up: write your name on the sheet in front of the office by Wednesday. The children come to the language school, so nobody goes to the primary school, and photos are only “if you have them”.']],
    en: 'To all students of the language school. Next Friday, children from the nearby primary school are coming to visit our school. We will talk about your countries and play games together. If you have photos or postcards from your country, please bring them. If you want to take part, write your name on the sheet in front of the office by Wednesday.',
  },
  {
    id: 'n4-s06', kind: 'short', title: 'Library: new borrowing rules',
    text: `# さくら市立図書館から の お知らせ

4月から、本を 借りられる 日にちが 2週間から 3週間に なります。また、借りられる 本の 数も、一人 5冊から 10冊に 増えます。
ただし、新しく 入った 本は 今までと 同じで、一人 2冊まで、2週間です。`,
    qs: [['4月に、新しく 入った 本を 借りる とき、何冊まで、どのくらい 借りられますか。', ['2冊まで、2週間', '10冊まで、3週間', '5冊まで、2週間', '2冊まで、3週間'],
      'ただし (however) introduces the exception: new books stay as before, 2 books for 2 weeks. The 10 books / 3 weeks rule is for other books.']],
    en: 'From Sakura City Library. From April, you can borrow books for three weeks instead of two, and the number of books you can borrow rises from five to ten per person. However, newly arrived books stay as before: two per person, for two weeks.',
  },
  {
    id: 'n4-s07', kind: 'short', title: 'Email from Yui',
    text: `ナタリーさん

メール ありがとう。土曜日の バーベキュー、とても 行きたいんだけど、その 日は 姉の 結婚式が あるの。ほんとうに ざんねん。
でも、日曜日の 夜なら あいて いるよ。もし よかったら、日曜日に 会って、みんなで とった 写真を 見せてね。

>> ゆい`,
    qs: [['ゆいさんが いちばん 言いたい ことは 何ですか。', ['土曜日は 行けないが、日曜日の 夜に 会いたい。', '土曜日の バーベキューに 行くのを 楽しみに して いる。', '姉の 結婚式に、ナタリーさんにも 来て ほしい。', '日曜日の 夜に、もう一度 バーベキューを したい。'],
      '行きたいんだけど…結婚式が あるの: she wants to go but can’t because of the wedding. Then 日曜日の 夜なら あいて いる…会って: she suggests meeting on Sunday night to see the photos.']],
    en: 'Natalie, thanks for the email. I’d really love to go to the barbecue on Saturday, but that’s my sister’s wedding day. Such a shame. But I’m free on Sunday evening. If it’s OK, let’s meet on Sunday and you can show me the photos everyone took. — Yui',
  },
  {
    id: 'n4-s08', kind: 'short', title: 'Shop notice: closed for work',
    text: `お客様へ

いつも ありがとう ございます。
店の 中を 新しく する 工事の ため、3月10日（月）から 16日（日）まで 店を 休みます。17日（火）から また 開きます。
工事の 前の 3月8日（土）と 9日（日）は、店の 中の 品物が ぜんぶ 30% 安く なります。`,
    qs: [['この 店で 安く 買い物が できるのは いつですか。', ['3月8日と 9日', '3月10日から 16日まで', '3月17日から', '3月16日と 17日'],
      'The 30% sale is on the two days before the work (工事の 前の 3月8日と 9日). From the 10th to the 16th the shop is closed; it reopens on the 17th at normal prices.']],
    en: 'To our customers. Thank you for your custom. Because of renovation work, the shop will be closed from Monday 10 March to Sunday 16 March. We reopen on Tuesday the 17th. On Saturday 8 and Sunday 9 March, before the work, everything in the shop will be 30% off.',
  },
  {
    id: 'n4-s09', kind: 'short', title: 'The forgotten umbrella',
    text: `きのう、電車に かさを 忘れて しまいました。駅の 人に 話すと、「終点の 駅に 届いて いるかもしれません」と 言われたので、電話で 聞いて もらいました。かさは 終点の 駅に ありました。
今日 取りに 行く つもりでしたが、雨が 強かったので、あした 行く ことに しました。

（注）終点：電車が 最後に 止まる 駅`,
    qs: [['この 人は かさを どう しますか。', ['あした 終点の 駅へ 取りに 行く。', '今日 終点の 駅へ 取りに 行った。', '駅の 人に 送って もらう。', '新しい かさを 買う。'],
      'He meant to go today (行く つもりでした) but the rain was heavy, so he decided to go tomorrow (あした 行く ことに しました). ～つもりでした = planned but didn’t.']],
    en: 'Yesterday I left my umbrella on the train. When I told the station staff, they said, “It may have been handed in at the last station,” so they phoned for me. The umbrella was at the last station. I planned to go and get it today, but the rain was heavy, so I decided to go tomorrow.',
  },
  {
    id: 'n4-s10', kind: 'short', title: 'Summer homework',
    text: `みなさん、夏休みの 宿題に ついて 説明します。
日本の 町で 見つけた ものの 写真を 3枚 とって、1枚に ついて 100字ぐらいの 文を 書いて ください。写真は 自分で とった もので なければ いけません。インターネットの 写真は 使わないで ください。
9月の 最初の 授業で 出して ください。`,
    qs: [['宿題で、しては いけない ことは 何ですか。', ['インターネットで 見つけた 写真を 使う。', '町で 見つけた ものの 写真を とる。', '写真 1枚に ついて 100字ぐらい 書く。', '9月の 最初の 授業で 出す。'],
      '自分で とった もので なければ いけません (it must be your own photo) and インターネットの 写真は 使わないで ください. The other three are exactly what the homework asks for.']],
    en: 'Everyone, let me explain the summer homework. Take three photos of things you find in a Japanese town, and write about 100 characters about each photo. The photos must be ones you took yourself. Do not use photos from the internet. Hand it in at the first class in September.',
  },
  {
    id: 'n4-s11', kind: 'short', title: 'Clinic opening hours',
    text: `# さくらクリニック　受付時間

| 月～金 | 午前 9:00～12:00　午後 3:00～6:00 |
| 土 | 午前 9:00～12:00 |
| 日・祝日 | 休み |

※ 初めて 来る {方|かた}は、保険証を 持って、受付時間が 終わる 30分前までに 来て ください。

（注）保険証：病院で 見せる カード`,
    qs: [['初めて 来る 人が 土曜日に みて もらいたい とき、何時までに 行けば いいですか。', ['午前 11時30分', '午前 12時', '午後 5時30分', '午前 9時'],
      'Saturday reception ends at 12:00, and first-time patients must arrive 30 minutes before reception closes, so by 11:30. 5:30 pm would be the weekday answer.']],
    en: 'Sakura Clinic reception hours. Mon–Fri: 9:00–12:00 and 15:00–18:00. Sat: 9:00–12:00. Sundays and public holidays: closed. If you are coming for the first time, bring your health insurance card and arrive at least 30 minutes before reception closes.',
  },
  {
    id: 'n4-s12', kind: 'short', title: 'Cycling to work',
    text: `わたしは 毎日 自転車で 会社へ 行って います。前は バスを 使って いましたが、朝は 道が こんで いて、よく 遅れました。自転車に 変えてから、会社に 着く 時間が 毎日 同じに なりました。それに、運動にも なるので、体の 調子も いいです。でも、雨の 日は 大変なので、バスで 行きます。`,
    qs: [['自転車で 会社へ 行くように なって、よく なった ことは 何ですか。', ['会社に 着く 時間が 毎日 同じに なった こと。', '雨の 日も 遅れなく なった こと。', '朝、道が こまなく なった こと。', 'バスの お金が いらなく なった こと。'],
      '自転車に 変えてから、会社に 着く 時間が 毎日 同じに なりました. On rainy days the writer still takes the bus, the roads are still crowded, and money is never mentioned.']],
    en: 'I cycle to work every day. I used to take the bus, but in the morning the roads were busy and I was often late. Since I switched to a bicycle, I arrive at the same time every day. It’s also exercise, so I feel healthy. But rainy days are hard, so on those days I take the bus.',
  },

  // ------------------------------------------------------------------ 中文 (mid)
  {
    id: 'n4-m01', kind: 'mid', title: 'My part-time job',
    text: `わたしは 半年前から コンビニで アルバイトを して います。始めた ころは、お客さんに 話す 言葉が いちばん 難しかったです。学校で 習った 日本語と ちがって、「いらっしゃいませ」や「～で よろしいでしょうか」など、ていねいな 言い方が たくさん あったからです。

ある 日、わたしは お客さんに おつりを 少なく 渡して しまいました。お客さんは 怒って いましたが、店長が すぐに 来て、いっしょに あやまって くれました。そのあと、店長は「まちがえる ことは だれにでも ある。大切なのは、同じ まちがいを しない ことだ」と 言いました。それから わたしは、お金を 渡す 前に かならず 2回 数えるように して います。

今では 仕事にも なれて、先月から 入った 新しい アルバイトの 人に 仕事を 教えて います。`,
    qs: [
      ['アルバイトを 始めた ころ、どうして お客さんに 話す 言葉が 難しかったのですか。', ['学校で 習った 日本語と ちがう、ていねいな 言い方が 多かったから。', 'お客さんが 話すのが 速かったから。', '店長が 日本語を 教えて くれなかったから。', 'コンビニの 仕事が 多くて、忙しかったから。'],
        'The reason comes with ～からです at the end of the first paragraph: there were many polite expressions that differed from school Japanese.'],
      ['おつりを まちがえた とき、店長は 何を しましたか。', ['お客さんに いっしょに あやまって くれた。', 'この 人を 強く 怒った。', 'お金を 2回 数えて くれた。', '新しい アルバイトの 人を 呼んだ。'],
        '店長が すぐに 来て、いっしょに あやまって くれました. It was the customer who was angry, and counting twice is what the writer does now.'],
      ['この 人は 今、どんな ことに 気を つけて いますか。', ['お金を 渡す 前に、2回 数える こと。', 'ていねいな 言い方を 使わない こと。', '新しい アルバイトの 人に あやまる こと。', 'まちがえた ときは、すぐに 店長を 呼ぶ こと。'],
        'それから…かならず 2回 数えるように して います: ～ように して いる = make a habit of. It follows the manager’s advice not to repeat a mistake.'],
    ],
    en: 'I have been working part-time at a convenience store for six months. When I started, the hardest thing was the language I used with customers. Unlike the Japanese I learned at school, there were many polite expressions like “irasshaimase” and “would … be all right?”. One day I gave a customer too little change. The customer was angry, but the manager came straight away and apologised with me. Afterwards he said, “Anyone can make a mistake. What matters is not making the same one twice.” Since then I always count money twice before handing it over. Now I’m used to the work, and I’m teaching the job to a new part-timer who started last month.',
  },
  {
    id: 'n4-m02', kind: 'mid', title: 'A letter to a former teacher',
    text: `森先生、お元気ですか。日本に 来て、もう 3か月に なりました。

東京は 人が 多くて、最初は 電車の 乗りかえが よく 分かりませんでした。駅が 大きくて、出口も たくさん あるので、何度も 道に 迷いました。でも、今は スマートフォンの 地図を 見ながら、一人で どこへでも 行けるように なりました。

大学の 授業は 思って いたより 大変です。先生の 話す 速さに なれるまで、授業を 録音して、家で もう一度 聞いて いました。最近は 録音しなくても、だいたい 分かるように なりました。

来月、大学の 友だちと 京都へ 旅行に 行く つもりです。先生が 前に 話して くださった お寺に、行って みたいと 思って います。また メールします。

>> ジョン
（注）録音する：声や 音を きかいに 入れる`,
    qs: [
      ['ジョンさんが 最初 東京で 困ったのは どんな ことですか。', ['駅が 大きくて、何度も 道に 迷った こと。', 'スマートフォンの 地図が 使えなかった こと。', '電車が よく 遅れた こと。', '人が 多くて、電車に 乗れなかった こと。'],
        'Big stations with many exits meant he got lost many times (何度も 道に 迷いました). The phone map is how he solved it later.'],
      ['ジョンさんは 大学の 授業の ために、前は 何を して いましたか。', ['授業を 録音して、家で もう一度 聞いて いた。', '先生に ゆっくり 話して もらって いた。', '授業の 前に 教科書を 読んで いた。', '友だちに ノートを 見せて もらって いた。'],
        'Until he got used to the teacher’s speed he recorded classes and listened again at home (～て いました = used to). Now he understands without recording.'],
      ['ジョンさんは 京都で 何を したいと 思って いますか。', ['森先生が 話して くれた お寺に 行きたい。', '大学の 友だちに 会いたい。', '森先生と いっしょに 旅行したい。', '京都の 大学を 見たい。'],
        '先生が 前に 話して くださった お寺に、行って みたい. He is travelling with university friends, not with the teacher.'],
    ],
    en: 'Dear Mr Mori, how are you? It has already been three months since I came to Japan. Tokyo has a lot of people, and at first I didn’t really understand changing trains. The stations are big and have lots of exits, so I got lost many times. But now I can go anywhere on my own, looking at the map on my phone. University classes are harder than I expected. Until I got used to how fast the teachers speak, I recorded classes and listened again at home. Recently I can mostly understand without recording. Next month I’m going on a trip to Kyoto with friends from university. I’d like to visit the temple you once told me about. I’ll email again. — John',
  },
  {
    id: 'n4-m03', kind: 'mid', title: 'Getting up early',
    text: `わたしは 前は 夜 遅くまで 起きて いて、朝は いつも ぎりぎりまで 寝て いました。朝ご飯を 食べる 時間も なくて、授業中に おなかが すいて 困る ことも ありました。

去年の 冬、友だちに「朝の 1時間は 夜の 2時間と 同じぐらい 役に 立つよ」と 言われました。最初は 信じませんでしたが、ためしに 1週間、夜 11時に 寝て、朝 6時に 起きて みました。すると、朝は 頭が すっきりして いて、夜より ずっと 早く 宿題が 終わりました。

今は 毎朝 6時に 起きて、朝ご飯を ゆっくり 食べてから、30分 日本語の 勉強を して います。夜 遅くまで 起きて いた ころより、毎日が 楽しく なりました。

（注）ぎりぎり：もう 少しで 間に合わなく なる ところ
（注）すっきりする：つかれが なく、気持ちが いい`,
    qs: [
      ['この 人は 前、どんな ことで 困って いましたか。', ['朝ご飯を 食べないで、授業中に おなかが すいた こと。', '夜 なかなか 寝られなかった こと。', '朝 早く 起きすぎた こと。', '宿題が 多すぎた こと。'],
        'With no time for breakfast, the writer got hungry in class (授業中に おなかが すいて 困る). Staying up late was by choice, not insomnia.'],
      ['ためしに 早く 起きて みて、どう なりましたか。', ['夜より ずっと 早く 宿題が 終わった。', '授業中に 眠く なった。', '友だちの 言った ことは まちがいだと 思った。', '朝ご飯を 食べる 時間が なく なった。'],
        'すると (and then, as a result): the head was clear in the morning and homework got done much faster than at night, so the friend was right.'],
      ['この 人は 今、毎朝 何を して いますか。', ['朝ご飯の あとで、30分 日本語を 勉強する。', '6時に 起きて、すぐ 宿題を する。', '友だちと 1時間 勉強する。', '11時まで 日本語を 勉強する。'],
        '朝ご飯を ゆっくり 食べてから、30分 日本語の 勉強. ～てから fixes the order: breakfast first, then study.'],
    ],
    en: 'I used to stay up late every night and always slept until the last possible moment. I had no time for breakfast, and sometimes I got hungry in class, which was a problem. Last winter a friend told me, “An hour in the morning is as useful as two hours at night.” I didn’t believe it at first, but as a test I went to bed at eleven and got up at six for a week. My head was clear in the morning, and I finished my homework much faster than at night. Now I get up at six every morning, eat breakfast slowly, and then study Japanese for thirty minutes. Every day is more enjoyable than when I stayed up late.',
  },
  {
    id: 'n4-m04', kind: 'mid', title: 'The wallet on the train',
    text: `先週の 日曜日、わたしは 電車の 中で 財布を 拾いました。中には お金や カードが たくさん 入って いました。わたしの 国では、財布を 落としたら、もう もどって こない ことが 多いです。だから、どう すれば いいか 分からなくて、近くに いた おばあさんに 聞きました。おばあさんは「駅の 人に 渡せば、持ち主に 連絡して くれますよ」と 教えて くれました。

わたしは 次の 駅で 降りて、駅員さんに 財布を 渡しました。名前と 電話番号を 聞かれたので、紙に 書きました。

3日後、知らない 人から 電話が ありました。財布を 落とした 人でした。「本当に ありがとう ございました」と 何回も お礼を 言われて、わたしも うれしく なりました。

（注）持ち主：その ものを 持って いる 人`,
    qs: [
      ['この 人は どうして おばあさんに 聞きましたか。', ['財布を 拾ったが、どう すれば いいか 分からなかったから。', 'おばあさんが 財布を 落としたと 思ったから。', '駅が どこに あるか 分からなかったから。', 'おばあさんが 駅の 人だったから。'],
        'In the writer’s country lost wallets rarely come back, so they didn’t know what to do (どう すれば いいか 分からなくて) and asked.'],
      ['この 人は 駅で 何を しましたか。', ['駅員さんに 財布を 渡して、名前と 電話番号を 書いた。', '財布の 持ち主に 電話を かけた。', '財布の 中の カードを 見て、持ち主を さがした。', 'おばあさんと いっしょに 財布を 届けた。'],
        'The second paragraph: hand the wallet to the station staff, then write name and number because they were asked for them (聞かれたので).'],
      ['3日後に 何が ありましたか。', ['財布を 落とした 人から、お礼の 電話が あった。', '駅員さんから 財布を 返された。', 'おばあさんから 電話が あった。', '警察から 電話が あった。'],
        'The caller was a stranger, the owner of the wallet (財布を 落とした 人でした), who thanked the writer many times.'],
    ],
    en: 'Last Sunday I found a wallet on the train. It had a lot of money and cards in it. In my country, if you drop your wallet, it usually doesn’t come back. So I didn’t know what to do, and I asked an old woman nearby. She told me, “If you give it to the station staff, they will contact the owner.” I got off at the next station and gave the wallet to a station attendant. They asked for my name and phone number, so I wrote them down. Three days later I got a call from someone I didn’t know. It was the person who had lost the wallet. They thanked me again and again, and it made me happy too.',
  },
  {
    id: 'n4-m05', kind: 'mid', title: 'An old house becomes a café',
    text: `みどり町の 駅から 歩いて 10分ぐらいの 所に、100年前に 建てられた 古い 家が あります。10年ほど 前から だれも 住んで いなくて、町の 人たちは「こわすのは もったいない」と 話して いました。

そこで 去年、町の 若い 人たち 5人が この 家を 借りて、カフェに しました。家の 中は、古い 窓や 戸を そのまま 使って いるので、昔の 家に 来たようで、とても 落ち着きます。カフェで 出す 野菜や 卵は、ぜんぶ 町の 農家から 買って います。

今では、休みの 日には 町の 外からも たくさんの 人が 来るように なりました。カフェの 人は「この 家の よさを、もっと 多くの 人に 知って ほしい」と 言って います。

（注）もったいない：まだ 使えるのに、すてるのは 残念だ`,
    qs: [
      ['町の 人たちは 古い 家に ついて、どう 思って いましたか。', ['こわさないで、何かに 使った ほうが いい。', '古いので、早く こわした ほうが いい。', '新しい 家を 建てた ほうが いい。', 'だれかに 住んで ほしい。'],
        'こわすのは もったいない = it would be a waste to pull it down (see the note). Nobody says they want someone to live there; the young people turned it into a café.'],
      ['カフェで 使う 野菜や 卵は、どこの ものですか。', ['町の 農家の もの', 'カフェの 人が 作った もの', '町の 外から 来た もの', 'スーパーで 買った もの'],
        'ぜんぶ 町の 農家から 買って います. People from outside the town are the customers, not the source of the food.'],
      ['カフェの 人が いちばん 望んで いる ことは 何ですか。', ['この 家の よさを、多くの 人に 知って もらう こと。', '町の 外に、新しい カフェを 作る こと。', '古い 家を 新しく する こと。', '若い 人に 町に 住んで もらう こと。'],
        'The last line: 「この 家の よさを、もっと 多くの 人に 知って ほしい」. ～て ほしい states what someone wants others to do.'],
    ],
    en: 'About ten minutes’ walk from Midori Town station there is an old house built a hundred years ago. Nobody has lived there for about ten years, and people in the town said it would be a waste to pull it down. So last year, five young people from the town rented the house and turned it into a café. Inside, the old windows and doors are used as they were, so it feels like visiting a house from long ago, and it is very relaxing. The vegetables and eggs the café serves are all bought from farmers in the town. Now on holidays many people come from outside the town too. The café staff say, “We want more people to know how good this house is.”',
  },
  {
    id: 'n4-m06', kind: 'mid', title: 'How I stopped forgetting things',
    text: `わたしは よく 忘れ物を します。かさ、かぎ、宿題……。母には いつも「もっと 気を つけなさい」と 言われて いました。

そこで、高校生に なった とき、二つの ことを 始めました。一つは、次の 日に 持って 行く ものを、寝る 前に かばんに 入れて おく ことです。朝は 忙しくて、忘れて しまうからです。もう 一つは、玄関の ドアに「かぎ・さいふ・けいたい」と 書いた 紙を はる ことです。出かける 前に、この 紙を 見て 確かめます。

この 二つを 始めてから、忘れ物は ほとんど しなく なりました。でも 先週、紙に 書いて いない 弁当を 忘れて しまいました。それで、今は 紙に「弁当」も 書いて あります。`,
    qs: [
      ['この 人が 寝る 前に かばんに ものを 入れて おくのは どうしてですか。', ['朝は 忙しくて、忘れて しまうから。', '母に そう 言われたから。', '寝る 前は 時間が あるから。', 'かばんが 小さいから。'],
        '朝は 忙しくて、忘れて しまうからです: the からです sentence right after the habit gives the reason. The mother only told the writer to be careful.'],
      ['玄関の ドアの 紙は、何の ために はって ありますか。', ['出かける 前に、持って 行く ものを 確かめる ため。', '母に 忘れ物を 知らせる ため。', '家族が かぎを 忘れない ように する ため。', '次の 日の 予定を 書く ため。'],
        '出かける 前に、この 紙を 見て 確かめます: it is a checklist for the writer before going out.'],
      ['先週、どうして 弁当を 忘れたのですか。', ['弁当は 紙に 書いて いなかったから。', '弁当を かばんに 入れるのが 遅かったから。', '朝 忙しくて、紙を 見なかったから。', '母が 弁当を 作るのを 忘れたから。'],
        '紙に 書いて いない 弁当を 忘れて しまいました: the lunch box wasn’t on the list, which is why it has now been added.'],
    ],
    en: 'I often forget things: umbrellas, keys, homework… My mother was always telling me, “Be more careful.” So when I started high school, I began doing two things. One is putting what I need for the next day into my bag before I go to bed, because mornings are busy and I forget. The other is sticking a sheet on the front door that says “keys, wallet, phone”. Before I go out, I look at it and check. Since I started these two things, I hardly ever forget anything. But last week I forgot my lunch box, which wasn’t written on the sheet. So now “lunch box” is on the sheet too.',
  },
  {
    id: 'n4-m07', kind: 'mid', title: 'Grandmother’s miso soup',
    text: `わたしの 祖母は 料理が とても 上手です。特に、祖母の 作る みそしるは、どの 店の ものより おいしいと 思います。でも、祖母は 料理を する とき、何も 量りません。しょうゆも みそも「このくらい」と 言って、目で 見て 入れるだけです。

去年の 夏、祖母に みそしるの 作り方を 習いました。祖母が 入れる 前に、わたしが スプーンで 量って、ノートに 書きました。そうしないと、祖母が いない ときに 同じ 味が 出せないからです。

ノートの とおりに 作って みましたが、最初は 祖母の 味と 少し ちがいました。祖母に 食べて もらうと、「みそを 入れたら、あまり 長く 煮ない ことだよ」と 教えて くれました。今は、家族に「おばあちゃんの 味だ」と 言われるように なりました。

（注）煮る：水などに 入れて、火に かける`,
    qs: [
      ['祖母は どう やって みそしるを 作りますか。', ['量らないで、目で 見て しょうゆや みそを 入れる。', 'ノートを 見ながら 作る。', 'スプーンで 量って 入れる。', '店の みそしると 同じように 作る。'],
        '何も 量りません…目で 見て 入れるだけです. It is the writer, not the grandmother, who measures with a spoon and writes it down.'],
      ['この 人は どうして 量って、ノートに 書きましたか。', ['祖母が いない ときも、同じ 味を 出したいから。', '祖母に 書くように 言われたから。', '学校の 宿題だったから。', '祖母が 量るのを 忘れるから。'],
        'そうしないと、祖母が いない ときに 同じ 味が 出せないからです: “otherwise I couldn’t make the same taste when Grandma isn’t there.”'],
      ['祖母の 味に する ために、大切な ことは 何でしたか。', ['みそを 入れた あと、長く 煮ない こと。', 'しょうゆを たくさん 入れる こと。', 'スプーンで {正しく|ただしく} 量る こと。', 'ノートの とおりに 作る こと。'],
        'Following the notebook still tasted slightly different. The grandmother’s tip was not to boil it long after adding the miso.'],
    ],
    en: 'My grandmother is a very good cook. Her miso soup in particular is better than any restaurant’s, I think. But when she cooks, she doesn’t measure anything. Soy sauce, miso: she says “about this much” and just puts it in by eye. Last summer I learned how to make miso soup from her. Before she added each thing, I measured it with a spoon and wrote it in a notebook, because otherwise I couldn’t make the same taste when she isn’t there. I tried making it from my notes, but at first it tasted a little different from hers. When I had her taste it, she told me, “Once you add the miso, don’t boil it long.” Now my family says, “It tastes like Grandma’s.”',
  },

  // ------------------------------------------------------------------ 情報検索 (info)
  {
    id: 'n4-i01', kind: 'info', title: 'Sports centre spring classes',
    text: `# みどり市スポーツセンター　春の 教室

|* 教室 | 曜日・時間 | 回数 | 料金 |
| ヨガ | 火 19:00～20:30 | 8回 | 6,000円 |
| 水泳（初めての 人） | 水 18:30～20:00 | 10回 | 8,000円 |
| テニス | 土 9:00～11:00 | 8回 | 7,000円 |
| ダンス | 金 19:30～21:00 | 8回 | 5,000円 |
| 卓球 | 日 14:00～16:00 | 6回 | 3,000円 |

- 申し込みは 3月20日（金）までに、センターの 受付か 電話で して ください。
- みどり市に 住んで いる 人は、料金が 1,000円 安く なります。
- 水泳教室には、水着と ぼうしを 持って 来て ください。`,
    qs: [
      ['会社員の カルロスさんは、平日の 夜 7時から あとに 始まる 教室に 入りたいです。料金は 6,000円より 安い ほうが いいです。カルロスさんは みどり市に 住んで いません。どれに しますか。', ['ダンス', 'ヨガ', '水泳', '卓球'],
        'Weekday classes starting at 19:00 or later: yoga (Tue 19:00) and dance (Fri 19:30). Carlos doesn’t live in Midori, so he pays the listed price: yoga is 6,000 yen, not cheaper than 6,000, so dance (5,000 yen). Swimming starts at 18:30 and table tennis is on Sunday.'],
      ['みどり市に 住んで いる 人が 水泳教室に 入る とき、どう しますか。', ['7,000円 払って、水着と ぼうしを 持って 行く。', '8,000円 払って、水着と ぼうしを 持って 行く。', '7,000円 払って、水着だけ 持って 行く。', '9,000円 払って、何も 持って 行かない。'],
        'Residents pay 1,000 yen less: 8,000 − 1,000 = 7,000 yen. The swimming class needs both a swimsuit and a cap.'],
    ],
    en: 'Midori City Sports Centre spring classes. Yoga: Tue 19:00–20:30, 8 sessions, 6,000 yen. Swimming (beginners): Wed 18:30–20:00, 10 sessions, 8,000 yen. Tennis: Sat 9:00–11:00, 8 sessions, 7,000 yen. Dance: Fri 19:30–21:00, 8 sessions, 5,000 yen. Table tennis: Sun 14:00–16:00, 6 sessions, 3,000 yen. Apply at reception or by phone by Friday 20 March. Midori City residents pay 1,000 yen less. Bring a swimsuit and a cap to the swimming class.',
  },
  {
    id: 'n4-i02', kind: 'info', title: 'Getting to the airport',
    text: `# さくら駅から 空港までの 行き方

|* | 時間 | 料金 | 乗りかえ |
| ① 空港バス | 70分 | 1,300円 | なし |
| ② 急行電車 | 45分 | 900円 | 1回（みなと駅） |
| ③ 特急電車 | 30分 | 1,800円 | なし |
| ④ ふつう電車 | 60分 | 700円 | 2回 |

- 空港バスは 1時間に 2本です。大きな 荷物は、バスの 下に 入れられます。
- 特急電車は、席を 予約しなければ なりません（予約の お金は 料金に 入って います）。`,
    qs: [
      ['リンさんは 大きな スーツケースが あるので、乗りかえを したくないです。でも、料金は 1,500円までに したいです。どれで 行きますか。', ['① 空港バス', '② 急行電車', '③ 特急電車', '④ ふつう電車'],
        'No change of trains: the bus (1,300 yen) or the limited express (1,800 yen). Only the bus is within 1,500 yen, and it has space for big luggage.'],
      ['できるだけ 早く 空港に 着きたい 人は、何を しなければ なりませんか。', ['特急電車の 席を 予約する。', 'みなと駅で 乗りかえる。', 'バスの 下に 荷物を 入れる。', '2回 乗りかえる。'],
        'The fastest is the limited express (30 minutes), and its seats must be reserved. Changing at Minato is for the express train.'],
    ],
    en: 'Getting from Sakura Station to the airport. 1) Airport bus: 70 min, 1,300 yen, no change. 2) Express train: 45 min, 900 yen, one change (Minato). 3) Limited express: 30 min, 1,800 yen, no change. 4) Local train: 60 min, 700 yen, two changes. The airport bus runs twice an hour; big luggage can go under the bus. Limited express seats must be reserved (the reservation is included in the fare).',
  },
  {
    id: 'n4-i03', kind: 'info', title: 'Flats for rent',
    text: `# 部屋を 探して いる {方|かた}へ

|* | 駅から | 家賃（1か月） | 広さ | ペット |
| A | 歩いて 5分 | 68,000円 | 1部屋 ＋ キッチン | × |
| B | 歩いて 15分 | 52,000円 | 2部屋 ＋ キッチン | ○ |
| C | バスで 10分 | 45,000円 | 2部屋 ＋ キッチン | ○ |
| D | 歩いて 8分 | 58,000円 | 2部屋 ＋ キッチン | × |

- ○：ペットと いっしょに 住めます。×：住めません。
- 家賃の ほかに、毎月 管理費が 3,000円 かかります。

（注）管理費：建物を きれいに したり、直したり する ための お金`,
    qs: [
      ['マリアさんは 犬を 飼って います。駅から 歩いて 行ける 部屋が いいです。どの 部屋に しますか。', ['B', 'A', 'C', 'D'],
        'Pets are allowed only in B and C (○). C is a bus ride from the station, so B (15 minutes on foot).'],
      ['Dの 部屋に 住むと、1か月に いくら 払いますか。', ['61,000円', '58,000円', '55,000円', '64,000円'],
        'Rent 58,000 yen plus the 3,000-yen monthly management fee (家賃の ほかに) = 61,000 yen.'],
    ],
    en: 'For people looking for a flat. A: 5 min walk from the station, 68,000 yen a month, 1 room + kitchen, no pets. B: 15 min walk, 52,000 yen, 2 rooms + kitchen, pets OK. C: 10 min by bus, 45,000 yen, 2 rooms + kitchen, pets OK. D: 8 min walk, 58,000 yen, 2 rooms + kitchen, no pets. On top of the rent there is a 3,000-yen monthly management fee.',
  },
  {
    id: 'n4-i04', kind: 'info', title: 'International exchange party',
    text: `# 留学生と 町の 人の 交流会

日時：11月23日（土）　午後1時～4時
場所：市民センター 2階 ホール

|* 時間 | すること |
| 1:00～1:30 | あいさつ・自己紹介 |
| 1:30～2:30 | 国の 料理を 作って 食べよう |
| 2:30～3:30 | 日本の 遊びを しよう（けん玉、こま） |
| 3:30～4:00 | みんなで 写真を とって、終わり |

- 参加費：500円（料理の 材料の お金です）
- 料理を 作るので、エプロンを 持って 来て ください。
- 11月16日（土）までに、メールで 申し込んで ください。名前と 国を 書いて ください。
- 2時半から 参加する 人は、参加費は いりません。`,
    qs: [
      ['料理を 作りたい 留学生は、何を しなければ なりませんか。', ['16日までに メールで 申し込んで、23日に エプロンと 500円を 持って 行く。', '23日に 市民センターで 申し込んで、500円 払う。', '料理の 材料を 買って、23日に 持って 行く。', '23日の 1時半に センターへ 行って、500円 払う。'],
        'Everyone must apply by email by the 16th; cooking needs an apron, and the 500 yen fee pays for the ingredients, so you don’t bring any.'],
      ['アンナさんは 用事が あるので、3時ごろ 交流会に 行きます。アンナさんが できる ことは 何ですか。', ['日本の 遊びを して、写真を とる。', '国の 料理を 作って 食べる。', '自己紹介を する。', '500円 払って、料理を 食べる。'],
        'At 3:00 the Japanese games (2:30–3:30) are on, then the group photo. Cooking ends at 2:30, and arriving after 2:30 means no fee.'],
    ],
    en: 'Exchange party for international students and local people. Saturday 23 November, 1–4 pm, Civic Centre 2F hall. 1:00–1:30 greetings and self-introductions; 1:30–2:30 cook and eat food from your countries; 2:30–3:30 Japanese games (kendama, spinning tops); 3:30–4:00 group photo and close. Fee: 500 yen (for ingredients). Bring an apron for cooking. Apply by email by Saturday 16 November with your name and country. If you join from 2:30, there is no fee.',
  },
  {
    id: 'n4-i05', kind: 'info', title: 'Cinema times and prices',
    text: `# みなとシネマ　今週の 上映時間

|* 映画 | 1回目 | 2回目 | 3回目 |
| 海の 声 | 10:00 | 13:30 | 18:00 |
| 星の 子ども（アニメ） | 9:30 | 12:00 | 15:00 |
| 東京の 夜 | 11:00 | 14:30 | 20:30 |

|* 料金 | |
| 大人 | 1,800円 |
| 大学生・高校生 | 1,500円 |
| 中学生・小学生 | 1,000円 |

- 毎週 水曜日は、女性は だれでも 1,200円です。
- 夜 8時から あとに 始まる 映画は、だれでも 1,300円です。

（注）上映：映画を 見せる こと`,
    qs: [
      ['大学生の ケンさん（男性）は、水曜日に「東京の 夜」を 見ます。いちばん 安く 見られるのは 何時の 回ですか。', ['20:30', '11:00', '14:30', '18:00'],
        'A university student pays 1,500 yen, but films starting at 8 pm or later are 1,300 yen for everyone, so the 20:30 showing. The Wednesday discount is for women only, and there is no 18:00 showing of this film.'],
      ['水曜日に、高校生の 姉と 中学生の 弟が「星の 子ども」を 見ます。二人で いくらですか。', ['2,200円', '2,500円', '2,700円', '2,000円'],
        'On Wednesday the sister (a woman) pays 1,200 yen instead of the 1,500-yen student price; the brother pays 1,000 yen. 1,200 + 1,000 = 2,200 yen.'],
    ],
    en: 'Minato Cinema showings this week. “Voice of the Sea”: 10:00, 13:30, 18:00. “Child of the Stars” (anime): 9:30, 12:00, 15:00. “Tokyo Night”: 11:00, 14:30, 20:30. Prices: adults 1,800 yen; university and high-school students 1,500 yen; junior-high and primary pupils 1,000 yen. Every Wednesday, all women pay 1,200 yen. Films starting at 8 pm or later are 1,300 yen for everyone.',
  },
  {
    id: 'n4-i06', kind: 'info', title: 'Part-time job ads',
    text: `# アルバイトの お知らせ

|* | 仕事 | 時間 | 時給 |
| A | レストランの 店員 | 17:00～22:00（1週間に 3日 以上） | 1,100円 |
| B | コンビニの 店員 | 6:00～9:00（1週間に 2日 以上） | 1,200円 |
| C | 本屋の 店員 | 10:00～15:00（土・日だけ） | 1,050円 |
| D | 引っこしの 手伝い | 8:00～17:00（土・日だけ） | 1,300円 |

- 日本語で 会話が できる 人に 来て ほしいです。
- Aと Bは、電車や バスの お金も 払います。

（注）時給：1時間 働いて もらえる お金`,
    qs: [
      ['留学生の パクさんは、月曜日から 金曜日まで、9時半から 4時まで 学校が あります。土曜日と 日曜日は 休みたいです。1週間に 2日 働きたいです。どれが いいですか。', ['B', 'A', 'C', 'D'],
        'Weekend-only jobs (C, D) are out. A needs at least 3 days a week. B is 6:00–9:00, before school starts at 9:30, and needs only 2 days.'],
      ['土曜日と 日曜日に 1日ずつ 働いて、いちばん 多く お金が もらえるのは どれですか。', ['D', 'C', 'A', 'B'],
        'Compare hours × hourly pay for one day: D is 9 hours × 1,300 yen = 11,700 yen, far more than C (5 × 1,050 = 5,250). A and B can be worked on weekends too, but give less (A 5,500, B 3,600).'],
    ],
    en: 'Part-time jobs. A: restaurant staff, 17:00–22:00 (3+ days a week), 1,100 yen an hour. B: convenience store staff, 6:00–9:00 (2+ days a week), 1,200 yen. C: bookshop staff, 10:00–15:00 (weekends only), 1,050 yen. D: helping with house moves, 8:00–17:00 (weekends only), 1,300 yen. We want people who can hold a conversation in Japanese. A and B also pay your train and bus fares.',
  },
];
