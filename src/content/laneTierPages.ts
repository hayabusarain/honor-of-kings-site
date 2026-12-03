/**
 * レーン別Tier表ページ（/tier-list/[lane]）の文言。
 *
 * 総合の /tier-list はタブ切り替えで、初期HTMLには既定レーンの分しか出ない。
 * つまり残り4レーンの順位は、どのURLにもインデックスできる形で存在していなかった。
 * レーンごとに固定URLを持たせ、「HoK ジャングル 最強」のような複合検索を受ける。
 *
 * lead は /guide のレーン解説に書いてある各レーンの役割と揃えている。
 * ここで新しい主張を足さないこと（裏の取れていない説明を増やさないため）。
 */

export type LaneId = 'CLASH' | 'JUNGLE' | 'MID' | 'FARM' | 'ROAM';

export type LaneTierPage = {
  /** URL に使う（/tier-list/jungle） */
  slug: string;
  /** hero_stats_camp.json の lane 値 */
  id: LaneId;
  /** 見出しに使うレーン名 */
  name: { ja: string; en: string };
  /** ページ冒頭の1〜2文。役割の説明はマクロガイドの記述に合わせる */
  lead: { ja: string; en: string };
  /**
   * 検索結果に出るタイトル。レーン名を先頭寄りに置く。
   * 「最新」は書かない。ページ側が統計の年月を後ろに付ける（tier-list/[lane]/page.tsx）
   */
  title: { ja: string; en: string };
  description: { ja: string; en: string };
  /**
   * 表の下に出すレーン別の講評（段落ごと）。
   * 数値・ヒーロー名はすべて LANE_COMMENTARY_STATS_DATE 時点の
   * hero_stats_camp.json から取ったもの。統計を差し替えたら書き直す
   * （日付の不一致は npm run audit が落とす）
   */
  commentary: { ja: string[]; en: string[] };
};

/**
 * 講評が前提にしている統計の取得日。
 * data_freshness.json の campStats.updatedAt と一致しないと audit が落ちる。
 * 統計を取り直したら、講評を現行データで書き直してからこの日付を上げること。
 */
export const LANE_COMMENTARY_STATS_DATE = '2026-11-27';

export const LANE_TIER_PAGES: LaneTierPage[] = [
  {
    slug: 'clash',
    id: 'CLASH',
    name: { ja: 'クラッシュレーン', en: 'Clash Lane' },
    lead: {
      ja: '1v1のレーン戦とウェーブ管理をこなし、集団戦では前線を張るか敵の後衛へ回り込むレーンです。ファイターとタンクが中心になります。',
      en: 'The solo lane: 1v1 duels and wave control, then either holding the frontline or flanking the enemy backline in fights. Fighters and tanks dominate here.',
    },
    title: {
      ja: 'クラッシュレーンTier表・最強キャラランキング',
      en: 'Honor of Kings Clash Lane Tier List - Best Solo Lane Heroes',
    },
    description: {
      ja: 'オナーオブキングス（HoK）のクラッシュレーン専用Tier表。公式「HoK Camp」のTierと勝率・出現率・BAN率を、クラッシュに登録されているヒーローだけに絞って載せています。',
      en: 'Clash Lane tier list for Honor of Kings, showing the official HoK Camp tiers, win rates, pick rates and ban rates for the heroes registered to that lane only.',
    },
    commentary: {
      ja: [
        '前回掲載した11月6日版と比べて、Tierが動いたのは2体です。デーヴァラがBからAに上がり、ミーユエがAからBに下がりました。デーヴァラは出現率を1.1%から1.79%へ伸ばし、6位からレーン1位に立っています。0.69ポイントの伸びはレーン最大で、BAN率も0.24%から0.43%へと最も大きく増えました。勝率は48.84%から49.51%に上がったものの、順位は21位です。ミーユエのBAN率は1.05%で、レーン2位を保っています。ミーユエは12月3日にスキルが作り直されており、この統計はその前のものです。',
        'S評価の李信は、勝率が52.16%から50.65%へ1.51ポイント下がり、6位から14位に後退しました。BAN率1.64%は前回に続いてレーン1位ですが、1.98%からの下げ幅はレーン最大です。出現率は1.54%で、デーヴァラに次ぐ2位になりました。11月5日に弱体化された孔子とナタクも、勝率を大きく落としています。孔子は52.64%から50.44%へ2.2ポイント下がり、3位から16位になりました。ナタクも52.27%から50.25%に下がり、5位から18位に移っています。勝率の1位はC評価のアタ（53.57%）のままで、ファーティフ、白起と続きます。アタは12月3日に弱体化されたので、この順位は調整前のものとして見てください。勝率を最も伸ばしたのは達磨で、51.51%から52.3%へ0.79ポイント上がり、11位から4位に入りました。',
      ],
      en: [
        'Compared with the November 6 data shown last time, two clash heroes changed tier. Devara moved up from B to A, while Mi Yue dropped from A to B. Devara\'s pick rate climbed from 1.1% to 1.79%, moving from sixth to first in the lane. That 0.69-point gain is the largest in clash, and the ban rate also rose the most, from 0.24% to 0.43%. Devara\'s win rate improved from 48.84% to 49.51% but still ranks 21st. Mi Yue\'s 1.05% ban rate keeps her second in the lane. Mi Yue\'s skills were reworked on December 3, and these figures predate that change.',
        'S-tier Li Xin saw his win rate fall 1.51 points, from 52.16% to 50.65%, dropping from sixth to 14th. His 1.64% ban rate still leads the lane, though the drop from 1.98% is the largest in clash. His 1.54% pick rate now ranks second, behind Devara. Fuzi and Nezha, both nerfed on November 5, also lost a lot of ground on win rate. Fuzi fell 2.2 points from 52.64% to 50.44%, going from third to 16th. Nezha slipped from 52.27% to 50.25%, moving from fifth to 18th. C-tier Ata still has the top win rate at 53.57%, followed by Fatih and Bai Qi. Ata was nerfed on December 3, so treat that ranking as pre-patch. Dharma posted the biggest win-rate gain, up 0.79 points from 51.51% to 52.3%, climbing from 11th to fourth.',
      ],
    },
  },
  {
    slug: 'jungle',
    id: 'JUNGLE',
    name: { ja: 'ジャングル', en: 'Jungle' },
    lead: {
      ja: 'ゲーム全体のテンポを左右する枠です。高速なジャングル周回、ガンク、タイラントとオーバーロードの奪取を担当します。',
      en: 'The role that sets the pace of the whole game: fast clears, ganks, and taking the Tyrant and Overlord. Assassins and fighters share this slot.',
    },
    title: {
      ja: 'ジャングルTier表・最強ジャングラーランキング',
      en: 'Honor of Kings Jungle Tier List - Best Junglers',
    },
    description: {
      ja: 'オナーオブキングス（HoK）のジャングル専用Tier表。公式「HoK Camp」のTierと勝率・出現率・BAN率を、ジャングルに登録されているヒーローだけに絞って載せています。',
      en: 'Jungle tier list for Honor of Kings, showing the official HoK Camp tiers, win rates, pick rates and ban rates for the heroes registered to the jungle only.',
    },
    commentary: {
      ja: [
        '11月6日版からの変化で最も大きいのは、バタフライです。11月17日にスキルが作り直され、TierはCからSに上がりました。出現率は0.44%から2.17%に、BAN率は0.07%から2.66%に伸びています。出現率はレーン1位、BAN率は大司命に次ぐ2位で、伸び幅はどちらもレーン最大でした。勝率は50%から50.1%とほとんど変わらず、順位も17位のままです。同じ日に強化された韓信は、勝率が47.2%から47.72%に上がりました。順位は25位から動いていません。集計期間は公表されていないため、11月17日より前の試合がどこまで含まれるかは未確認です。',
        'ほかにTierが動いたのは4体です。李白と曜がCからBに上がり、阿軻がAからBに、元流の子（アサシン）がBからCに下がりました。阿軻はBAN率が1.49%から1.05%に下がり、下げ幅はレーン最大です。元流の子（アサシン）は出現率がレーンで最も大きく減り、0.82%から0.52%になりました。勝率は逆に、50.42%から51.46%へ上がっています。勝率の1位は司馬懿（54.58%）、2位はモンキ（53.79%）で、前回と変わりません。アテナは52.07%から53.46%へ1.39ポイント伸ばし、10位から3位に入りました。伸び幅はレーン最大でした。李白・孫悟空・タイガーの3体は12月3日に調整されたため、この統計は調整前のものです。',
      ],
      en: [
        'Since the November 6 data, the biggest change in the jungle is Butterfly. Her skills were reworked on November 17, and her tier jumped from C to S. Her pick rate rose from 0.44% to 2.17% and her ban rate from 0.07% to 2.66%. The pick rate now leads the lane and the ban rate ranks second behind Augran, and both gains are the largest in the jungle. Her win rate barely moved, from 50% to 50.1%, and she stays 17th. Han Xin, buffed on the same day, raised his win rate from 47.2% to 47.72%. He remains 25th. The collection period is not published, so how many matches from before November 17 are included is unconfirmed.',
        'Four other junglers changed tier. Li Bai and Yao moved up from C to B, while Arke dropped from A to B and Flowborn (Assassin) from B to C. Arke\'s ban rate fell from 1.49% to 1.05%, the largest drop in the lane. Flowborn (Assassin) had the lane\'s biggest pick-rate drop, from 0.82% to 0.52%, yet its win rate rose from 50.42% to 51.46%. Sima Yi (54.58%) and Menki (53.79%) hold the top two win rates, as they did last time. Athena climbed 1.39 points from 52.07% to 53.46%, moving from 10th to third. That is the largest win-rate gain in the jungle. Li Bai, Wukong and Pei were adjusted on December 3, so their figures here predate those changes.',
      ],
    },
  },
  {
    slug: 'mid',
    id: 'MID',
    name: { ja: 'ミッドレーン', en: 'Mid Lane' },
    lead: {
      ja: '序盤のテンポを握る枠です。ウェーブを素早く処理してサイドレーンへ寄り、集団戦では範囲魔法か暗殺で火力を出します。',
      en: 'The tempo lane: clear the wave fast, rotate to the side lanes, then deliver area magic damage or an assassination in fights.',
    },
    title: {
      ja: 'ミッドレーンTier表・最強メイジランキング',
      en: 'Honor of Kings Mid Lane Tier List - Best Mid Heroes',
    },
    description: {
      ja: 'オナーオブキングス（HoK）のミッドレーン専用Tier表。公式「HoK Camp」のTierと勝率・出現率・BAN率を、ミッドに登録されているヒーローだけに絞って載せています。',
      en: 'Mid Lane tier list for Honor of Kings, showing the official HoK Camp tiers, win rates, pick rates and ban rates for the heroes registered to that lane only.',
    },
    commentary: {
      ja: [
        '11月6日版と比べると、11月17日にスキルが作り直された扁鵲がCからSに上がりました。出現率は0.57%から1.95%、BAN率は0.13%から1.66%に伸び、上げ幅はどちらもレーン最大です。出現率は21位から3位になり、勝率は51.54%で3位を保っています。同じ日に調整された溟月は、勝率が47.76%から43.84%へ3.92ポイント下がりました。下げ幅はレーン最大で、27体中の最下位に落ちています。43.84%は、5レーンの全120体で最も低い勝率です。12月3日にダメージの一部が戻されましたが、この統計にはまだ入っていません。11月17日より前の試合が集計にどこまで入っているかは、集計期間が公表されていないため未確認です。',
        'ほかにTierが動いたのは4体です。女媧がBからAに上がり、王維がAからBに、楊貴妃と太公望がBからCに下がりました。女媧は勝率53.81%で、前回に続いてレーン1位です。王維は出現率が0.86%から0.54%に、BAN率が0.96%から0.27%に下がり、どちらも下げ幅はレーン最大でした。勝率は51%から51.46%に上がり、順位は10位から5位になりました。楊貴妃はCに下がったものの、勝率52.28%はレーン2位を保っています。勝率を最も伸ばしたのは、11月5日に強化された元流の子（メイジ）です。48.31%から50.3%へ、1.99ポイント上がりました。張良のBAN率3.94%はレーン1位で、全レーンでも最も高い値です。',
      ],
      en: [
        'Against the November 6 data, Dr Bian, whose skills were reworked on November 17, jumped from C to S. His pick rate rose from 0.57% to 1.95% and his ban rate from 0.13% to 1.66%, both the largest gains in mid. That takes him from 21st to third on pick rate, while his 51.54% win rate holds third. Haya, adjusted on the same day, saw her win rate fall 3.92 points from 47.76% to 43.84%. That is the steepest drop in the lane and leaves her last of 27. At 43.84%, it is also the lowest win rate among all 120 heroes across the five lanes. Part of her damage was restored on December 3, but these figures do not include that yet. Whether matches from before November 17 are part of these figures, and how many, is unconfirmed because the collection period is not published.',
        'Four other mid heroes changed tier. Nuwa moved up from B to A, while Wang Wei dropped from A to B, and Yuhuan and Ziya from B to C. Nuwa\'s 53.81% win rate still leads the lane, as it did last time. Wang Wei\'s pick rate fell from 0.86% to 0.54% and his ban rate from 0.96% to 0.27%, both the largest drops in mid. His win rate rose from 51% to 51.46%, lifting him from 10th to fifth. Yuhuan fell to C, yet her 52.28% win rate is second in the lane. Flowborn (Mage), buffed on November 5, posted the biggest win-rate gain, up 1.99 points from 48.31% to 50.3%. Liang\'s 3.94% ban rate leads mid and is the highest in any lane.',
      ],
    },
  },
  {
    slug: 'farm',
    id: 'FARM',
    name: { ja: 'ファームレーン', en: 'Farm Lane' },
    lead: {
      ja: '物理ダメージの要となる枠です。安全にゴールドを集め、後方から正確に位置取りし、タワーやドラゴンを削ります。',
      en: 'The physical damage carry: farm safely, position precisely from the back, and convert that into towers and dragons.',
    },
    title: {
      ja: 'ファームレーンTier表・最強マークスマンランキング',
      en: 'Honor of Kings Farm Lane Tier List - Best Marksmen',
    },
    description: {
      ja: 'オナーオブキングス（HoK）のファームレーン専用Tier表。公式「HoK Camp」のTierと勝率・出現率・BAN率を、ファームに登録されているヒーローだけに絞って載せています。',
      en: 'Farm Lane tier list for Honor of Kings, showing the official HoK Camp tiers and statistics for the marksmen and other heroes registered to that lane only.',
    },
    commentary: {
      ja: [
        '前回の11月6日版から最も大きく動いたのは、ルアンナです。11月17日に弱体化され、勝率は53.02%から49.49%へ3.53ポイント下がりました。順位は1位から13位に落ち、TierもAからBになっています。出現率も1.41%から1.05%に減り、下げ幅はレーン最大でした。同じ日に強化された魯班7号は、勝率を45.93%から48.56%へ2.63ポイント伸ばしています。伸び幅はレーン最大ですが、順位は17位で、最下位を1つ抜けただけです。出現率は1.42%から1.87%に増え、8位から3位に上がりました。集計期間は公表されておらず、11月17日より前の試合がどれだけ混ざっているかは未確認です。',
        '勝率の1位は、2位から上がった伽羅（52.98%）です。2位はアレッシオ（51.91%）、3位は仁傑（51.5%）でした。11月5日に強化されたS評価の后羿は、勝率を50.27%から51.4%に上げ、13位から5位に入っています。出現率2.9%はレーン1位で、5レーンの全ヒーローの中でも最も高い値です。孫尚香はSからAに下がり、出現率は2.19%から1.91%に減りました。白龍はBAN率1.9%で、前回に続いてレーン1位です。エリン（勝率9位）は12月3日に調整されたので、この順位は調整前のものとして見てください。',
      ],
      en: [
        'Since the November 6 data, the biggest mover in farm is Luara. Nerfed on November 17, she saw her win rate fall 3.53 points from 53.02% to 49.49%. She dropped from first to 13th, and her tier fell from A to B. Her pick rate also went down from 1.41% to 1.05%, the largest drop in the lane. Luban No.7, buffed on the same day, raised his win rate 2.63 points from 45.93% to 48.56%. That is the biggest gain in farm, yet he ranks 17th, only one place off the bottom. His pick rate grew from 1.42% to 1.87%, moving him from eighth to third. The collection period is not published, so the share of matches from before November 17 is unconfirmed.',
        'Garo, second last time, now has the top win rate at 52.98%. Alessio (51.91%) is second and Di Renjie (51.5%) third. S-tier Hou Yi, buffed on November 5, raised his win rate from 50.27% to 51.4%, climbing from 13th to fifth. His 2.9% pick rate leads the lane and is the highest of any hero in the five lanes. Lady Sun dropped from S to A, with her pick rate down from 2.19% to 1.91%. Ao\'yin\'s 1.9% ban rate still leads farm, as it did last time. Erin (ninth on win rate) was adjusted on December 3, so treat her ranking as pre-patch.',
      ],
    },
  },
  {
    slug: 'roam',
    id: 'ROAM',
    name: { ja: 'ローム', en: 'Roam' },
    lead: {
      ja: '決まったレーンを持たず、マップ全体を動く枠です。川の視界を取り、集団戦を始めるか、味方キャリーを守ります。',
      en: 'No fixed lane. Roamers take river vision and either start the fight or keep the carry alive.',
    },
    title: {
      ja: 'ロームTier表・最強サポートランキング',
      en: 'Honor of Kings Roam Tier List - Best Support Heroes',
    },
    description: {
      ja: 'オナーオブキングス（HoK）のローム専用Tier表。公式「HoK Camp」のTierと勝率・出現率・BAN率を、ロームに登録されているヒーローだけに絞って載せています。',
      en: 'Roam tier list for Honor of Kings, showing the official HoK Camp tiers, win rates, pick rates and ban rates for the heroes registered to that role only.',
    },
    commentary: {
      ja: [
        'ロームで11月6日版から最も大きく動いたのは、イージスです。11月17日に強化され、勝率は45.53%から48.39%へ2.86ポイント上がりました。順位は18位から15位になり、伸び幅はレーン最大です。出現率は1.04%から0.59%に、BAN率は4.23%から3.41%に下がり、TierもSからAになっています。BAN率はそれでもレーン1位で、全レーンではミッドの張良（3.94%）に次ぐ2位です。同じ日に強化された張飛は、勝率を50.35%から51.76%に伸ばし、8位から3位に入りました。同じ日に弱体化された元流の子（サポート）は、勝率が50.91%から50.1%に下がり、BからCになっています。どの期間の試合を集計したかは公表されていないため、調整前の試合が混ざる割合は未確認です。',
        'ほかにTierが動いたのは、AからSに上がった蔡文姫と、SからAに下がったドリアです。蔡文姫は出現率を1.13%から1.45%に伸ばし、上げ幅はレーン最大でした。勝率は52.41%から51.71%に下がり、3位から4位になりました。ドリアは出現率1.86%でレーン1位を保ったものの、勝率46.73%は18体中の最下位です。蔡文姫と並ぶS評価の東皇太一は、勝率では47.84%の17位にとどまりました。東皇太一のBAN率は2.87%から3.07%に上がり、上げ幅はレーン最大でした。勝率の1位と2位は前回から変わらず、C評価のラプール（54.44%）と啓（52.72%）が並びます。12月3日に強化された鬼谷子は、強化前のこの統計で出現率0.19%、レーン最下位でした。',
      ],
      en: [
        'In roam, the biggest mover since the November 6 data is Dunshan. Buffed on November 17, Dunshan raised his win rate 2.86 points from 45.53% to 48.39%. That moves him from 18th to 15th and is the largest gain in the lane. His pick rate fell from 1.04% to 0.59% and his ban rate from 4.23% to 3.41%, and his tier dropped from S to A. His ban rate still leads roam and ranks second across all lanes, behind mid\'s Liang (3.94%). Zhang Fei, buffed on the same day, raised his win rate from 50.35% to 51.76%, climbing from eighth to third. Flowborn (Roamer), nerfed that day, slipped from 50.91% to 50.1% and fell from B to C. Which matches were counted is not published, so how much pre-patch play is mixed in is unconfirmed.',
        'The other two tier changes are Cai Yan, up from A to S, and Dolia, down from S to A. Cai Yan\'s pick rate rose from 1.13% to 1.45%, the largest gain in the lane. Her win rate slipped from 52.41% to 51.71%, moving her from third to fourth. Dolia keeps the top pick rate at 1.86%, but her 46.73% win rate is the lowest of the 18 roamers. Donghuang, the other S-tier roamer alongside Cai Yan, is 17th on win rate at 47.84%. His ban rate rose from 2.87% to 3.07%, the largest increase in the lane. C-tier Lapulapu (54.44%) and Sakeer (52.72%) hold the top two win rates, as they did last time. Guiguzi, buffed on December 3, had a 0.19% pick rate in these pre-buff figures, the lowest in the lane.',
      ],
    },
  },
];

export function findLanePage(slug: string): LaneTierPage | undefined {
  return LANE_TIER_PAGES.find(l => l.slug === slug);
}
