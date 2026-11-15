import type { PassageSrc } from './_schema';

// N3 読解 問題5 内容理解（中文）: essays of about 350 characters, three questions, usually on underlined parts.
export const passages: PassageSrc[] = [
  {
    id: 'n3-m01', kind: 'mid', title: 'Queuing for ramen',
    text: `日本に来て驚いたことの一つは、人々がよく並ぶことだ。駅のホームでは、電車のドアが止まる位置にきれいに列ができている。人気のラーメン屋の前で、一時間以上並んでいる人たちを見たこともある。

私の国では、列はあまりきれいではない。正直に言うと、[1:最初は少しばかばかしいと思っていた]。おいしい物を食べるためでも、一時間も待つのは時間のむだだと感じたからだ。

ところが、ある日、友人に誘われて、私もその店に並んでみた。待っている間、友人と話したり、前に並んでいる人が店の歴史を教えてくれたりして、思ったより早く時間が過ぎた。やっと食べたラーメンは、確かにおいしかった。しかし、それ以上に、[2:みんなで同じものを待つ時間そのものが楽しかった]のだ。今では、並ぶことも食事の一部なのかもしれないと思っている。`,
    qs: [
      ['①最初は少しばかばかしいと思っていたとあるが、なぜか。', ['食べるために長い時間待つのは、時間のむだだと思ったから', '日本の列は、きれいすぎると思ったから', 'その店のラーメンは、おいしくないと思ったから', '自分の国では、並ぶ人がいないから'],
        'The next sentence gives the reason with ～からだ: waiting a whole hour, even for good food, felt like a waste of time.'],
      ['②みんなで同じものを待つ時間そのものが楽しかったとあるが、どうしてそう感じたのか。', ['待っている間に、友人や前の人と話ができたから', 'ラーメンが思ったより早く出てきたから', '店の人が、店の歴史を教えてくれたから', '一時間以上並んだのは初めてだったから'],
        'While waiting the writer chatted with the friend, and the person in front (not the shop staff) told them the shop’s history, so time passed quickly.'],
      ['筆者は今、並ぶことについてどう考えているか。', ['並ぶことも、食事の楽しみの一部かもしれない。', 'おいしい物のためなら、並ぶのはしかたがない。', '並ぶのは時間のむだなので、やめたほうがいい。', '日本人には、並ぶのが好きな人が多い。'],
        'The last sentence: 並ぶことも食事の一部なのかもしれない. “Waste of time” was the writer’s first opinion, not the current one.'],
    ],
    en: 'One of the things that surprised me when I came to Japan is how often people queue. On station platforms, neat lines form exactly where the train doors will stop. I have even seen people queuing for over an hour outside a popular ramen shop. In my country, queues are not very orderly. To be honest, at first I thought it was a little silly, because even for good food, waiting a whole hour felt like a waste of time. But one day a friend invited me and I tried queuing at that shop myself. While we waited, I talked with my friend and the person in front of us told us the history of the shop, so the time passed faster than I expected. The ramen we finally ate was certainly delicious. But even more than that, the time spent waiting for the same thing together was itself enjoyable. Now I think queuing may be part of the meal.',
  },
  {
    id: 'n3-m02', kind: 'mid', title: 'Grandmother’s letters',
    text: `先日、祖母から手紙が届いた。祖母はスマートフォンを持っていないので、いつも便せんに手書きで書いてくる。字は少しふるえていて、読みにくいところもある。それでも私は、メールより祖母の手紙が届くほうがずっとうれしい。

手紙には、庭の花が咲いたことや、近所のねこの話など、[1:小さな出来事]がたくさん書かれている。メールなら{一行|いちぎょう}で済むようなことだ。しかし、祖母がそれを書くために机に向かい、ペンを持っていた時間を想像すると、一文字一文字が大切に思えてくる。

そこで私も、返事は手紙で書くことにした。いざ書いてみると、漢字を思い出せなかったり、書き直したりして、一枚書くのに一時間以上かかった。[2:手紙を書くことは、相手のために自分の時間を使うことなのだ]と、そのとき分かった。

（注）便せん：手紙を書くための紙`,
    qs: [
      ['①小さな出来事の例として、文章にあるものはどれか。', ['庭の花が咲いたこと', '祖母がスマートフォンを買ったこと', '祖母の字がふるえていること', '筆者が漢字を思い出せなかったこと'],
        'The examples come right before the underline: 庭の花が咲いたことや、近所のねこの話. The grandmother doesn’t own a smartphone.'],
      ['筆者が祖母の手紙をうれしいと思うのはなぜか。', ['祖母が自分のために時間を使って書いてくれたことが分かるから', 'メールより読みやすいから', '祖母の字がきれいだから', '手紙には大切な連絡が書いてあるから'],
        'Imagining the time she spent at the desk with a pen makes each character feel precious. The letters are actually hard to read and full of small news, not important messages.'],
      ['②手紙を書くことは、相手のために自分の時間を使うことなのだとあるが、筆者はなぜそう思ったのか。', ['自分で手紙を書いてみて、とても時間がかかったから', '祖母が手紙にそう書いていたから', 'メールなら{一行|いちぎょう}で済むから', '祖母が返事を待っていたから'],
        'いざ書いてみると…一時間以上かかった…そのとき分かった: the writer realised it by writing a letter and seeing how long it took.'],
    ],
    en: 'The other day a letter arrived from my grandmother. She doesn’t have a smartphone, so she always writes by hand on letter paper. Her writing is a little shaky and some parts are hard to read. Even so, I’m much happier to get a letter from her than an email. Her letters are full of small events: the flowers in her garden blooming, stories about a neighbour’s cat. Things an email would cover in one line. But when I imagine the time she spent sitting at her desk, pen in hand, writing them, each character feels precious. So I decided to write my replies as letters too. When I actually tried, I couldn’t remember kanji and kept rewriting, and one page took more than an hour. That’s when I understood that writing a letter means spending your own time for the other person.',
  },
  {
    id: 'n3-m03', kind: 'mid', title: 'Moving to a small town',
    text: `都会の会社に勤める田中さんは、三年前、家族と一緒に山の近くの小さな町に引っ越した。会社に行くのは月に二回だけで、ほかの日は家でパソコンを使って仕事をしている。

引っ越した理由は、子どもを自然の中で育てたかったからだ。[1:最初は不安もあった]。町には大きな病院もコンビニもなく、近所の人と仲良くなれるかどうかも分からなかった。しかし、町の人たちは、引っ越してきた田中さん一家に野菜を持ってきてくれたり、祭りに誘ってくれたりした。

今、田中さんは週末になると、町の人と一緒に古い道の掃除をしている。「都会にいたころは、隣にだれが住んでいるかも知らなかった。ここでは、[2:自分も町の一人だと感じられる]」と田中さんは話す。`,
    qs: [
      ['田中さんが引っ越したのはなぜか。', ['子どもを自然の多い所で育てたかったから', '会社に行かなくてもよくなったから', '町の人に誘われたから', '大きな病院の近くに住みたかったから'],
        '引っ越した理由は、子どもを自然の中で育てたかったからだ. Working from home makes it possible, but it is not the reason given; the town has no big hospital at all.'],
      ['①最初は不安もあったとあるが、何が不安だったのか。', ['近所の人と仲良くなれるかどうか', '家でパソコンを使って仕事ができるかどうか', '子どもが学校に行けるかどうか', '野菜が手に入るかどうか'],
        'The next sentence lists the worries: no big hospital or convenience store, and not knowing whether they could get on with the neighbours.'],
      ['②自分も町の一人だと感じられるとあるが、それはどうしてか。', ['町の人と一緒に、町のための活動をしているから', '町の人から野菜をもらえるから', '隣の人と同じ会社で働いているから', '月に二回しか会社に行かないから'],
        'The paragraph before the quote: at weekends he cleans the old roads together with the townspeople. Taking part in the town’s work is what makes him feel he belongs.'],
    ],
    en: 'Mr Tanaka, who works for a company in the city, moved with his family to a small town near the mountains three years ago. He goes to the office only twice a month and works from home on his computer the rest of the time. He moved because he wanted to raise his children surrounded by nature. At first he had worries too. The town had no big hospital and no convenience store, and he didn’t know whether they would get on with the neighbours. But the townspeople brought vegetables to the newly arrived Tanaka family and invited them to the festival. Now, at weekends, Mr Tanaka cleans the old roads together with the townspeople. “When I lived in the city, I didn’t even know who lived next door. Here, I can feel that I’m one of the town too,” he says.',
  },
  {
    id: 'n3-m04', kind: 'mid', title: 'Piano at forty',
    text: `四十歳を過ぎてから、ピアノを習い始めた。子どものころから弾いてみたかったが、家にピアノがなく、ずっとあきらめていたのだ。

レッスンに通い始めて驚いたのは、[1:指が思うように動かない]ことだった。先生の手を見ると簡単そうなのに、自分がやると、右手と左手が同じ動きをしてしまう。小学生の生徒たちが、私より何倍も早く上手になっていくのを見て、何度もやめようと思った。

そんなとき、先生が「大人は、子どもより練習の意味を考えられるのが強みですよ」と言ってくれた。それからは、ただくり返すのではなく、どこが難しいのかを考えて、そこだけをゆっくり練習するようにした。すると、少しずつだが、{弾|ひ}ける曲が増えてきた。今の目標は、来年の発表会で一曲を最後まで弾くことだ。`,
    qs: [
      ['筆者が子どものころピアノを習わなかったのはなぜか。', ['家にピアノがなかったから', 'ピアノに興味がなかったから', '指がうまく動かなかったから', '近くに先生がいなかったから'],
        '子どものころから弾いてみたかったが、家にピアノがなく…あきらめていた. The writer was interested; the finger trouble came much later.'],
      ['①指が思うように動かないとあるが、どういうことか。', ['右手と左手で違う動きをしたいのに、同じ動きになってしまう。', '先生の手が速すぎて、よく見えない。', '子どもより指が短いので、弾けない。', '練習しすぎて、指が痛い。'],
        'The next sentence explains: when the writer plays, the right and left hands end up making the same movement.'],
      ['先生の言葉を聞いてから、筆者はどう練習するようになったか。', ['難しい所を考えて、そこをゆっくり練習する。', '小学生の生徒と一緒に練習する。', '同じ曲を何度もくり返して練習する。', '発表会の曲だけを練習する。'],
        'ただくり返すのではなく、どこが難しいのかを考えて、そこだけをゆっくり練習する. Simple repetition is what the writer stopped doing.'],
    ],
    en: 'I started learning the piano after turning forty. I had wanted to play since I was a child, but we had no piano at home, so I had long given up. What surprised me when I started lessons was that my fingers wouldn’t move the way I wanted. Watching the teacher’s hands, it looked easy, but when I tried, my right and left hands made the same movements. Seeing the primary-school pupils improve many times faster than me, I thought about quitting again and again. Then my teacher said, “Adults have the advantage of being able to think about what their practice is for.” After that, instead of just repeating, I thought about which part was difficult and practised only that part, slowly. Little by little, the number of pieces I could play grew. My goal now is to play one piece all the way through at next year’s recital.',
  },
  {
    id: 'n3-m05', kind: 'mid', title: 'The little bookshop',
    text: `私の町の駅前に、小さな本屋がある。店に置いてある本の数は、大きな書店の十分の一もない。それなのに、この店にはいつも客が絶えない。

理由は、店主の選ぶ本にある。店主は、売れている本を並べるのではなく、自分で読んでおもしろいと思った本だけを並べている。それぞれの本には、店主が手書きで書いた短い紹介のカードがついている。[1:このカード]を読むのが楽しみで、来る客も多い。

私も先月、カードに引かれて、ふだんなら手に取らないような歴史の本を買った。読んでみると、思っていたよりずっとおもしろかった。インターネットで本を買うと、自分の好きな種類の本ばかりすすめられる。[2:この店は、私に新しい世界を見せてくれる場所なのだ]。

（注）絶えない：なくならない、いつもある`,
    qs: [
      ['この本屋に、いつも客が多いのはなぜか。', ['店主が自分で選んだ本を、紹介のカードと一緒に並べているから', '大きな書店より本の数が多いから', '売れている本がたくさん置いてあるから', '駅の前にあって、便利だから'],
        '理由は、店主の選ぶ本にある: the owner stocks only books he enjoyed, each with a handwritten card. The shop has a tenth of a big store’s books and deliberately avoids bestsellers.'],
      ['①このカードとは、どんなカードか。', ['店主が本を紹介するために書いたカード', '客が本の感想を書いたカード', '本の値段が書いてあるカード', '店主が客に送ったカード'],
        'このカード points back to the sentence before: 店主が手書きで書いた短い紹介のカード.'],
      ['②この店は、私に新しい世界を見せてくれる場所なのだとあるが、なぜそう言えるのか。', ['ふだんは選ばない種類の本と出会えるから', 'インターネットより本が安いから', '自分の好きな種類の本をすすめてくれるから', '歴史の本がたくさんあるから'],
        'The writer bought a history book they would never normally pick up, and enjoyed it. Recommending your usual favourites is what the internet does, the opposite of this shop.'],
    ],
    en: 'In front of the station in my town there is a small bookshop. It holds less than a tenth of the books a big bookstore has. Even so, it is never short of customers. The reason lies in the books the owner chooses. Instead of stocking bestsellers, he shelves only books he has read himself and found interesting. Each book has a short handwritten card from the owner introducing it. Many customers come because they look forward to reading these cards. Last month I, too, was drawn in by a card and bought a history book I would normally never pick up. When I read it, it was far more interesting than I expected. When you buy books online, you only get recommended the kinds of books you already like. This shop is a place that shows me new worlds.',
  },
  {
    id: 'n3-m06', kind: 'mid', title: 'Making my own lunch',
    text: `去年から、毎朝自分で弁当を作っている。きっかけは、会社の近くの店で昼ご飯を買うと、一か月で二万円近く使っていると気づいたことだ。

初めは前の日の夕食の残りを詰めるだけだったが、だんだん慣れてくると、おかずを工夫するのが楽しくなってきた。週末に野菜をまとめて切って冷凍しておけば、朝は十五分ほどで作れる。

節約のつもりで始めた弁当だが、思いがけない良いこともあった。同僚が私の弁当を見て、「おいしそうですね」と話しかけてくれるようになったのだ。今では、昼休みに何人かで弁当を見せ合いながら、作り方を教え合っている。[1:お金だけでなく、人とのつながりも手に入れた]のである。`,
    qs: [
      ['筆者が弁当を作り始めたのはなぜか。', ['昼ご飯にお金を使いすぎていると気づいたから', '会社の近くに店がなかったから', '料理を習いたかったから', '同僚に弁当をすすめられたから'],
        'きっかけは…一か月で二万円近く使っていると気づいたこと. There are shops near the office; that’s where the money went.'],
      ['朝、短い時間で弁当を作るために、筆者はどうしているか。', ['週末に野菜を切って、冷凍しておく。', '前の日の夕食をたくさん作っておく。', '同僚と一緒に作る。', 'おかずの数を少なくする。'],
        '週末に野菜をまとめて切って冷凍しておけば、朝は十五分ほどで作れる. Leftovers were only how the writer started.'],
      ['①お金だけでなく、人とのつながりも手に入れたとあるが、どういうことか。', ['弁当のおかげで、節約できたうえに、同僚と親しくなれた。', '弁当を同僚に売って、お金をもらった。', '同僚とお金を出し合って、弁当を作った。', '料理の先生と知り合いになった。'],
        'The lunches saved money, and colleagues started talking about them, so now they swap lunches and recipes. 手に入れた here means “gained”.'],
    ],
    en: 'Since last year I have been making my own lunch every morning. It started when I realised I was spending nearly 20,000 yen a month buying lunch at shops near the office. At first I just packed leftovers from the previous night’s dinner, but as I got used to it, coming up with side dishes became fun. If I cut vegetables in bulk at the weekend and freeze them, I can make lunch in about fifteen minutes in the morning. I started making lunches to save money, but something unexpectedly good happened too. Colleagues saw my lunch box and started saying, “That looks delicious.” Now at lunchtime several of us show each other our lunches and swap recipes. I gained not only money but also connections with people.',
  },
  {
    id: 'n3-m07', kind: 'mid', title: 'Volunteering at a children’s cafeteria',
    text: `大学二年生の春から、近所の「子ども食堂」でボランティアをしている。子ども食堂は、地域の子どもたちが安く、または無料で夕食を食べられる場所だ。親が仕事で帰りが遅い家の子どもや、一人で食事をすることが多い子どもが来る。

最初、私の仕事は料理を運んだり、皿を洗ったりすることだった。[1:子どもたちはなかなか話しかけてくれず]、私も何を話せばいいか分からなかった。そこで、食事の後に宿題を手伝うことにした。一緒に問題を考えるうちに、子どもたちは学校のことや友達のことを話してくれるようになった。

先日、ある男の子が「ここに来ると、家族みたいでうれしい」と言った。食事を出すだけではなく、だれかと一緒に過ごす時間を作ることが、この場所のいちばん大切な役割なのだと思う。`,
    qs: [
      ['子ども食堂に来るのは、どんな子どもか。', ['一人で食事をすることが多い子ども', '料理を習いたい子ども', '宿題が分からない子どもだけ', 'ボランティアをしたい子ども'],
        'The first paragraph: children whose parents come home late from work, or who often eat alone. Homework help was something the writer added later.'],
      ['①子どもたちはなかなか話しかけてくれずとあるが、そのあと筆者は何をしたか。', ['食事の後に、子どもたちの宿題を手伝った。', '料理を運ぶ仕事をやめた。', '子どもたちに自分の学校の話をした。', 'ほかのボランティアに相談した。'],
        'そこで、食事の後に宿題を手伝うことにした: そこで (so, in that situation) introduces what the writer did about it.'],
      ['筆者は、子ども食堂のいちばん大切な役割は何だと考えているか。', ['子どもたちが、だれかと一緒に過ごせる時間を作ること', '子どもたちに、安く夕食を出すこと', '子どもたちに、勉強を教えること', '親の代わりに、料理を作ること'],
        '食事を出すだけではなく、だれかと一緒に過ごす時間を作ることが…いちばん大切な役割. だけではなく puts the cheap meals second.'],
    ],
    en: 'Since the spring of my second year at university, I have been volunteering at a local “children’s cafeteria”: a place where local children can eat dinner cheaply or for free. Children come whose parents get home late from work, or who often eat alone. At first my job was carrying food and washing plates. The children hardly ever spoke to me, and I didn’t know what to say either. So I decided to help with homework after the meal. As we worked out problems together, the children began telling me about school and their friends. The other day a boy said, “When I come here it’s like being with family, and I’m happy.” I think the most important role of this place is not just serving food, but creating time to spend with someone.',
  },
  {
    id: 'n3-m08', kind: 'mid', title: 'Repairing the kettle',
    text: `先日、十年使っている電気ポットが動かなくなった。新しいのを買おうと思って店に行くと、同じようなポットが二千円ほどで売っていた。修理に出すと、もっとお金がかかるかもしれない。それでも私は、[1:修理を頼むことにした]。

このポットは、一人暮らしを始めたとき、母が買ってくれたものだ。毎朝これでお湯をわかして、お茶を飲んできた。ただの道具だが、捨てるのは自分の思い出の一部を捨てるような気がしたのだ。

一週間後、ポットは直って戻ってきた。修理代は{三千円|さんぜんえん}で、新しいものを買うより高かった。しかし、私は少しも損をしたとは思わない。物を長く使うことは、その物と過ごした時間を大切にすることでもあると思うからだ。`,
    qs: [
      ['①修理を頼むことにしたとあるが、なぜか。', ['母が買ってくれたポットで、思い出があるから', '新しいポットより修理のほうが安いから', '店に同じようなポットが売っていなかったから', 'ポットがまだ新しかったから'],
        'The next paragraph explains with のだ: it was a present from the writer’s mother, and throwing it away felt like throwing away memories. Repair was actually more expensive.'],
      ['修理代について、正しいものはどれか。', ['新しいポットを買うより、千円高かった。', '新しいポットを買うより、安かった。', '新しいポットを買うのと、同じだった。', '修理代はかからなかった。'],
        'Repair cost 3,000 yen; a similar new one was about 2,000 yen, so 1,000 yen more.'],
      ['筆者の考えに合うのはどれか。', ['物を長く使うことは、その物と過ごした時間を大切にすることだ。', '古い物は、すぐに新しい物に買いかえたほうがいい。', '修理はお金がかかるので、しないほうがいい。', '母からもらった物は、使わずにしまっておいたほうがいい。'],
        'The final ～からだ sentence states the writer’s view: using things for a long time also values the time spent with them.'],
    ],
    en: 'The other day the electric kettle I have used for ten years stopped working. I went to a shop planning to buy a new one, and a similar kettle was on sale for about 2,000 yen. Getting it repaired might cost more. Even so, I decided to have it repaired. My mother bought me this kettle when I started living alone. Every morning I have boiled water in it and made tea. It is just a tool, but throwing it away felt like throwing away part of my memories. A week later the kettle came back repaired. The repair cost 3,000 yen, more than buying a new one. But I don’t feel I lost out at all, because I think using things for a long time also means valuing the time you have spent with them.',
  },
  {
    id: 'n3-m09', kind: 'mid', title: 'Teaching starts with listening',
    text: `大学生のころ、中学生に数学を教えるアルバイトをしていた。最初のころ、私は一生懸命説明した。分かりやすく話せば、生徒は理解できるはずだと思っていたのだ。ところが、生徒の成績はなかなか上がらなかった。

ある日、ベテランの先生に相談すると、「説明する前に、まず生徒に説明させてみたら？」と言われた。次の授業で、問題の解き方を生徒に話してもらうと、[1:私が思ってもいなかったところで、生徒がつまずいていることが分かった]。私は、生徒がどこが分からないのかを知らないまま、自分が説明したいことを話していただけだったのだ。

それからは、生徒の話を聞く時間を増やした。すると、生徒は少しずつ自分から質問するようになり、成績も上がっていった。教えることは、まず聞くことから始まるのだと思う。

（注）つまずく：ここでは、うまく先へ進めなくなること`,
    qs: [
      ['筆者は最初、どのように教えていたか。', ['自分で一生懸命説明していた。', '生徒に問題を説明させていた。', '生徒の質問に答えていた。', 'ベテランの先生と一緒に教えていた。'],
        '最初のころ、私は一生懸命説明した. Having the pupil explain was the veteran teacher’s later advice.'],
      ['①私が思ってもいなかったところで、生徒がつまずいていることが分かったとあるが、それはなぜ分かったのか。', ['生徒に問題の解き方を話してもらったから', '生徒のテストの点数を見たから', 'ベテランの先生に教えてもらったから', '生徒が自分から質問してきたから'],
        'The same sentence begins 問題の解き方を生徒に話してもらうと: hearing the pupil explain revealed the problem. The pupil started asking questions only later.'],
      ['筆者の考えに合うのはどれか。', ['教えるときは、まず生徒の話を聞くことが大切だ。', '分かりやすく説明すれば、生徒は理解できる。', '生徒には、できるだけ質問させないほうがいい。', 'ベテランの先生に相談すれば、成績は上がる。'],
        'The last sentence: 教えることは、まず聞くことから始まる. “Explain clearly and they’ll understand” is the belief the writer gave up.'],
    ],
    en: 'At university I had a part-time job teaching maths to junior-high pupils. At first I explained things very hard. I thought that if I spoke clearly enough, the pupils would surely understand. But their marks hardly went up. One day I asked a veteran teacher for advice and was told, “Before you explain, why not have the pupil explain first?” In the next lesson, when I had a pupil talk me through how to solve a problem, I found out the pupil was stuck at a point I had never imagined. I had just been talking about what I wanted to explain, without knowing what the pupil didn’t understand. After that I spent more time listening to the pupils. Little by little they began asking questions on their own, and their marks rose too. I think teaching starts with listening.',
  },
  {
    id: 'n3-m10', kind: 'mid', title: 'Rest is part of the job',
    text: `私は以前、休むことが苦手だった。仕事が終わらないと、昼休みも机の前でパンを食べながらパソコンに向かっていた。休むのは時間がもったいないと思っていたのだ。

ところが、ある時期から、午後になるとミスが増えるようになった。簡単な計算を間違えたり、メールを送る相手を間違えたりした。心配した上司に言われて、昼休みには会社の外を少し歩くことにした。

初めは落ち着かなかったが、{十分|じゅっぷん}歩くだけで頭がすっきりすることに気がついた。午後のミスは減り、仕事も以前より早く終わるようになった。忙しいときほど、休む時間を作ったほうがいい。[1:休むことも、仕事の一部なのだ]。`,
    qs: [
      ['筆者は以前、昼休みにどうしていたか。', ['机の前でパンを食べながら、仕事をしていた。', '会社の外を歩いていた。', '上司と一緒に昼ご飯を食べていた。', '休まずに、早く家に帰っていた。'],
        '昼休みも机の前でパンを食べながらパソコンに向かっていた. Walking outside is what the writer does now.'],
      ['筆者が昼休みに外を歩くようになったのはなぜか。', ['ミスが増えたのを心配した上司に言われたから', '外でパンを食べたかったから', '計算が苦手だったから', '午後の仕事が少なかったから'],
        '心配した上司に言われて…歩くことにした: the boss, worried about the rising mistakes, told the writer to.'],
      ['①休むことも、仕事の一部なのだとあるが、筆者がそう考えるのはなぜか。', ['休むと頭がすっきりして、仕事がうまく進むから', '休まないと、上司にしかられるから', '歩くことは、体にいいから', '昼休みは、仕事の時間に入っているから'],
        'After walking, the writer’s head cleared, mistakes dropped and work finished faster. Rest improves the work itself.'],
    ],
    en: 'I used to be bad at resting. When my work wasn’t finished, I would spend even my lunch break at my desk, eating bread in front of the computer. I thought resting was a waste of time. But at one point I began making more mistakes in the afternoons. I got simple calculations wrong and sent emails to the wrong people. My boss was worried and told me to take a short walk outside the office at lunchtime. At first I felt restless, but I noticed that just ten minutes of walking cleared my head. My afternoon mistakes went down, and I finished work sooner than before. The busier you are, the more you should make time to rest. Resting is part of the job too.',
  },
];
