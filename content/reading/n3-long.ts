import type { PassageSrc } from './_schema';

// N3 読解 問題6 内容理解（長文）: opinion essays of about 550 characters, four questions, the last on the main point.
export const passages: PassageSrc[] = [
  {
    id: 'n3-l01', kind: 'long', title: 'Lost without the map app',
    text: `最近、私は道を覚えられなくなった。どこへ行くにも、スマートフォンの地図アプリを使っているからだ。アプリは、行きたい場所を入れるだけで、いちばん早い道を教えてくれる。乗りかえの駅も、どの出口から出ればいいかも、すべて分かる。とても便利で、もうアプリなしでは出かけられないと思っていた。

ところが先日、出張先でスマートフォンの電池が切れてしまった。駅からホテルまでは歩いて{十分|じゅっぷん}ほどのはずだったが、[1:私は全く方向が分からなかった]。前の日に通った道なのに、周りの建物を何一つ覚えていなかったのだ。結局、通りかかった人に道を聞いて、何とかホテルに着くことができた。

後で考えてみると、私はアプリを使っている間、画面の矢印ばかり見ていて、町そのものを見ていなかった。どこにどんな店があるか、どの{角|かど}を曲がったかを、自分の目で確かめていなかったのだ。[2:これでは]、道を覚えられないのも当然だ。

それ以来、知っている場所へ行くときは、なるべくアプリを使わないようにしている。迷うこともあるが、そのおかげで、小さなパン屋や古い神社など、今まで気がつかなかったものに出会えるようになった。便利な道具は、上手に使えば私たちを助けてくれる。しかし、すべてを任せてしまうと、自分で見たり考えたりする力が弱くなってしまうのではないだろうか。`,
    qs: [
      ['①私は全く方向が分からなかったとあるが、なぜか。', ['アプリにたよっていて、周りの建物を覚えていなかったから', '初めて行く町で、道を通ったことがなかったから', '駅からホテルまで、とても遠かったから', '道を聞ける人がいなかったから'],
        'The next sentence: 前の日に通った道なのに、周りの建物を何一つ覚えていなかった. The writer had walked it before, and it was only ten minutes.'],
      ['②これではとあるが、何を指しているか。', ['画面ばかり見て、町を自分の目で見ていなかったこと', 'スマートフォンの電池が切れたこと', '通りかかった人に道を聞いたこと', 'いちばん早い道を選んでいたこと'],
        'これ points back to the two sentences just before: looking only at the arrow on the screen and never checking the town with one’s own eyes.'],
      ['アプリを使わないようにしてから、筆者にどんな変化があったか。', ['今まで気がつかなかった店などに出会えるようになった。', '一度も道に迷わなくなった。', '前より早く目的地に着けるようになった。', '出張に行くのが楽しくなった。'],
        '迷うこともあるが…今まで気がつかなかったものに出会えるようになった. The writer still gets lost sometimes.'],
      ['この文章で筆者がいちばん言いたいことは何か。', ['便利な道具にすべてを任せると、自分で考える力が弱くなるかもしれない。', '地図アプリは不便なので、使わないほうがいい。', '出張のときは、スマートフォンの電池に気をつけたほうがいい。', '道に迷ったときは、人に道を聞いたほうがいい。'],
        'The last two sentences: tools help if used well, but handing them everything may weaken our own ability to see and think. The writer still calls the app convenient.'],
    ],
    en: 'Recently I have stopped being able to remember routes, because I use a map app on my phone wherever I go. Just type in where you want to go, and the app shows the fastest way. Which station to change at, which exit to use: it tells you everything. It’s so convenient that I thought I could no longer go out without it. But the other day, on a business trip, my phone battery died. The walk from the station to the hotel should have been about ten minutes, but I had no idea which way to go. Although I had walked that road the day before, I didn’t remember a single building. In the end I asked a passer-by and somehow reached the hotel. Thinking about it later, while using the app I had only looked at the arrow on the screen, not at the town itself. I hadn’t checked with my own eyes what shops were where or which corners I turned. No wonder I couldn’t remember the way. Since then, when I go somewhere I know, I try not to use the app. I sometimes get lost, but thanks to that I have come across things I never noticed before, like a little bakery and an old shrine. Convenient tools help us if we use them well. But if we leave everything to them, won’t our own ability to see and think grow weaker?',
  },
  {
    id: 'n3-l02', kind: 'long', title: 'How to praise',
    text: `子どもをほめて育てることが大切だと、よく言われる。確かに、ほめられるとうれしいし、もっと頑張ろうという気持ちになる。しかし、ほめ方によっては、逆に子どものやる気をなくしてしまうこともあるという。

ある研究で、子どもたちに簡単な問題を解かせ、一つのグループには「頭がいいね」と、もう一つのグループには「よく頑張ったね」と声をかけた。次に、難しい問題と簡単な問題のどちらに挑戦するか選ばせたところ、[1:「頭がいいね」とほめられた子どもの多くは、簡単な問題を選んだ]。難しい問題で失敗すると、「頭がいい」という評価を失ってしまうと考えたからだ。一方、「頑張ったね」と言われた子どもたちは、難しい問題を選ぶことが多かった。

この結果から分かるのは、[2:結果や才能ではなく、努力した過程をほめる]ことの大切さだ。努力をほめられた子どもは、失敗しても、また頑張ればいいと思える。

これは子どもだけの話ではないだろう。職場で部下や後輩をほめるときも、「さすがだね」と言うより、「あの資料、細かいところまでよく調べてあったね」と具体的に伝えたほうが、相手は次も頑張ろうと思えるはずだ。

（注）過程：物事が進んでいく途中のようす`,
    qs: [
      ['①「頭がいいね」とほめられた子どもの多くは、簡単な問題を選んだとあるが、なぜか。', ['失敗して、頭がいいと思われなくなるのがいやだったから', '簡単な問題のほうが好きだったから', '難しい問題は時間がかかるから', '簡単な問題を選ぶように言われたから'],
        'The ～からだ sentence right after: failing a hard problem would lose them the label “clever”.'],
      ['②結果や才能ではなく、努力した過程をほめるの例として、合うものはどれか。', ['「毎日練習していたね」', '「やっぱり才能があるね」', '「一番になれてすごいね」', '「頭がいいね」'],
        'Praising the process means praising the effort, like daily practice. Talent (才能), being clever, and coming first (a result) are exactly what not to praise.'],
      ['筆者によると、努力をほめられた子どもは、どうなるか。', ['失敗しても、また頑張ろうと思える。', '失敗をこわがるようになる。', '簡単な問題ばかり選ぶようになる。', 'ほめられないと頑張れなくなる。'],
        '努力をほめられた子どもは、失敗しても、また頑張ればいいと思える. Fear of failure belongs to the “clever” group.'],
      ['筆者が職場の例で言いたいことは何か。', ['相手が努力したことを、具体的に伝えるほうがいい。', '部下や後輩をほめる必要はない。', '「さすがだね」と言えば、相手は喜ぶ。', '資料は、細かいところまで調べたほうがいい。'],
        'Instead of a general “さすが”, say specifically what effort you noticed. The handout is just the example, not the point.'],
    ],
    en: 'It is often said that it’s important to raise children with praise. Certainly, being praised makes us happy and makes us want to try harder. But it seems that, depending on how you praise, you can actually take away a child’s motivation. In one study, children were given easy problems to solve; one group was told “You’re clever,” and the other “You worked hard.” Next, when they were asked to choose whether to try a hard problem or an easy one, most of the children praised as clever chose the easy one, because they thought failing a hard problem would lose them the label “clever”. The children told “You worked hard,” on the other hand, more often chose the hard problem. What this result shows is the importance of praising the process of effort rather than results or talent. Children praised for effort can think that even if they fail, they just need to try again. This probably isn’t only about children. When you praise juniors at work, too, rather than saying “Impressive as always,” telling them something specific like “That handout was researched right down to the details” should make them want to try hard next time too.',
  },
  {
    id: 'n3-l03', kind: 'long', title: 'Learning to wait',
    text: `インターネットで買い物をすると、次の日には商品が届く。動画はボタンを押せばすぐに見られるし、知りたいことは検索すれば数秒で分かる。私たちの生活から、「待つ時間」はどんどん減っている。

子どものころ、私は毎月発売されるマンガの雑誌を楽しみにしていた。発売日の何日も前から、次の話はどうなるのかと友達と話し合った。[1:あの待っている時間]も、楽しみの一部だったと思う。

ところが今は、少しでも待たされるとイライラしてしまう。ホームページの表示が数秒遅いだけで、別のページに移ってしまうこともある。先日、レストランで料理が出てくるまで十五分かかったとき、私は思わずスマートフォンを取り出していた。そして、向かいに座っていた友人も同じことをしているのに気づいて、[2:何だか寂しくなった]。せっかく二人でいるのに、会話もせずに画面を見ていたのだ。

待つことは、何もしない時間ではない。考えたり、想像したり、人と話したりする時間でもある。便利な世の中だからこそ、ときには待つ時間を楽しむ余裕を持ちたいと思う。

（注）余裕：気持ちや時間に、まだ足りるだけのゆとりがあること`,
    qs: [
      ['①あの待っている時間とは、どんな時間か。', ['マンガの雑誌が発売されるのを待っていた時間', 'インターネットで買った物が届くのを待つ時間', '友達が来るのを待っていた時間', '動画が始まるのを待つ時間'],
        'あの (that, from the past) points to the childhood days before the comic magazine came out, spent guessing the next chapter with friends.'],
      ['筆者は、最近の自分についてどう述べているか。', ['少し待たされるだけで、イライラするようになった。', 'マンガの雑誌を読まなくなった。', 'レストランで料理を待つのが好きになった。', 'インターネットをあまり使わなくなった。'],
        'ところが今は、少しでも待たされるとイライラしてしまう. ところが marks the contrast with childhood.'],
      ['②何だか寂しくなったとあるが、なぜか。', ['二人でいるのに、話さないで画面を見ていたから', '料理がなかなか出てこなかったから', '友人が自分の話を聞いてくれなかったから', 'スマートフォンの電池が切れたから'],
        'The next sentence: せっかく二人でいるのに、会話もせずに画面を見ていた. Both of them were on their phones, so it isn’t that the friend ignored the writer.'],
      ['筆者の考えに合うのはどれか。', ['待つ時間には、考えたり人と話したりする価値がある。', '待つ時間は、何もしないむだな時間だ。', '便利な世の中では、待つ必要はない。', '待つときは、スマートフォンを使ったほうがいい。'],
        'The last paragraph: waiting is not doing nothing; it is time to think, imagine and talk with people.'],
    ],
    en: 'Shop online and the item arrives the next day. Videos play the moment you press the button, and anything you want to know can be found in seconds by searching. “Waiting time” is steadily disappearing from our lives. As a child, I looked forward every month to the release of a comic magazine. For days before it came out, my friends and I discussed what would happen in the next chapter. I think that time spent waiting was part of the fun. Now, though, I get irritated if I am made to wait even a little. If a web page is a few seconds slow to load, I sometimes move to another page. The other day, when the food at a restaurant took fifteen minutes to come, I found myself taking out my phone without thinking. Then I noticed that the friend sitting opposite me was doing the same thing, and I felt somehow sad. We were finally together, and we were staring at screens without talking. Waiting is not time spent doing nothing. It is also time for thinking, imagining and talking with people. Precisely because the world is so convenient, I want to have the room in my life to enjoy waiting now and then.',
  },
  {
    id: 'n3-l04', kind: 'long', title: 'Time alone',
    text: `「一人でご飯を食べるのは寂しい」と考える人は多いだろう。学生のころの私もそうだった。昼休みに一人でいると、友達がいないと思われるのではないかと心配で、いつもだれかと一緒に食堂へ行っていた。

しかし、社会人になって一人暮らしを始めると、一人で過ごす時間が自然に増えた。最初はテレビをつけっぱなしにして、部屋が静かになるのを避けていた。ある日、そのテレビが壊れてしまい、仕方なく静かな部屋で夕食を食べることになった。すると、[1:意外なことに気がついた]。料理の味をいつもよりはっきり感じたし、その日にあったことを落ち着いて思い出すことができたのだ。

それからは、一人の時間を大切にするようになった。週末には一人で美術館に行ったり、カフェで本を読んだりする。だれかに合わせる必要がないので、好きなだけ一つの絵の前に立っていられる。

もちろん、友人と過ごす時間も楽しい。大切なのは、どちらか一つを選ぶことではなく、[2:両方の時間を持つ]ことだと思う。一人の時間で自分の気持ちを整理できるからこそ、人と会ったときにも、相手の話をゆっくり聞けるのではないだろうか。

（注）つけっぱなし：つけたまま、消さないでおくこと`,
    qs: [
      ['学生のころ、筆者はなぜいつもだれかと食堂へ行っていたのか。', ['一人だと、友達がいないと思われると心配だったから', '食堂の料理は、一人で食べるには多すぎたから', '友達に誘われることが多かったから', '一人で食堂に入ってはいけなかったから'],
        '友達がいないと思われるのではないかと心配で: the worry was how others would see the writer.'],
      ['①意外なことに気がついたとあるが、どんなことか。', ['静かな部屋で食べると、料理の味がよく分かること', 'テレビがないと、寂しくて食べられないこと', '一人で食べる料理は、おいしくないこと', 'テレビを見ながら食べると、その日のことを思い出せること'],
        'The next sentence: the food tasted clearer than usual, and the writer could calmly recall the day. That came from eating in silence, without the TV.'],
      ['筆者が週末に一人で美術館へ行くのはなぜだと考えられるか。', ['だれかに合わせずに、好きなだけ絵を見ていられるから', '友人が美術館に興味がないから', '美術館は一人で行く所だから', '週末は友人が忙しいから'],
        'だれかに合わせる必要がないので、好きなだけ一つの絵の前に立っていられる.'],
      ['②両方の時間を持つとあるが、筆者はなぜそれが大切だと考えているか。', ['一人の時間で気持ちを整理できると、人の話もゆっくり聞けるから', '一人の時間は、友人と過ごす時間より大切だから', '友人と過ごすと、一人の時間がなくなるから', 'どちらか一つを選ぶのは難しいから'],
        'The last sentence links them: because you can sort out your feelings alone, you can listen properly when you meet people. The writer does not rank one above the other.'],
    ],
    en: 'Many people probably think eating alone is lonely. I did too as a student. I worried that if I was alone at lunchtime people would think I had no friends, so I always went to the cafeteria with someone. But when I started working and living alone, time on my own naturally increased. At first I left the TV on all the time to avoid the room going quiet. One day the TV broke, and I had no choice but to eat dinner in a silent room. Then I noticed something unexpected. I tasted the food more clearly than usual, and I could calmly recall what had happened that day. After that I began to value time alone. At weekends I go to art galleries alone or read in cafés. With nobody to fit in with, I can stand in front of a single painting for as long as I like. Of course, time with friends is fun too. What matters, I think, is not choosing one or the other but having both. Isn’t it precisely because we can sort out our feelings in time alone that we can listen properly to others when we meet them?',
  },
  {
    id: 'n3-l05', kind: 'long', title: 'The Failure Award',
    text: `ある会社には、「失敗賞」という変わった賞がある。一年の間に、新しいことに挑戦して失敗した社員の中から、いちばんいい失敗をした人を選んでほめるのだという。

なぜ失敗をほめるのか。社長によると、[1:この賞を作る前、社員たちはあまり新しいことをしようとしなかった]そうだ。失敗すると評価が下がるので、みんな前と同じやり方を続けていたのだ。その結果、会社に大きな問題はないものの、新しい商品もほとんど生まれなくなっていた。

賞ができてから、社員の様子は変わった。会議では若い社員も自由に意見を言うようになり、毎年いくつもの新しい企画が出てくる。もちろん、その多くは失敗に終わる。しかし、失敗した理由をみんなで話し合うことで、次の企画はよりよいものになる。実際に、去年のヒット商品は、二年前に失敗した企画をもとに作られたものだった。

私たちは、失敗を「悪いこと」と考えがちだ。しかし、[2:何もしないことのほうが、本当は大きな失敗なのかもしれない]。大切なのは失敗しないことではなく、失敗から何を学ぶかなのだろう。

（注）企画：新しいことを計画すること。また、その計画`,
    qs: [
      ['①この賞を作る前、社員たちはあまり新しいことをしようとしなかったとあるが、それはなぜか。', ['失敗すると、評価が下がったから', '新しい商品を作る時間がなかったから', '会社に大きな問題があったから', '社長が新しいことを許さなかったから'],
        'The next sentence gives the reason with ので: failing lowered your evaluation, so everyone kept doing things the old way. The company had no big problems.'],
      ['賞ができてから、会社はどう変わったか。', ['若い社員も意見を言うようになり、新しい企画が多く出るようになった。', '失敗する社員がいなくなった。', '会議の数が少なくなった。', '前と同じやり方を続けるようになった。'],
        'The third paragraph: young staff speak freely in meetings and several new plans come out every year. Most still fail, so failures did not disappear.'],
      ['去年のヒット商品について、文章の内容と合うものはどれか。', ['以前に失敗した企画をもとにして作られた。', '失敗賞をもらった社員が、一人で作った。', '二年前から売られている。', '会議を開かずに作られた。'],
        '二年前に失敗した企画をもとに作られたもの: it was built on a plan that had failed two years earlier, after the team discussed why it failed.'],
      ['②何もしないことのほうが、本当は大きな失敗なのかもしれないとあるが、筆者がそう考えるのはなぜか。', ['挑戦しなければ、新しいものも、学ぶことも生まれないから', '失敗をすると、賞がもらえるから', '何もしないと、評価が下がるから', '失敗した人は、会社をやめなければならないから'],
        'Before the award, playing safe meant almost no new products. The writer concludes that what matters is what you learn from failure, and doing nothing gives you nothing to learn from.'],
    ],
    en: 'One company has an unusual prize called the “Failure Award”. Each year, from the employees who tried something new and failed, it picks the one who made the best failure and praises them. Why praise failure? According to the president, before the award was created, employees hardly tried anything new. Failing lowered your evaluation, so everyone carried on doing things the same way as before. As a result, although the company had no big problems, almost no new products were being born. Since the award began, the staff have changed. In meetings even young employees now speak freely, and several new plans come out every year. Of course, many of them end in failure. But by discussing together why they failed, the next plan becomes better. In fact, last year’s hit product was based on a plan that had failed two years earlier. We tend to think of failure as “a bad thing”. But doing nothing may really be the bigger failure. What matters is probably not avoiding failure, but what we learn from it.',
  },
  {
    id: 'n3-l06', kind: 'long', title: 'Mistakes are material',
    text: `外国語を話すとき、間違えるのがこわくて黙ってしまう人は多い。私も日本語を勉強し始めたころはそうだった。文法が正しいか頭の中で何度も確かめているうちに、会話はどんどん先へ進んでしまう。結局、何も言えないまま、話題が変わってしまうことがよくあった。

そんな私を変えたのは、アルバイト先の店長だった。ある日、私が「きのう、お客さんに怒りました」と言うと、店長は笑って「怒られたんでしょう？」と言った。私は恥ずかしくて顔が赤くなったが、[1:店長は続けて、「でも、言いたいことはちゃんと分かったよ」と言ってくれた]。

その言葉で、私は気がついた。完全に正しい文でなくても、相手には十分伝わるのだ。そして、間違えたからこそ、受身の使い方を一生忘れないほど、しっかり覚えることができた。

それから私は、間違いを気にせず、どんどん話すようにした。もちろん今でも間違えることはある。しかし、話せば話すほど、間違いは少なくなっていった。[2:間違いは、上手になるための材料なのだ]。黙っていては、その材料さえ手に入らない。`,
    qs: [
      ['日本語を勉強し始めたころ、筆者はどうして何も言えないことが多かったのか。', ['文法が正しいか確かめているうちに、話題が変わってしまったから', '相手の日本語が速くて、分からなかったから', '店長に、話してはいけないと言われたから', '話したい話題がなかったから'],
        'While checking the grammar over and over in their head, the conversation moved on and the topic changed.'],
      ['「きのう、お客さんに怒りました」は、どこが間違っていたのか。', ['怒られたのは筆者なのに、筆者が怒ったという意味になっていた。', '「きのう」ではなく「今日」と言うべきだった。', 'お客さんに、ていねいな言葉を使っていなかった。', '怒ったのは店長だった。'],
        'The manager’s correction 怒られたんでしょう？ shows it: the customer got angry at the writer, so the passive (受身) was needed. That is why the writer mentions remembering the passive forever.'],
      ['①店長は続けて、「でも、言いたいことはちゃんと分かったよ」と言ってくれたとあるが、この言葉から筆者は何に気がついたか。', ['文が完全に正しくなくても、言いたいことは伝わる。', '間違えると、相手を怒らせてしまう。', '受身の文は、使わないほうがいい。', '店長は、筆者の話を聞いていなかった。'],
        'その言葉で、私は気がついた。完全に正しい文でなくても、相手には十分伝わるのだ.'],
      ['②間違いは、上手になるための材料なのだとあるが、どういう意味か。', ['間違えることで、正しい言い方を覚えられる。', '間違いが多い人ほど、話すのが上手だ。', '間違えないように、黙っていたほうがいい。', '間違いは、すぐに直してもらったほうがいい。'],
        'Because of the mistake the writer learned the passive for life, and talking more meant fewer mistakes. Mistakes feed learning, and staying silent gives you none to learn from.'],
    ],
    en: 'Many people fall silent when speaking a foreign language because they are afraid of making mistakes. So did I when I started studying Japanese. While I checked over and over in my head whether my grammar was right, the conversation would rush on ahead. In the end the topic often changed before I could say anything. The person who changed me was the manager where I worked part-time. One day I said, “Yesterday I got angry at a customer,” and the manager laughed and said, “You mean the customer got angry at you, right?” I went red with embarrassment, but the manager went on to say, “But I understood exactly what you meant.” Those words made me realise that a sentence doesn’t have to be perfectly correct to get through to the other person. And precisely because I made that mistake, I learned the passive so thoroughly that I will never forget it. After that I stopped worrying about mistakes and talked as much as I could. Of course I still make mistakes. But the more I spoke, the fewer they became. Mistakes are the material for getting better. If you stay silent, you don’t even get the material.',
  },
];
