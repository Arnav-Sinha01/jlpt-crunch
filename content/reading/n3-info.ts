import type { PassageSrc } from './_schema';

// N3 読解 問題7 情報検索: notices, price lists and timetables of about 500 characters, two questions.
// Read the question first, find its conditions, then check only the rows that match.
export const passages: PassageSrc[] = [
  {
    id: 'n3-i01', kind: 'info', title: 'Putting out large rubbish',
    text: `# 粗大ごみの出し方（さくら市）

粗大ごみとは、一辺が30cm以上の家具や電気製品などのことです。

1. 申し込み：電話かインターネットで、出す日の1週間前までに申し込んでください。
2. 料金：品物によって料金が違います。コンビニで「粗大ごみ処理券」を買い、品物にはってください。

|* 品物 | 料金 |
| いす | 300円 |
| 自転車 | 500円 |
| ふとん | 300円 |
| 本だな（高さ1m未満） | 500円 |
| 本だな（高さ1m以上） | 1,000円 |
| ソファー | 1,500円 |

3. 出す日：申し込みのときに決めた日の朝8時までに、家の前に出してください。

※ エアコン、テレビ、冷蔵庫、洗濯機は、粗大ごみとして出すことができません。買った店に相談してください。

（注1）粗大ごみ：大きなごみ
（注2）処理券：ごみの料金をはらったことを示す紙`,
    qs: [
      ['リンさんは、ふとん1枚と、高さ1m20cmの本だなを粗大ごみとして出したい。料金はいくらか。', ['1,300円', '800円', '1,500円', '1,000円'],
        'A futon is 300 yen. The bookshelf is 1.2 m, so it is in the “1 m or taller” row: 1,000 yen. 300 + 1,000 = 1,300 yen. 800 yen is the trap of using the under-1 m price.'],
      ['古いテレビを捨てたい人は、どうすればいいか。', ['テレビを買った店に相談する。', '1週間前までに、電話かインターネットで申し込む。', '処理券を買って、テレビにはる。', '朝8時までに、家の前に出す。'],
        'The ※ note: TVs, air conditioners, fridges and washing machines cannot go out as large rubbish, so consult the shop where you bought it. The other options are the normal procedure, which doesn’t apply.'],
    ],
    en: 'How to put out large rubbish (Sakura City). Large rubbish means furniture, electrical goods and so on with a side of 30 cm or more. 1. Apply by phone or online at least a week before the day. 2. Fees differ by item: buy a “large rubbish ticket” at a convenience store and stick it on the item. Chair 300 yen; bicycle 500; futon 300; bookshelf under 1 m 500; bookshelf 1 m or taller 1,000; sofa 1,500. 3. Put it out in front of your home by 8 am on the day decided when you applied. Air conditioners, TVs, fridges and washing machines cannot be put out as large rubbish; consult the shop where you bought them.',
  },
  {
    id: 'n3-i02', kind: 'info', title: 'Autumn Japanese classes',
    text: `# さくら国際交流協会　秋の日本語教室

|* クラス | レベル | 曜日・時間 | 回数 | 参加費 |
| A | はじめて | 火 10:00～11:30 | 10回 | 3,000円 |
| B | 初級（ひらがなが読める） | 木 19:00～20:30 | 10回 | 3,000円 |
| C | 中級（N3くらい） | 土 10:00～12:00 | 8回 | 4,000円 |
| D | 中級（N3くらい）・会話中心 | 水 19:00～20:30 | 10回 | 4,000円 |
| E | 上級（N2以上） | 土 14:00～16:00 | 8回 | 4,000円 |

- 申し込み：9月20日（金）までに、協会の受付で申し込んでください。電話での申し込みはできません。
- 参加費は、申し込みのときに払ってください。
- クラスのレベルが分からない人は、9月14日（土）の「レベルチェック」（無料・予約不要）に来てください。
- C・D・Eのクラスは、教科書（1,500円）を買う必要があります。`,
    qs: [
      ['マイクさんは、日本語能力試験のN3に合格したばかりで、会話の練習をしたい。平日は夜7時以降なら時間がある。マイクさんが選ぶクラスはどれか。', ['D', 'C', 'B', 'E'],
        'N3 level and conversation → D (Wednesday 19:00, conversation-focused). C is N3 too but on Saturday morning; B is beginner; E is N2+.'],
      ['マイクさんがこのクラスに参加するためには、どうすればいいか。', ['5,500円を持って、9月20日までに受付で申し込む。', '4,000円を持って、9月20日までに受付で申し込む。', '9月20日までに電話で申し込んで、5,500円を払う。', '4,000円を持って、9月14日のレベルチェックに行く。'],
        'Class D is 4,000 yen plus the 1,500-yen textbook required for C, D and E = 5,500 yen, paid when applying in person at reception (no phone applications). The level check is only for people unsure of their level.'],
    ],
    en: 'Sakura International Exchange Association: autumn Japanese classes. A: complete beginners, Tue 10:00–11:30, 10 sessions, 3,000 yen. B: beginners who can read hiragana, Thu 19:00–20:30, 10 sessions, 3,000 yen. C: intermediate (about N3), Sat 10:00–12:00, 8 sessions, 4,000 yen. D: intermediate (about N3), conversation-focused, Wed 19:00–20:30, 10 sessions, 4,000 yen. E: advanced (N2+), Sat 14:00–16:00, 8 sessions, 4,000 yen. Apply at the reception desk by Friday 20 September; phone applications are not accepted. Pay the fee when you apply. If you don’t know your level, come to the free level check on Saturday 14 September (no booking needed). Classes C, D and E require a textbook (1,500 yen).',
  },
  {
    id: 'n3-i03', kind: 'info', title: 'The city swimming pool',
    text: `# みどり市民プール　ご利用案内

|* 期間 | 営業時間 |
| 7月1日～8月31日 | 9:00～20:00 |
| 9月1日～6月30日 | 10:00～18:00（月曜日休み） |

|* 料金（2時間） | 一般 | 市内に住んでいる人 |
| 大人（高校生以上） | 600円 | 400円 |
| 子ども（中学生以下） | 300円 | 200円 |
| 65歳以上 | 300円 | 無料 |

- 2時間をこえると、1時間ごとに料金の半分が必要です。
- 水泳帽をかぶってください。受付で貸し出しもしています（1つ100円）。
- 小学3年生以下の子どもは、大人と一緒に入ってください。
- 市内に住んでいる人は、住所が分かるもの（運転免許証など）を受付で見せてください。`,
    qs: [
      ['7月の土曜日に、市内に住んでいる母親と小学2年生の子どもが、3時間プールを利用する。二人とも水泳帽は持っている。二人の料金は全部でいくらか。', ['900円', '600円', '1,350円', '1,100円'],
        'Residents: mother 400 + one extra hour at half price (200) = 600; child 200 + 100 = 300. Total 900 yen. 1,350 is the non-resident total; caps cost nothing extra since they have their own.'],
      ['市外に住んでいる70歳の祖父が、10月の月曜日にプールを利用したい。どうなるか。', ['月曜日は休みなので、利用できない。', '300円で利用できる。', '無料で利用できる。', '運転免許証を見せれば、無料で利用できる。'],
        'From 1 September to 30 June the pool is closed on Mondays. The prices don’t matter; on any other day he would pay 300 yen, since only residents over 65 are free.'],
    ],
    en: 'Midori City Pool: guide. Opening hours: 1 July–31 August 9:00–20:00; 1 September–30 June 10:00–18:00 (closed Mondays). Fees for 2 hours: adults (high school and over) 600 yen, residents 400; children (junior high and under) 300, residents 200; 65 and over 300, residents free. Beyond 2 hours, each extra hour costs half the fee. Wear a swimming cap; caps can be rented at reception (100 yen). Children in year 3 of primary school or younger must come with an adult. Residents should show proof of address (such as a driving licence) at reception.',
  },
  {
    id: 'n3-i04', kind: 'info', title: 'Flea market: stallholders wanted',
    text: `# 第10回 みなみ公園フリーマーケット　出店する人を募集します

日時：10月12日（日）9:00～15:00（雨の場合は、19日（日）に延期）
場所：みなみ公園　中央広場
募集数：50店（申し込みが多い場合は、抽選）
出店料：1区画（2m×2m）1,000円　※中学生以下だけのグループは500円

申し込み方法：往復はがきに、①名前 ②住所 ③電話番号 ④{主|おも}に売る物 を書いて、9月20日（土）必着で送ってください。抽選の結果は、9月末までに返信用のはがきでお知らせします。

注意
- 食べ物や飲み物を売ることはできません。
- テーブルやいすは、自分で用意してください。
- 車で来ることはできません。荷物が多い人は、8:00～8:30の間だけ、公園の入り口まで車で荷物を運ぶことができます。

（注1）抽選：くじで選ぶこと
（注2）往復はがき：返事を書くためのはがきがついているはがき
（注3）必着：その日までに必ず着くこと`,
    qs: [
      ['フリーマーケットに出店したい人は、まず何をしなければならないか。', ['9月20日までに届くように、往復はがきで申し込む。', '9月20日に公園へ行って、1,000円を払う。', '9月末までに、売る物を公園に送る。', '10月12日の朝、公園の受付で申し込む。'],
        'Application is by return postcard, arriving by 20 September (必着 = must arrive by). The 20th is not a day to visit the park, and results come back by postcard.'],
      ['荷物が多い人は、当日どうすればいいか。', ['8時から8時半の間に、車で公園の入り口まで荷物を運ぶ。', '車で、公園の中央広場まで荷物を運ぶ。', '9時から後に、車で荷物を運ぶ。', '荷物を前の日に公園に送る。'],
        'Cars are not allowed, except to bring luggage to the park entrance between 8:00 and 8:30. Not into the central square, and not after 9:00.'],
    ],
    en: '10th Minami Park Flea Market: stallholders wanted. Sunday 12 October, 9:00–15:00 (if it rains, postponed to Sunday 19th). Place: Minami Park central square. 50 stalls (a draw if there are many applicants). Fee: 1,000 yen per 2 m × 2 m pitch; 500 yen for groups of only junior-high students or younger. To apply, write your name, address, phone number and main items for sale on a return postcard, to arrive by Saturday 20 September. Results of the draw will be sent on the reply card by the end of September. Notes: no food or drink may be sold; bring your own table and chairs; you may not come by car, but if you have a lot to carry you may drive your things to the park entrance between 8:00 and 8:30 only.',
  },
  {
    id: 'n3-i05', kind: 'info', title: 'Phone plans',
    text: `# スマートフォン料金プラン

|* プラン | 1か月の料金 | データ | 電話 |
| ライト | 990円 | 3GB | 30秒ごとに22円 |
| スタンダード | 2,480円 | 20GB | 5分以内は無料 |
| たっぷり | 3,980円 | 使い放題 | 5分以内は無料 |
| かけ放題 | 3,300円 | 10GB | すべて無料 |

- 学生割引：25歳以下の学生は、毎月の料金から500円引きます（ライトプランは対象外）。
- 家族割引：家族で2台以上使う場合、2台目から毎月300円引きます。
- 二つの割引は、一緒に使うことができます。

（注）～放題：好きなだけ～できること`,
    qs: [
      ['毎月15GBぐらいデータを使い、電話はほとんど5分以内で終わる人にとって、いちばん安いプランはどれか。', ['スタンダード', 'ライト', 'たっぷり', 'かけ放題'],
        '15 GB rules out Light (3 GB) and Kake-houdai (10 GB). Standard (20 GB, calls under 5 minutes free) covers it for 2,480 yen, cheaper than Tappuri (3,980 yen).'],
      ['22歳の大学生のリンさんは、母親と一緒に申し込む。リンさんは2台目として「たっぷり」プランを使う。リンさんの毎月の料金はいくらか。', ['3,180円', '3,480円', '3,680円', '3,980円'],
        '3,980 − 500 (student, 25 or under, not the Light plan) − 300 (family, second phone) = 3,180 yen. The two discounts can be combined.'],
    ],
    en: 'Smartphone plans. Light: 990 yen a month, 3 GB, calls 22 yen per 30 seconds. Standard: 2,480 yen, 20 GB, calls under 5 minutes free. Tappuri: 3,980 yen, unlimited data, calls under 5 minutes free. Unlimited calls: 3,300 yen, 10 GB, all calls free. Student discount: students aged 25 or under get 500 yen off every month (not the Light plan). Family discount: if a family uses two or more phones, 300 yen off every month from the second phone. Both discounts can be used together.',
  },
  {
    id: 'n3-i06', kind: 'info', title: 'Scholarships for international students',
    text: `# 留学生のための奨学金のお知らせ

さくら財団では、留学生のための奨学金を次のように募集します。

|* | A奨学金 | B奨学金 |
| 対象 | 大学院生 | 大学生（2年生以上） |
| 金額 | 毎月 50,000円 | 毎月 30,000円 |
| 期間 | 2年間 | 1年間 |
| 人数 | 5名 | 10名 |

応募の条件
- 日本の大学・大学院に在籍している留学生
- 前の学期の成績が、平均B以上の人
- ほかの奨学金をもらっていない人（1か月10,000円以下の奨学金なら、もらっていてもかまいません）

応募方法：申込書、成績証明書、先生の推薦書を、11月30日までに大学の留学生センターに出してください。

（注1）在籍：その学校の学生であること
（注2）推薦書：その人がよいと、ほかの人がすすめるために書いた紙`,
    qs: [
      ['次の4人のうち、B奨学金に応募できるのはだれか。', ['大学3年生のキムさん。成績は平均B。ほかに毎月8,000円の奨学金をもらっている。', '大学1年生のリーさん。成績は平均A。ほかの奨学金はもらっていない。', '大学2年生のアンさん。成績は平均C。ほかの奨学金はもらっていない。', '大学4年生のトムさん。成績は平均B。ほかに毎月20,000円の奨学金をもらっている。'],
        'B needs: 2nd year or above, average B or better, and no other scholarship over 10,000 yen a month. Kim fits (8,000 yen is allowed). Lee is 1st year, Ann’s grades are C, Tom’s other scholarship is too big.'],
      ['応募する人は、何を出さなければならないか。', ['申込書と、成績証明書と、先生の推薦書', '申込書と、成績証明書だけ', '申込書と、先生の推薦書と、ほかの奨学金の証明書', '成績証明書と、先生の推薦書だけ'],
        '応募方法 lists three documents: application form, transcript and a teacher’s recommendation, to the international student centre by 30 November.'],
    ],
    en: 'Scholarships for international students. The Sakura Foundation is offering the following scholarships. A: for graduate students, 50,000 yen a month, for 2 years, 5 places. B: for undergraduates in their 2nd year or above, 30,000 yen a month, for 1 year, 10 places. Conditions: international students enrolled at a Japanese university or graduate school; an average grade of B or above last semester; not receiving another scholarship (one of 10,000 yen a month or less is fine). To apply, submit an application form, a transcript and a teacher’s recommendation to your university’s international student centre by 30 November.',
  },
  {
    id: 'n3-i07', kind: 'info', title: 'Picture-book exhibition',
    text: `# みなと美術館　「世界の絵本展」

期間：7月20日（土）～9月1日（日）
開館時間：10:00～18:00（金曜日・土曜日は20:00まで）　※入館は閉館の30分前まで
休館日：毎週月曜日（ただし、月曜日が祝日の場合は開館し、次の日に休館）

|* 入館料 | 当日 | 前売り |
| 一般 | 1,200円 | 1,000円 |
| 大学生・高校生 | 800円 | 600円 |
| 中学生以下 | 無料 | ― |

- 前売り券は、7月19日（金）まで、駅前の{案内所|あんないじょ}で買えます。
- 20人以上の団体は、当日料金から200円引きです。
- 毎週金曜日の17:00以降は、一般の当日料金が800円になります。

（注）前売り：その日より前に売ること`,
    qs: [
      ['会社員のマリアさんは、8月の金曜日、仕事のあと18時半に美術館に着く予定だ。前売り券は持っていない。入館料はいくらか。', ['800円', '1,200円', '1,000円', '入館できない'],
        'On Fridays the museum is open until 20:00 (last entry 19:30), so 18:30 is fine, and after 17:00 on Fridays the general same-day price is 800 yen. Advance tickets were only sold until 19 July.'],
      ['8月12日（月・祝日）に行こうと思っていたが、行けなくなった。次の日の13日（火）に行くことはできるか。', ['13日は休館日なので、行けない。', '13日は火曜日なので、行ける。', '13日は、前売り券がないと入れない。', '13日は、20時まで{開|あ}いている。'],
        'ただし…月曜日が祝日の場合は開館し、次の日に休館: because Monday the 12th is a holiday, the museum opens that day and closes on Tuesday the 13th instead.'],
    ],
    en: 'Minato Art Museum: “Picture Books of the World”. 20 July (Sat) to 1 September (Sun). Open 10:00–18:00 (until 20:00 on Fridays and Saturdays); last entry 30 minutes before closing. Closed every Monday (but if Monday is a public holiday, the museum opens and closes the next day instead). Admission, same day / advance: general 1,200 / 1,000 yen; university and high-school students 800 / 600 yen; junior-high and younger free. Advance tickets are sold at the station information office until Friday 19 July. Groups of 20 or more get 200 yen off the same-day price. Every Friday from 17:00, the general same-day price is 800 yen.',
  },
  {
    id: 'n3-i08', kind: 'info', title: 'Booking a meeting room',
    text: `# 会議室の使い方（社員用）

|* 会議室 | 人数 | 設備 | 予約 |
| 小会議室A | 4人まで | テレビ | 不要 |
| 小会議室B | 6人まで | テレビ・ホワイトボード | 必要 |
| 中会議室 | 12人まで | プロジェクター・ホワイトボード | 必要 |
| 大会議室 | 30人まで | プロジェクター・マイク | 必要（3日前まで） |

- 予約は、社内のホームページからしてください。1回の予約は2時間までです。
- 小会議室Aは予約できません。空いていれば、だれでも使えます。
- 大会議室は、3日前までに総務課の許可をもらってから予約してください。
- 使ったあとは、机といすを元の位置に戻し、ホワイトボードの字を消してください。

（注）設備：そこに用意されている機械など`,
    qs: [
      ['来週の会議に8人が出席する。プロジェクターを使って資料を見せたい。どの会議室を、どう予約すればいいか。', ['中会議室を、社内のホームページで予約する。', '大会議室を、3日前までに総務課の許可をもらって予約する。', '小会議室Bを、社内のホームページで予約する。', '中会議室を、総務課に電話して予約する。'],
        'Eight people with a projector: room B is too small (6) and has no projector; the medium room (12, projector) fits, and bookings go through the intranet. The large room would work but is unnecessary and needs permission.'],
      ['会議室を使ったあと、しなければならないことはどれか。', ['机といすを元に戻し、ホワイトボードの字を消す。', '総務課に、使い終わったことを知らせる。', '社内のホームページで、予約を取り消す。', 'プロジェクターを総務課に返す。'],
        'The last rule: put the desks and chairs back and wipe the whiteboard. Nothing says to report to General Affairs afterwards.'],
    ],
    en: 'Using the meeting rooms (staff). Small room A: up to 4, TV, no booking. Small room B: up to 6, TV and whiteboard, booking needed. Medium room: up to 12, projector and whiteboard, booking needed. Large room: up to 30, projector and microphone, booking needed (3 days ahead). Book on the company intranet; each booking is up to 2 hours. Small room A cannot be booked; anyone may use it if it’s free. For the large room, get permission from General Affairs at least 3 days before, then book. After use, put the desks and chairs back where they were and wipe the whiteboard.',
  },
];
