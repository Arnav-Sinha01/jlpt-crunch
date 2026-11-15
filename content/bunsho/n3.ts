import type { BunshoSrc } from './_schema';

// N3 文章の文法: compositions by students living in Japan, ~400–550字, four blanks.
export const items: BunshoSrc[] = [
  {
    id: 'n3-b01', title: '「すみません」',
    text: `# 「すみません」
>> リン・メイ（中国）

日本に来たばかりのころ、日本人がよく「すみません」と言うことに気がついた。店で店員を呼ぶときも、道で人にぶつかったときも、何かをもらったときも「すみません」と言う。
最初は、どうして何も悪いことをしていないのにあやまるのだろうと不思議に思っていた。__1__、日本語の先生に聞いてみると、「すみません」は、あやまるときだけでなく、人を呼ぶときや、お礼を言うときにも使う言葉だと教えてくれた。特にお礼の「すみません」には、「わたしのために、わざわざありがとう」という気持ちが入っている__2__。
それを聞いてから、わたしも少しずつ「すみません」を使うようになった。先週、電車で席を__3__とき、「すみません」と言って座った。相手の人はにっこり笑ってくれた。
言葉の使い方には、その国の人の考え方が表れているのではないだろうか。これからも、日本語を勉強しながら、日本人の考え方も__4__と思う。`,
    qs: [
      [['そこで', 'ところが', 'それとも', 'つまり'], 'conj', 'She found it strange, SO she asked her teacher: そこで (so, as the next step). ところが would need a surprising result; つまり restates.'],
      [['そうだ', 'ためだ', 'ほどだ', 'までだ'], 'end', 'The writer is passing on what the teacher said: hearsay ～そうだ (plain form + そうだ).'],
      [['ゆずってもらった', 'ゆずってあげた', 'ゆずらせた', 'ゆずっておいた'], 'give', 'She sat down and said すみません, so someone gave HER the seat: ゆずってもらった. ゆずってあげた would mean she gave hers away.'],
      [['理解していきたい', '理解してきた', '理解してしまった', '理解しておいた'], 'end', 'これからも (from now on) → ～ていく, continuing into the future. ～てきた looks back from the past to now.'],
    ],
    en: '“Sumimasen.” — Lin Mei (China). Soon after I came to Japan, I noticed that Japanese people often say “sumimasen”: when calling a shop assistant, when bumping into someone, when receiving something. At first I wondered why they apologised when they hadn’t done anything wrong. So I asked my Japanese teacher, and she told me it is used not only to apologise but also to call someone or to say thank you. A thank-you “sumimasen” in particular apparently carries the feeling “thank you for going to the trouble for me.” After hearing that, I gradually started using it myself. Last week, when someone gave me their seat on the train, I said “sumimasen” and sat down. The other person smiled. Perhaps the way a language is used shows how its people think. I want to keep studying Japanese and understand the Japanese way of thinking too.',
  },
  {
    id: 'n3-b02', title: '手書きの手紙',
    text: `# 手書きの手紙
>> トーマス・ベッカー（ドイツ）

最近は、メールやSNSで簡単に連絡ができるようになり、手で手紙を書く人は少なくなった。わたしも、日本に来るまでは、ほとんど手紙を書いたことがなかった。
去年、ホームステイをした家のお母さんから、手書きの手紙が届いた。きれいな字で、わたしの体を心配する言葉が__1__。その手紙を読んで、わたしはとても温かい気持ちになった。メールでも同じ内容は送れる。__2__、手で書かれた字には、その人の気持ちがよく表れているように感じたのだ。
そこで、わたしも返事を手で書くことにした。漢字をまちがえないように、辞書で何度も確認__3__書いたので、1枚書くのに1時間もかかった。それでも、書き終わったときは、なんだかうれしかった。
手紙を書くことは、時間がかかる。しかし、だからこそ、相手のことをゆっくり考える時間になる__4__。`,
    qs: [
      [['書かれていた', '書いていた', '書かせていた', '書いてあげた'], 'voice', '言葉が (the words) is the subject, so the passive: 書かれていた = were written. 言葉が書いていた would mean the words were doing the writing.'],
      [['しかし', 'それに', 'そのうえ', 'だから'], 'conj', 'Email can carry the same content, BUT handwriting shows feeling: しかし. それに / そのうえ add a similar point.'],
      [['しながら', 'するほど', 'するより', 'したまま'], 'form', 'Checking and writing at the same time: 確認しながら書いた. したまま means leaving a state unchanged.'],
      [['のではないだろうか', 'わけではない', 'ことはない', 'はずがない'], 'end', 'His conclusion, offered gently: ～のではないだろうか = isn’t it…? / I think. わけではない and はずがない would deny his own point.'],
    ],
    en: 'Handwritten letters. — Thomas Becker (Germany). These days you can contact people easily by email or social media, and fewer people write letters by hand. Before coming to Japan, I had hardly ever written one either. Last year a handwritten letter arrived from the mother of my homestay family. In beautiful writing were words worrying about my health. Reading it gave me a very warm feeling. You could send the same content by email. But I felt that handwriting shows a person’s feelings well. So I decided to write my reply by hand too. I checked the dictionary again and again as I wrote so as not to get the kanji wrong, so one page took me a whole hour. Even so, when I finished I felt somehow happy. Writing a letter takes time. But perhaps that is exactly why it becomes time to think slowly about the other person.',
  },
  {
    id: 'n3-b03', title: '「5分前」の文化',
    text: `# 「5分前」の文化
>> カルロス・メンデス（メキシコ）

日本の会社で働き始めて、まずおどろいたのは、時間に対する考え方だった。わたしの国では、約束の時間に10分や15分遅れても、あまり気にしない人が多い。__1__、日本では、会議の5分前には全員が席に座っているのが普通だ。
働き始めたばかりのころ、わたしは会議の時間ちょうどに会議室に入った。__2__、もうみんながそろっていて、わたしを待っていた。だれも何も言わなかったが、とても恥ずかしかった。
それからは、わたしも5分前に行くようにしている。最初は少し大変だったが、__3__習慣になると、いいことも多いと気がついた。会議の前に資料を読み直したり、ほかの人と話したりする時間ができるからだ。
もちろん、国の考え方が悪いと言っている__4__。ただ、どちらのよさも知ることができたのは、外国で働いたからこそだと思う。`,
    qs: [
      [['一方', 'そのうえ', 'つまり', 'なぜなら'], 'conj', 'Two things compared side by side (my country vs Japan): 一方 = on the other hand. そのうえ adds; なぜなら introduces a reason.'],
      [['すると', 'それとも', 'たとえば', 'なぜなら'], 'conj', 'I walked in, and THEN (what I found was)…: すると, for what happens or is discovered right after an action.'],
      [['一度', 'まだ', 'ついに', 'せっかく'], 'adverb', '一度～と = once something happens: once it became a habit, he saw its benefits. まだ needs an unfinished situation; せっかく is “after all the trouble”.'],
      [['わけではない', 'わけだ', 'はずだ', 'ことだ'], 'end', 'もちろん…わけではない = of course I’m not saying… The next sentence (ただ…) softens it, a typical pattern.'],
    ],
    en: 'The “five minutes early” culture. — Carlos Méndez (Mexico). When I started working at a Japanese company, the first thing that surprised me was the attitude to time. In my country many people don’t mind much if they are ten or fifteen minutes late. In Japan, on the other hand, it’s normal for everyone to be seated five minutes before a meeting. When I had just started, I walked into the meeting room exactly on time. Everyone was already there, waiting for me. Nobody said anything, but I was very embarrassed. Since then I make a point of arriving five minutes early. It was hard at first, but once it became a habit I realised it has many good points, because I have time before the meeting to reread documents or talk to people. Of course, I’m not saying my country’s way is bad. But I think it is precisely because I worked abroad that I could learn the good points of both.',
  },
  {
    id: 'n3-b04', title: 'おすそわけ',
    text: `# おすそわけ
>> エミリー・クラーク（イギリス）

わたしのアパートのとなりには、山本さんという70代の女性が一人で住んでいる。引っ越してきた日にあいさつに行くと、山本さんは「困ったことがあったら、いつでも言ってね」と言ってくれた。
ある日、山本さんが「田舎の妹が送ってくれたの。たくさんあるから」と言って、りんごを五つも__1__。日本では、もらった物を近所の人に分けることを「おすそわけ」と言うそうだ。
__2__、わたしも何かお返しをしたいと思い、イギリスのお菓子を焼いて持っていった。山本さんは「外国のお菓子なんて、初めて食べるわ」と、とても喜んでくれた。
それからは、時々料理やお菓子を交換するようになった。一人暮らしだと、作りすぎた料理を捨てて__3__こともある。おすそわけは、物を無駄にしないだけでなく、近所の人と仲よくなるきっかけにもなる。
最近は、となりにだれが住んでいるか知らない人も多い__4__。だからこそ、こういう習慣を大切にしたいと思う。`,
    qs: [
      [['くれた', 'もらった', 'あげた', 'やった'], 'give', '山本さんが is the giver and the writer the receiver: くれた. もらった would need わたしは…山本さんに.'],
      [['そこで', 'ところが', 'けれども', 'それとも'], 'conj', 'Having received apples, she wanted to give something back: そこで (so, in response). ところが and けれども are contrasts.'],
      [['しまう', 'おく', 'みる', 'いく'], 'form', '捨ててしまう = end up throwing away (regret). ～ておく would be throwing it away on purpose in advance.'],
      [['らしい', 'べきだ', 'ほうがいい', 'ことだ'], 'end', 'Something she has heard: 多いらしい = apparently many people… べきだ and ほうがいい are advice and don’t fit a fact about society.'],
    ],
    en: 'Sharing (osusowake). — Emily Clark (UK). Next door to me lives Mrs Yamamoto, a woman in her seventies, alone. When I went to say hello on the day I moved in, she said, “If you’re ever stuck, just tell me.” One day she said, “My sister in the countryside sent these. I’ve got lots,” and gave me as many as five apples. Apparently in Japan sharing things you received with your neighbours is called osusowake. So I wanted to give something back too, and I baked some British biscuits and took them round. She was delighted: “Foreign sweets! It’s my first time.” Since then we sometimes swap food and sweets. When you live alone you sometimes end up throwing away food you made too much of. Osusowake doesn’t just avoid waste; it is also a chance to get to know your neighbours. These days, apparently many people don’t even know who lives next door. That is exactly why I want to treasure customs like this.',
  },
  {
    id: 'n3-b05', title: '自転車のルール',
    text: `# 自転車のルール
>> パク・ソヨン（韓国）

日本に来てから、自転車を買った。駅まで歩くと20分かかるが、自転車なら7分で着く。とても便利だ。
しかし、ある日、警察官に呼び止められた。かさをさしながら自転車に乗っていたからだ。わたしの国でも、それが危ないことは知っていた。__1__、日本では法律で禁止されているとは知らなかった。警察官は「今日は注意だけですが、事故を起こしてからでは遅いですよ」と言った。
その日から、わたしは自転車のルールについて調べてみた。__2__、夜はライトをつけなければならないことや、二人乗りをしてはいけないことなど、知らなかったルールがたくさんあった。
雨の日は、少し早く家を出て、歩いて駅に行くことにした。面倒だと思う日もある。しかし、ルールを守ることは、自分のためだけでなく、周りの人の安全を__3__ことでもある。
今では、新しく来た留学生に、自転車のルールを__4__ようにしている。`,
    qs: [
      [['ただ', 'だから', 'そのうえ', 'つまり'], 'conj', 'She knew it was dangerous; ただ (however, only) she didn’t know it was illegal. だから would make not-knowing a result of knowing.'],
      [['すると', 'それとも', 'なぜなら', 'そのうえ'], 'conj', 'She looked into it, and THEN found many rules: すると introduces what she discovered.'],
      [['守る', '守られる', '守らせる', '守ってもらう'], 'voice', 'Following the rules protects other people’s safety: 安全を守る. The passive and causative change who protects.'],
      [['伝える', '伝わる', '伝えられる', '伝えさせる'], 'voice', 'She tells new students the rules: ルールを伝える (transitive). 伝わる is intransitive and can’t take を.'],
    ],
    en: 'Bicycle rules. — Park Soyeon (Korea). After coming to Japan I bought a bicycle. Walking to the station takes 20 minutes, but by bike I get there in seven. It’s very convenient. But one day a police officer stopped me, because I was riding while holding an umbrella. I knew that was dangerous, even in my country. But I didn’t know it was illegal in Japan. The officer said, “Today it’s just a warning, but after an accident it’s too late.” From that day I looked up the bicycle rules. Then I found many rules I hadn’t known, such as having to use a light at night and not riding two to a bike. On rainy days I now leave home a little early and walk to the station. Some days it feels like a chore. But keeping the rules isn’t only for my own sake; it also protects the safety of the people around me. Now I make a point of telling newly arrived students the bicycle rules.',
  },
  {
    id: 'n3-b06', title: '初めてのスピーチ大会',
    text: `# 初めてのスピーチ大会
>> アフマド・カリム（エジプト）

去年の秋、学校の日本語スピーチ大会に出た。先生に「出てみたら」と__1__、あまり自信はなかったが、出ることにした。
テーマは「わたしの国の家族」にした。1か月前から原稿を書き、毎晩{鏡|かがみ}の前で練習した。__2__、本番では、緊張して途中で言うことを忘れてしまった。会場が静かになって、頭の中が真っ白になった。
結局、何とか最後まで話したが、結果は残念だった。大会のあと、先生は「失敗したことより、最後まであきらめなかったことが大切だよ」と言ってくれた。__3__言葉を聞いて、わたしは少し元気になった。
今思うと、あの失敗があったから、人前で話す練習を続けることができた。今年もスピーチ大会がある。今度は、原稿を見なくても話せる__4__、今から準備するつもりだ。`,
    qs: [
      [['すすめられて', 'すすめて', 'すすめさせて', 'すすめてあげて'], 'voice', '先生に + passive: he was encouraged by his teacher, すすめられて. すすめて would make him the one encouraging.'],
      [['ところが', 'それで', 'そのうえ', 'つまり'], 'conj', 'He practised hard every night, but against expectation he froze on stage: ところが, for a result that goes against what came before.'],
      [['その', 'それ', 'どの', 'あれ'], 'demo', 'その言葉 = the words just quoted. それ and あれ can’t come directly before a noun.'],
      [['ように', 'ために', 'ことに', 'ほど'], 'form', 'A potential form (話せる) takes ように, not ために: 話せるように準備する = prepare so that I can speak. ために needs a deliberate action (話すために).'],
    ],
    en: 'My first speech contest. — Ahmad Karim (Egypt). Last autumn I entered the school’s Japanese speech contest. My teacher encouraged me, “Why not give it a try?”, so although I wasn’t very confident, I decided to enter. My theme was “Families in my country.” I started writing the script a month before and practised in front of the mirror every night. But on the day I got nervous and forgot what to say halfway through. The hall went quiet and my mind went blank. In the end I managed to finish, but the result was disappointing. After the contest my teacher said, “What matters is not that you failed but that you didn’t give up until the end.” Hearing those words cheered me up a little. Looking back, it was because of that failure that I kept practising speaking in front of people. There is a contest again this year. This time I plan to start preparing now so that I can speak without looking at the script.',
  },
  {
    id: 'n3-b07', title: 'コンビニのない生活',
    text: `# コンビニのない生活
>> ジェームズ・ウィルソン（オーストラリア）

日本では、どこに行ってもコンビニがある。24時間{開|あ}いていて、食べ物や飲み物だけでなく、荷物を送ったり、お金を払ったりすることもできる。初めて日本に来たとき、__1__便利な店があるのかと驚いた。
ところが、去年の夏、山の近くの小さな村でホームステイをしたとき、そこにはコンビニが一つもなかった。いちばん近い店まで車で30分もかかる。最初は不便で__2__。
しかし、1週間ほどたつと、わたしは気がついた。コンビニがないので、村の人は野菜を自分で育てたり、近所の人と物を交換したりしている。__3__、夜になると、星がとてもきれいに見えた。
東京に戻ってから、わたしは前ほどコンビニに行かなくなった。もちろんコンビニは便利だ。でも、便利すぎると、大切なことに気がつかなくなる__4__。`,
    qs: [
      [['こんなに', 'そんなに', 'あんなに', 'どんなに'], 'demo', 'His own thought on seeing it in front of him: こんなに便利な店があるのか (there’s a shop THIS convenient?). そんなに is for something someone else described.'],
      [['たまらなかった', 'いけなかった', 'ちがいなかった', 'すぎなかった'], 'end', 'て-form + たまらない = unbearably: 不便でたまらなかった. ～にちがいない and ～にすぎない need に, not で.'],
      [['それに', 'ところが', 'それなのに', 'つまり'], 'conj', 'Another good thing about the village, added to the list: それに (what’s more). ところが and それなのに are contrasts.'],
      [['かもしれない', 'わけがない', 'ことはない', 'ようにする'], 'end', 'A cautious opinion to close: ～かもしれない = it may be that… わけがない and ことはない would flatly deny it.'],
    ],
    en: 'Life without convenience stores. — James Wilson (Australia). In Japan there are convenience stores wherever you go. They are open 24 hours, and as well as food and drink you can send parcels and pay bills. When I first came to Japan, I was amazed that a shop could be this convenient. But last summer, when I did a homestay in a small village near the mountains, there wasn’t a single convenience store. The nearest shop was 30 minutes away by car. At first I found it unbearably inconvenient. But after about a week I noticed something. Because there is no convenience store, the villagers grow their own vegetables and swap things with their neighbours. What’s more, at night the stars looked beautiful. Since returning to Tokyo, I don’t go to convenience stores as much as before. Of course they are convenient. But when things are too convenient, we may stop noticing what matters.',
  },
  {
    id: 'n3-b08', title: '「いただきます」',
    text: `# 「いただきます」
>> マリー・ルフェーブル（フランス）

日本人は、ご飯を食べる前に「いただきます」と言う。わたしは最初、これは「食べます」をていねいに言っただけの言葉だと__1__。
ところが、ホームステイ先のおばあさんに意味を聞いてみると、「いただきます」には、料理を作ってくれた人だけでなく、野菜や魚、肉など、命をくれたもの__2__感謝の気持ちも入っていると教えてくれた。
その話を聞いて、わたしは驚いた。フランスにも、食事の前に「ボナペティ（よい食事を）」と言う習慣がある。__3__、これは一緒に食べる人に「おいしく食べてね」と言う言葉で、食べ物に感謝する意味はない。
同じように食事の前に言う言葉でも、国によって意味がずいぶん違う。わたしは、言葉を勉強することは、その国の文化を勉強することでもあると思う。
フランスに帰っても、「いただきます」と言う習慣を__4__。`,
    qs: [
      [['思っていた', '思われていた', '思わせていた', '思っておいた'], 'voice', 'Her own earlier belief: わたしは…と思っていた (I had thought). ～ておく is preparing in advance.'],
      [['への', 'での', 'からの', 'との'], 'particle', '感謝 is directed TO things: ～への感謝 = gratitude towards. への is へ + の before a noun.'],
      [['しかし', 'だから', 'それに', 'たとえば'], 'conj', 'France has a similar custom, BUT its meaning is different: しかし.'],
      [['続けていこうと思う', '続けてきた', '続けてしまった', '続けさせられる'], 'end', 'A resolution for the future: ～ていこうと思う = I intend to keep doing it from now on. 続けてきた looks back.'],
    ],
    en: '“Itadakimasu.” — Marie Lefebvre (France). Japanese people say “itadakimasu” before eating. At first I thought it was just a polite way of saying “I’ll eat.” But when I asked my homestay grandmother what it meant, she told me it carries gratitude not only to the person who cooked but also to the things that gave their lives: vegetables, fish, meat. I was surprised to hear that. In France too we have a custom of saying “bon appétit” before a meal. But that is said to the people you eat with, “enjoy your food,” and has no meaning of thanking the food. Even words said in the same way before eating can mean quite different things depending on the country. I think studying a language is also studying that country’s culture. Even after I return to France, I intend to keep saying “itadakimasu.”',
  },
  {
    id: 'n3-b09', title: '大阪の言葉',
    text: `# 大阪の言葉
>> ホアン・ミン（ベトナム）

わたしは日本語学校を卒業してから、大阪の会社に就職した。学校では、ずっと東京の言葉で勉強してきた。__1__、大阪に来て、会社の人の話がよくわからなくて困った。
例えば、「ありがとう」は「おおきに」、「だめだ」は「あかん」と言う。最初は、自分の日本語が下手になった__2__気がして、とても不安だった。
そんなとき、同じ部の先輩が「わからない言葉があったら、何でも聞いてな」と言ってくれた。それからは、わからない言葉があるたびに、先輩に__3__。今では、わたしも少し大阪の言葉が話せるようになった。会社の人に「上手やね」と言われると、うれしくなる。
方言を覚えると、その町の人ともっと近くなれる__4__。`,
    qs: [
      [['そのため', 'それとも', 'なぜなら', 'ただし'], 'conj', 'He had only learned Tokyo Japanese, and AS A RESULT struggled in Osaka: そのため. ただし adds a condition; なぜなら gives a reason after the fact.'],
      [['ような', 'ように', 'そうな', 'らしい'], 'form', '～ような気がする = I feel as if: 下手になったような気がして. ように can’t come before a noun (気), and そうな after a past verb isn’t possible.'],
      [['聞くようにした', '聞かれるようにした', '聞かせるようにした', '聞こえるようにした'], 'voice', 'He made a point of asking his senior: 先輩に聞く + ようにした. 聞かれる (be asked) and 聞かせる (make listen) turn it around.'],
      [['ように思う', 'ことになる', 'はずがない', 'わけにはいかない'], 'end', 'His opinion to close: ～ように思う = it seems to me that… はずがない would deny his own experience.'],
    ],
    en: 'The Osaka dialect. — Hoang Minh (Vietnam). After graduating from language school I got a job at a company in Osaka. At school I had always studied Tokyo Japanese. As a result, when I came to Osaka I had trouble understanding my colleagues. For example, they say “ookini” for “thank you” and “akan” for “no good.” At first I felt as if my Japanese had got worse, and I was very anxious. At that time a senior in my department said, “If there’s a word you don’t know, just ask me.” After that, every time there was a word I didn’t know, I made a point of asking him. Now I can speak a little Osaka dialect too. When people at work say “You’re good at it,” I feel happy. It seems to me that learning a dialect lets you get closer to the people of that town.',
  },
  {
    id: 'n3-b10', title: '一人旅',
    text: `# 一人旅
>> ダニエル・キム（アメリカ）

先月、初めて一人で旅行をした。{行き先|いきさき}は、北海道の小さな町だ。友だちと行く旅行も楽しいが、一度一人で行ってみたいと思っていた__1__。
一人旅のいいところは、予定を自由に決められることだ。朝ゆっくり起きてもいいし、気に入った場所に長くいてもいい。__2__、困ったこともあった。道に迷ったとき、相談できる人がいないのだ。
そのとき、近くにいたおじいさんが「どこへ行くの」と声をかけてくれた。わたしが行きたい場所を言うと、おじいさんはそこまで一緒に__3__。友だちと一緒だったら、きっと話しかけられることはなかっただろう。
一人旅は少しさびしいときもある。しかし、一人だからこそ、町の人と話すチャンスが__4__。次はどこへ行こうか、今から楽しみだ。`,
    qs: [
      [['のだ', 'ことだ', 'ばかりだ', 'ほどだ'], 'end', 'Explaining why he went alone: ～のだ gives the background or reason (I had wanted to try it once).'],
      [['一方で', 'だから', 'すると', 'たとえば'], 'conj', 'After the good points, the other side: 一方で = on the other hand, there were also problems.'],
      [['来てくれた', '来てもらった', '行ってあげた', '{来|こ}させた'], 'give', 'おじいさんは is the subject and did it for the writer: 一緒に来てくれた. 来てもらった would need わたしは…おじいさんに.'],
      [['生まれるのだ', '生まれるそうだ', '生まれるはずがない', '生まれたばかりだ'], 'end', 'His own conclusion from experience: ～からこそ…のだ (it is precisely because… that…). そうだ is hearsay; はずがない denies it.'],
    ],
    en: 'Travelling alone. — Daniel Kim (USA). Last month I travelled alone for the first time, to a small town in Hokkaido. Trips with friends are fun too, but I had always wanted to try going alone once. The good thing about travelling alone is that you can plan freely. You can get up late, or stay as long as you like in a place you like. On the other hand, there were also problems. When I got lost, there was no one to ask. Just then, an old man nearby called out, “Where are you going?” When I told him where I wanted to go, he came all the way there with me. If I had been with friends, I’m sure nobody would have spoken to me. Travelling alone can be a little lonely. But it is precisely because you are alone that chances to talk with local people come about. I’m already looking forward to deciding where to go next.',
  },
];
