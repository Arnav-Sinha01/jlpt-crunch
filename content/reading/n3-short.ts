import type { PassageSrc } from './_schema';

// N3 読解 問題4 内容理解（短文）: notices, emails, memos and short essays, about 150–250 characters, one question.
export const passages: PassageSrc[] = [
  {
    id: 'n3-s01', kind: 'short', title: 'Email: your chair is out of stock',
    text: `件名：ご注文の商品について

山田様

このたびは、さくらネットショップをご利用いただき、ありがとうございます。
ご注文いただいたいすですが、人気があり、ただいま品切れとなっております。次に入荷するのは11月20日の予定で、お届けは11月23日ごろになります。
お待ちいただけない場合は、注文を取り消すこともできますので、11月15日までにご連絡ください。

（注1）品切れ：売れてしまって、店にないこと
（注2）入荷：店に商品が入ること`,
    qs: [['このメールでいちばん伝えたいことは何か。', ['いすは23日ごろに届くが、待てない場合は15日までに連絡してほしい。', 'いすは品切れなので、注文を取り消してほしい。', 'いすは20日に届くので、その日は家にいてほしい。', 'ほかのいすを選んで、15日までに注文し直してほしい。'],
      'The chair arrives in stock on the 20th and reaches the customer around the 23rd; cancelling is only an option (取り消すこともできます) if they can’t wait, and then they must say so by the 15th.']],
    en: 'Subject: Your order. Dear Mr/Ms Yamada, thank you for shopping at Sakura Net Shop. The chair you ordered is popular and is currently out of stock. We expect new stock on 20 November, so delivery will be around 23 November. If you cannot wait, you can cancel the order; please contact us by 15 November.',
  },
  {
    id: 'n3-s02', kind: 'short', title: 'Phones on the platform',
    text: `最近、駅のホームで歩きながらスマートフォンを見ている人をよく見かける。私も時々やってしまうが、先日、前から来た人とぶつかりそうになって、はっとした。相手が子どもやお年寄りだったら、けがをさせていたかもしれない。画面の中の情報は、立ち止まってからでも見られる。急いでいるときほど、まず周りを見ることが大切だと思う。`,
    qs: [['筆者が言いたいことは何か。', ['スマートフォンは、立ち止まってから見たほうがいい。', '駅のホームでスマートフォンを使ってはいけない。', '急いでいるときは、スマートフォンで情報を調べたほうがいい。', '子どもやお年寄りは、駅のホームで気をつけたほうがいい。'],
      '画面の中の情報は、立ち止まってからでも見られる: the screen can wait until you stop. The writer doesn’t ban phone use, and the danger is to children and old people, not something they should do.']],
    en: 'Lately I often see people walking along station platforms while looking at their phones. I do it sometimes too, but the other day I nearly bumped into someone coming the other way, and it gave me a start. If it had been a child or an elderly person, I might have hurt them. What’s on the screen can be read after you stop walking. The more of a hurry you are in, the more important it is to look around you first.',
  },
  {
    id: 'n3-s03', kind: 'short', title: 'Office notice: the new copier',
    text: `社員のみなさんへ

来週の月曜日から、3階のコピー機が新しくなります。新しいコピー機は、社員証をかざさないと使えません。社員証を忘れた場合は、総務課で一日だけ使えるカードを借りてください。
なお、カラーコピーは1枚20円かかるので、必要なときだけ使うようにしてください。

>> 総務課
（注）かざす：機械の前に出して、見せること`,
    qs: [['社員証を家に忘れた人がコピーをしたいとき、どうしなければならないか。', ['総務課でカードを借りてから、コピー機を使う。', '総務課の人にコピーをしてもらう。', '家に社員証を取りに帰る。', '1枚20円払って、コピー機を使う。'],
      '社員証を忘れた場合は、総務課で一日だけ使えるカードを借りてください. The 20 yen is the price of colour copies, not a way around the ID card.']],
    en: 'To all staff. From next Monday the copier on the third floor will be replaced. The new copier can only be used by holding your staff ID card over it. If you forget your ID card, borrow a one-day card from General Affairs. Also, colour copies cost 20 yen a sheet, so please use colour only when necessary. — General Affairs',
  },
  {
    id: 'n3-s04', kind: 'short', title: 'Why I say いただきます',
    text: `日本では、食事の前に「いただきます」と言う。子どものころは、ただのあいさつだと思っていた。しかし、大人になってから、この言葉には、料理を作ってくれた人だけでなく、食べ物になった野菜や魚の命への感謝の気持ちも入っていると聞いた。それ以来、一人で食べるときも、必ず手を合わせてから食べるようにしている。`,
    qs: [['筆者が一人のときも「いただきます」と言うようになったのはなぜか。', ['この言葉に、食べ物の命への感謝も入っていると知ったから', '料理を作ってくれた人に感謝したいから', '子どものころから、毎日言う習慣があったから', 'ただのあいさつだと思っていたから'],
      'それ以来 (since then) points back to learning that the word also thanks the lives of the vegetables and fish. Thanking the cook was already part of the meaning; what changed the writer’s habit was the new part.']],
    en: 'In Japan people say “itadakimasu” before eating. As a child I thought it was just a greeting. But as an adult I heard that the word expresses thanks not only to the person who cooked, but also to the lives of the vegetables and fish that became the food. Since then, even when I eat alone, I always put my hands together before I eat.',
  },
  {
    id: 'n3-s05', kind: 'short', title: 'Memo: copies for tomorrow’s meeting',
    text: `ジョンさん

お疲れさまです。明日の会議で使う資料ですが、10部コピーしておいてもらえますか。ただ、5ページ目のグラフの数字が先月のものになっているので、コピーする前に、私のパソコンの「会議」というフォルダにある新しい数字に直してください。
私は今日は外で打ち合わせがあり、そのまま帰ります。よろしくお願いします。

>> 林`,
    qs: [['ジョンさんがしなければならないことは何か。', ['グラフの数字を新しくしてから、資料を10部コピーする。', '資料を10部コピーしてから、グラフの数字を直す。', '林さんが帰ってから、林さんのパソコンで資料を作る。', '先月の数字を林さんに聞いて、グラフを作る。'],
      'コピーする前に…直してください: fix the numbers first, then make 10 copies. Hayashi goes straight home and the new figures are already in the folder, so there is nobody to ask.']],
    en: 'John, thanks for your hard work. Could you make ten copies of the handout for tomorrow’s meeting? But the graph on page 5 still has last month’s figures, so before copying, please update it with the new figures in the folder called “Meeting” on my computer. I have a meeting outside today and will go straight home. Thank you. — Hayashi',
  },
  {
    id: 'n3-s06', kind: 'short', title: 'Skipping rope',
    text: `私は小学生のころ、なわとびが苦手だった。友達は簡単にとべるのに、自分だけ何度も引っかかるのが恥ずかしくて、練習もしなくなった。ところが、ある日、父が「昨日より一回でも多くとべたら、それでいいじゃないか」と言った。人と比べるのをやめると、不思議と練習が楽しくなった。今でも何かがうまくいかないときは、昨日の自分と比べるようにしている。`,
    qs: [['筆者は、うまくいかないとき、どうしているか。', ['ほかの人ではなく、前の自分と比べる。', '父に相談してから、練習を始める。', '恥ずかしいので、練習をやめる。', '友達と一緒に練習する。'],
      '今でも…昨日の自分と比べるようにしている. Giving up practice is what happened before the father’s advice, not what the writer does now.']],
    en: 'In primary school I was bad at skipping rope. My friends could skip easily, but I kept catching the rope, and I was so embarrassed that I stopped practising. Then one day my father said, “If you can do even one more jump than yesterday, isn’t that enough?” When I stopped comparing myself with others, practising strangely became fun. Even now, when something isn’t going well, I compare myself with who I was yesterday.',
  },
  {
    id: 'n3-s07', kind: 'short', title: 'Notice: the water will be off',
    text: `さくらマンションにお住まいの皆様

水道管の工事のため、次の時間、水が出なくなります。
日時：6月12日（水）9:00～15:00
工事の前に、必要な水をためておいてください。工事が終わった後、しばらく水がにごることがあります。その場合は、きれいになるまで水を出したままにしてください。

>> 管理会社
（注）にごる：水などが、すきとおらなくなること`,
    qs: [['工事が終わった後、水がきれいでないときは、どうすればいいか。', ['きれいになるまで、水を出し続ける。', '管理会社に連絡する。', 'ためておいた水を使う。', 'しばらく水を使わないで待つ。'],
      'その場合は、きれいになるまで水を出したままにしてください: keep the tap running until the water is clear. Waiting with the tap off is the tempting wrong answer. Stored water is for during the work.']],
    en: 'To the residents of Sakura Mansion. Because of work on the water pipes, the water will be off at the following time: Wednesday 12 June, 9:00–15:00. Please store the water you need before the work. After the work, the water may be cloudy for a while. If so, leave the tap running until it runs clear. — The management company',
  },
  {
    id: 'n3-s08', kind: 'short', title: 'てまえどり: take from the front',
    text: `最近、スーパーやコンビニで「てまえどり」という言葉を見るようになった。商品を買うとき、たなの奥にある新しいものではなく、手前にある、賞味期限が近いものから選ぼうという呼びかけだ。期限が近い商品が売れ残ると、まだ食べられるのに捨てられてしまう。一人一人が手前から取るだけで、捨てられる食べ物を減らすことができるのだ。

（注）賞味期限：おいしく食べられる期限`,
    qs: [['「てまえどり」をすると、どうなるか。', ['捨てられる食べ物が少なくなる。', '新しい商品が早く売れる。', '店のたなが、きれいになる。', '賞味期限が長くなる。'],
      'The last sentence: 手前から取るだけで、捨てられる食べ物を減らすことができる. Buying the items nearest their date means fewer are thrown away unsold.']],
    en: 'Recently I have started seeing the word “temaedori” in supermarkets and convenience stores. It is a call to choose, when you shop, not the fresher items at the back of the shelf but the ones at the front whose best-before date is closer. If items near their date go unsold, they are thrown away even though they can still be eaten. Simply by each person taking from the front, we can reduce the food that is thrown away.',
  },
  {
    id: 'n3-s09', kind: 'short', title: 'Email: rain on the trip',
    text: `さくらへ

来週の旅行のことだけど、天気予報を見たら、土曜日は大雨になりそうなんだ。山に登るのは危ないから、日曜日に変えない？ 日曜日なら晴れるみたい。
ホテルは土曜日の夜で予約してあるけど、一日ずらせるかどうか、私がホテルに聞いてみるね。返事、待ってるね。

>> まき
（注）ずらす：少し動かして、時間や場所を変えること`,
    qs: [['まきさんは、これから何をするか。', ['ホテルの予約を一日ずらせるか聞く。', '土曜日のホテルの予約を取り消す。', '天気予報を見て、さくらさんに連絡する。', '日曜日に泊まれるホテルを探す。'],
      '私がホテルに聞いてみるね: Maki will ask the hotel whether the booking can move a day. She has already checked the forecast, and she isn’t cancelling or looking for a new hotel.']],
    en: 'Sakura, about next week’s trip: I checked the forecast and it looks like there’ll be heavy rain on Saturday. Climbing the mountain would be dangerous, so shall we change to Sunday? It sounds like Sunday will be sunny. The hotel is booked for Saturday night, but I’ll ask them whether we can move it by a day. Waiting for your reply! — Maki',
  },
  {
    id: 'n3-s10', kind: 'short', title: 'Why I still buy paper books',
    text: `電子書籍は便利だ。{何百冊|なんびゃくさつ}もの本を小さな端末に入れて持ち歩ける。それでも私は、紙の本を買うことが多い。紙の本は、どこまで読んだかが厚さで分かるし、気になったページにすぐ戻れる。何より、本だなに並んだ背表紙を見ると、その本を読んだころの自分を思い出せるのがいい。

（注1）端末：ここでは、本を読むための小さな機械
（注2）背表紙：本だなに並べたときに見える、本の横の部分`,
    qs: [['筆者が紙の本を選ぶ理由として、合わないものはどれか。', ['たくさんの本を持ち歩けるから', 'どこまで読んだかが分かるから', '気になったページにすぐ戻れるから', 'その本を読んだころの自分を思い出せるから'],
      'This asks for the one that is NOT a reason (合わないもの). Carrying hundreds of books is the merit of e-books in the first sentence; the other three are the writer’s reasons for paper.']],
    en: 'E-books are convenient. You can carry hundreds of books around in one small device. Even so, I usually buy paper books. With a paper book you can tell how far you’ve read from the thickness, and you can go straight back to a page that interested you. Above all, I like how seeing the spines lined up on the shelf brings back who I was when I read each book.',
  },
  {
    id: 'n3-s11', kind: 'short', title: 'University notice: bicycle parking',
    text: `学生のみなさんへ

最近、駐輪場以外の場所に自転車をとめる学生が増えています。通る人のじゃまになるだけでなく、救急車が入れなくなるかもしれません。
来月1日から、決められた場所以外にとめてある自転車には注意の紙をはり、3日たっても動かされていない場合は、学校が預かります。預かった自転車は、学生課で手続きをすれば返します。

>> 学生課
（注）駐輪場：自転車をとめる場所`,
    qs: [['来月から、駐輪場以外に自転車をとめると、どうなるか。', ['まず注意の紙がはられ、3日たってもそのままだと、学校が預かる。', 'すぐに学校が自転車を預かる。', 'すぐに学生課に呼ばれて、注意される。', '救急車のじゃまになるので、すぐに動かされる。'],
      'First a warning slip, then if the bike still hasn’t moved after 3 days, the school takes it (預かります); you get it back by doing the paperwork at Student Affairs. Nothing happens “immediately”.']],
    en: 'To all students. Recently more students are leaving bicycles outside the bicycle parking area. This gets in the way of people walking by, and ambulances may not be able to get in. From the first of next month, bicycles left outside the designated areas will get a warning slip, and if they have not been moved after three days, the university will take them into custody. You can get your bicycle back by completing the procedure at the Student Affairs office.',
  },
  {
    id: 'n3-s12', kind: 'short', title: 'A day with my phone off',
    text: `先週末、思い切ってスマートフォンの電源を一日切ってみた。最初は、何か大事な連絡が来ていないか気になって落ち着かなかった。しかし、昼過ぎになると、そんな心配も消え、久しぶりに一冊の本を最後まで読むことができた。夜、電源を入れると、メッセージは三通だけで、どれも急ぎのものではなかった。私はいつも、必要のないことに時間を使っていたのかもしれない。`,
    qs: [['筆者は、電源を入れたとき、どう思ったか。', ['いつも、必要のないことに時間を使っていたのかもしれない。', '大事な連絡が来ていたので、電源を切らなければよかった。', 'メッセージが少なかったので、さびしくなった。', 'スマートフォンがないと、本も読めない。'],
      'Only three messages, none urgent, so the last sentence reflects that the writer may have been spending time on unnecessary things. The worry about missing something important disappeared by the afternoon.']],
    en: 'Last weekend I took the plunge and switched my phone off for a whole day. At first I was restless, wondering whether some important message had arrived. But by early afternoon that worry had gone, and for the first time in ages I read a whole book to the end. In the evening, when I switched the phone back on, there were only three messages, and none of them was urgent. Maybe I had always been spending my time on things I didn’t need.',
  },
  {
    id: 'n3-s13', kind: 'short', title: 'New Year holiday notice',
    text: `お客様へ

いつもご利用いただき、ありがとうございます。年末年始のお休みについてお知らせします。
12月29日（金）から1月3日（水）まで、お電話での受付をお休みします。この期間にいただいたメールには、1月4日（木）から順番にお返事いたします。
なお、ホームページからのご注文は、休み中も受け付けておりますが、商品の発送は1月5日（金）以降となります。

（注）発送：商品を送ること`,
    qs: [['12月30日にホームページで商品を注文すると、どうなるか。', ['注文はできるが、商品が送られるのは1月5日以降になる。', '注文はできず、1月4日から受け付けられる。', '注文はできるが、1月4日に電話で確かめなければならない。', '注文した商品は、12月30日に送られる。'],
      'なお…ご注文は、休み中も受け付けております…発送は1月5日（金）以降: you can order during the break, but shipping waits until the 5th. The 4th is when emails get answered.']],
    en: 'To our customers. Thank you for your continued custom. Here are our year-end holidays. From Friday 29 December to Wednesday 3 January, phone support will be closed. Emails received during this period will be answered in order from Thursday 4 January. Orders from our website are accepted during the holidays, but items will be shipped from Friday 5 January onwards.',
  },
  {
    id: 'n3-s14', kind: 'short', title: 'The bus that stopped again',
    text: `雨の日の朝、バス停で並んでいると、目の前でバスのドアが閉まってしまった。仕方なく次のバスを待とうとすると、バスが少し先で止まり、[1:もう一度ドアが{開|あ}いた]。運転手さんが、走ってくる高校生に気がついたのだ。私も一緒に乗せてもらい、学校にも会社にも間に合った。ほんの数秒のことだが、その日は一日中、温かい気持ちで過ごすことができた。`,
    qs: [['①もう一度ドアが{開|あ}いたとあるが、なぜか。', ['運転手さんが、走ってくる高校生に気がついたから', '筆者が、バスのドアをたたいたから', '雨が降っていて、バス停に人が多かったから', 'バスが故障して、止まってしまったから'],
      'The next sentence explains it with のだ: 運転手さんが、走ってくる高校生に気がついたのだ. The writer just got on as well.']],
    en: 'One rainy morning, as I was queuing at the bus stop, the bus doors closed right in front of me. As I resigned myself to waiting for the next bus, it stopped a little way ahead and the doors opened again. The driver had noticed a high-school student running for it. I was let on too, and both of us made it on time, to school and to work. It was only a few seconds, but I spent the whole day feeling warm inside.',
  },
  {
    id: 'n3-s15', kind: 'short', title: 'すみません instead of thank you',
    text: `「すみません」は便利な言葉だ。謝るときだけでなく、人を呼ぶときや、何かをしてもらったときのお礼にも使われる。たとえば、道で落とした物を拾ってもらったとき、「ありがとう」の代わりに「すみません」と言う人は多い。相手に手間をかけさせて申し訳ない、という気持ちが入っているからだ。`,
    qs: [['物を拾ってもらったとき、「すみません」と言う人が多いのはなぜか。', ['相手に手間をかけさせて、悪いと思う気持ちがあるから', '「ありがとう」より、ていねいな言葉だから', '相手を呼ぶときに使う言葉だから', '物を落としたことを謝りたいから'],
      'The からだ sentence at the end: the speaker feels bad for having troubled the other person (手間をかけさせて申し訳ない). It is not an apology for dropping the thing.']],
    en: '“Sumimasen” is a handy word. It is used not only to apologise but also to call someone, and to thank someone for doing something for you. For example, when someone picks up something you dropped in the street, many people say “sumimasen” instead of “arigatou”. That is because it carries the feeling of being sorry for having put the other person to trouble.',
  },
  {
    id: 'n3-s16', kind: 'short', title: 'Share house: the fridge rule',
    text: `シェアハウスのみなさんへ

最近、台所の冷蔵庫に、名前の書いていない食べ物が増えています。だれのものか分からず、捨てていいのか困っています。
これからは、冷蔵庫に入れるものには、必ず名前と日付を書いてください。日付から1週間たったものは、毎週日曜日の夜に捨てます。しょうゆなど、みんなで使うものは、ドアのポケットに入れてください。

>> 管理人　佐藤`,
    qs: [['冷蔵庫に自分の食べ物を入れるとき、どうしなければならないか。', ['名前と日付を書いてから入れる。', '1週間以内に食べ終わる。', '日曜日の夜に入れる。', 'ドアのポケットに入れる。'],
      '必ず名前と日付を書いてください. One week is when unlabelled-by-then food gets thrown out; the door pocket is for shared things like soy sauce, not your own food.']],
    en: 'To everyone in the share house. Lately there has been more food in the kitchen fridge with no name on it. We can’t tell whose it is and don’t know whether we may throw it away. From now on, please always write your name and the date on anything you put in the fridge. Anything more than a week past its date will be thrown out every Sunday night. Shared things such as soy sauce go in the door pockets. — Sato, house manager',
  },
];
