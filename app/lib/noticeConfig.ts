// app/lib/noticeConfig.ts

export interface NoticeConfig {
  enabled: boolean;
  id: string;
  category: string;
  title: string;
  subtitle: string;
  badge: string;
  imageUrl: string;
  body: string[];
  highlightBox: string[];
  ctaText: string;
  secondaryCtaText?: string;
}

export const CURRENT_NOTICE: NoticeConfig = {
  enabled: true,
  // ★ IDを一新して、全員のブラウザで確実に再表示させる
  id: 'notice-202612-renewal-irolab',
  category: 'リニューアルのお知らせ & 特典',
  title: '「妄想きもの図案帳」がリニューアルしました',
  subtitle: 'AI図案づくりに集中できる、すっきり見やすい構成に刷新',
  badge: 'RENEWAL',
  imageUrl: '',
  body: [
    'いつもゴフクヤサンをご利用・応援いただき、誠にありがとうございます。',
    'このたび「妄想きもの図案帳」は、テーマや写真から自由にオリジナル図案を生み出す体験に集中できるよう、画面構成をすっきりリニューアルしました。',
    '',
    '※これまで本アプリ内にあった「色無地・格子・水玉・縞・市松」などの柄カスタム機能は、姉妹サイト「イロラボ（色の実験室）」へお引越ししました。今後も下のリンクからすぐにお使いいただけます。',
    '',
    'あわせて、Instagramフォロワー様限定で最高精細な「本気デザイン」をさらに【5回分無料】でお試しいただけるクーポンもDMにて配布中です！'
  ],
  highlightBox: [
    '■ IGフォロワー限定クーポンの受け取り＆ご利用手順',
    '1. Instagram（@gofukuyasan）をフォロー',
    '2. ストーリーズで「@gofukuyasan」をメンション投稿（または対象投稿にコメント）',
    '3. DMで自動返信されるクーポンコード（IG-から始まる英数字）をコピー',
    '4. 画面上部の「Instagramクーポン・チケット」入力欄に貼り付けて生成！',
    '',
    '※通常の「1日15回 気まぐれスケッチ」「1日1回 本気デザイン」も引き続き無料でご利用いただけます。'
  ],
  ctaText: '新しくなった図案帳を開く',
  secondaryCtaText: '格子・水玉・縞は姉妹サイト「イロラボ」へ',
};
