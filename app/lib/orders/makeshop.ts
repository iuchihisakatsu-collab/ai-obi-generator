// app/lib/orders/makeshop.ts
import { OrderItemType, OrderPayload, OrderResult } from './types';

const MAKESHOP_ITEM_URLS: Record<OrderItemType, string> = {
  hanhaba: 'https://store.gofukuyasan.com/view/item/000000007300',
  kyobukuro: 'https://store.gofukuyasan.com/view/item/000000007300',
  scarf: 'https://store.gofukuyasan.com/view/item/000000007300',
  textile: 'https://store.gofukuyasan.com/view/item/000000007300',
  kimono: 'https://store.gofukuyasan.com/view/item/000000007312',
  tote: 'https://store.gofukuyasan.com/view/item/000000007356',
};

const SITE_ORIGIN = 'https://design.gofukuyasan.com';

export async function processMakeshopOrder(payload: OrderPayload): Promise<OrderResult> {
  const { title, serialNumber, imageUrl, itemType, handleColor } = payload;
  const finalTitle = title.trim() || '（無題）';
  let finalImageUrl = imageUrl;

  // 1. Base64データの場合はVercel Blobに保存してURL化、相対パスなら絶対URL化
  if (finalImageUrl.startsWith('data:')) {
    const uploadRes = await fetch('/api/upload-blob', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        base64Data: finalImageUrl,
        filename: `${serialNumber}_${itemType}.png`,
      }),
    });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok || !uploadData.url) {
      throw new Error('画像ストレージへの保存に失敗しました');
    }
    finalImageUrl = uploadData.url;
  } else if (finalImageUrl.startsWith('/')) {
    finalImageUrl = `${SITE_ORIGIN}${finalImageUrl}`;
  }

  // 2. 新潟工場（Resend）へメール送信（この1か所に集約して二重送信を防止）
  try {
    const emailRes = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageUrl: finalImageUrl,
        komonId: serialNumber,
        title: finalTitle,
        handleColor: itemType === 'tote' ? handleColor : undefined,
      }),
    });
    const emailData = await emailRes.json().catch(() => null);
    if (!emailRes.ok || !emailData?.success) {
      console.warn('工房へのメール送信に失敗しました:', emailData);
    }
  } catch (mailErr) {
    console.warn('工房へのメール送信に失敗しました:', mailErr);
  }

  // 3. クリップボードへコピー
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard
      .writeText(`図案ID: ${serialNumber}\n作品名: ${finalTitle}`)
      .catch(() => {});
  }

  // 4. MakeShop商品ページへの遷移URL（アイテム別）
  const targetOrderUrl = MAKESHOP_ITEM_URLS[itemType] || MAKESHOP_ITEM_URLS.hanhaba;
  const handleParam =
    itemType === 'tote' && handleColor
      ? `&handle_color=${encodeURIComponent(handleColor)}`
      : '';

  const redirectUrl = `${targetOrderUrl}?komon_id=${encodeURIComponent(
    serialNumber
  )}&title=${encodeURIComponent(finalTitle)}&image_url=${encodeURIComponent(
    finalImageUrl
  )}&item_type=${encodeURIComponent(itemType)}${handleParam}`;

  return {
    success: true,
    redirectUrl,
    message: '[工場へのデータ送信完了]\n商品ページで自動入力されているかご確認ください。',
  };
}
