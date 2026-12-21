// app/page.tsx
'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, type ChangeEvent, type MouseEvent, useRef } from 'react';
import {
  IROLAB_NAME,
  IROLAB_URL,
  TRADITIONAL_COLORS,
  FORBIDDEN_WORDS,
  UNIVERSAL_SCALE_FACTOR,
} from './lib/constants';
import { CURRENT_NOTICE } from './lib/noticeConfig';
import NoticeModal from './components/NoticeModal';
import PreviewArea, { type ItemType } from './components/preview/PreviewArea';
import ControlPanel from './components/controls/ControlPanel';
import { submitOrder } from './lib/orders';

const MAX_FLUX_PER_DAY = 15;
const MAX_OPENAI_PER_DAY = 1;

const PROMPT_SEAMLESS =
  'seamless textile pattern, small delicate repeat pattern, authentic traditional Japanese komon motif, flat 2D vector, clean silhouettes, top-down view, NO perspective, NO shadows, NO gradients, NO mockup, NO clothing, NO humans, high-resolution print data';
const PROMPT_CENTERED =
  'centered ornate medallion composition, single large focal motif in center, non-seamless placement print, traditional Japanese kimono aesthetic, flat 2D, top-down view, NO perspective, NO shadows, NO mockup, NO clothing, NO humans, high-resolution print data';
const PROMPT_SCARF =
  'luxury silk scarf square panel, perfect square framed composition, central ornate medallion, solid outer border margin, high-end European aesthetic, flat top-down 2D, NO tiling, NO humans, high resolution digital printing';

type HtmlToImageWindow = Window & {
  htmlToImage?: {
    toPng: (node: HTMLElement, options?: { cacheBust?: boolean; pixelRatio?: number }) => Promise<string>;
  };
};

function getTodayJST(): string {
  const parts = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return `${parts.find((p) => p.type === 'year')?.value}-${parts.find((p) => p.type === 'month')?.value}-${parts.find((p) => p.type === 'day')?.value}`;
}

function getColorNameFromHex(hex: string): string {
  const found = TRADITIONAL_COLORS.find((c) => c.hex.toLowerCase() === hex.toLowerCase());
  return found ? found.name.split(' ')[0] : '';
}

async function rotateImage90Degrees(imageUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalHeight;
      canvas.height = img.naturalWidth;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context failed'));
        return;
      }
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((90 * Math.PI) / 180);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = (e) => reject(e);
    img.src = imageUrl;
  });
}

export default function Home() {
  const [creationMode, setCreationMode] = useState<'ai' | 'upload'>('ai');
  const [itemType, setItemType] = useState<ItemType>('hanhaba');
  const [displayMode, setDisplayMode] = useState<'mockup' | 'trim' | 'data'>('mockup');

  const [tasteMode, setTasteMode] = useState<string>('katazome');
  const [motif, setMotif] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [referenceImageUrl, setReferenceImageUrl] = useState<string>('');
  const [arrangeMode, setArrangeMode] = useState<'faithful' | 'stylized' | 'creative'>('faithful');

  const [patternScale, setPatternScale] = useState<'small' | 'medium' | 'large'>('medium');

  const [selectedColors, setSelectedColors] = useState<typeof TRADITIONAL_COLORS>([]);
  const [showColorPalette, setShowColorPalette] = useState<boolean>(false);
  const [density, setDensity] = useState<string>('一方向（上向き）');

  const [obiLiningColor, setObiLiningColor] = useState<string>('#dcdddd');
  const [kimonoHaneriColor, setKimonoHaneriColor] = useState<string>('#ffffff');
  const [kimonoObiageColor, setKimonoObiageColor] = useState<string>('#c82a36');
  const [kimonoObiColor, setKimonoObiColor] = useState<string>('#1a1a1a');
  const [toteHandleColor, setToteHandleColor] = useState<string>('pattern');

  const [customObiUrl, setCustomObiUrl] = useState<string | null>(null);
  const [customHaraUrl, setCustomHaraUrl] = useState<string | null>(null);

  const [agreed, setAgreed] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [analyzingImage, setAnalyzingImage] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [isOrdering, setIsOrdering] = useState<boolean>(false);
  const [generatingMode, setGeneratingMode] = useState<'flux' | 'openai_free' | 'openai_premium' | null>(null);
  const [loadingStep, setLoadingStep] = useState<number>(0);

  const [remainingFlux, setRemainingFlux] = useState<number>(MAX_FLUX_PER_DAY);
  const [remainingOpenAI, setRemainingOpenAI] = useState<number>(MAX_OPENAI_PER_DAY);
  const [ticketRemaining, setTicketRemaining] = useState<number | null>(null);

  const [premiumCode, setPremiumCode] = useState<string>('');
  const [premiumStatusMsg, setPremiumStatusMsg] = useState<string>('');

  const [imageUrl, setImageUrl] = useState<string>('/sample_piano_cat.png');
  const [blobUrl, setBlobUrl] = useState<string>('/sample_piano_cat.png');

  const [rotatedPatternUrl, setRotatedPatternUrl] = useState<string>('');
  const [serialNumber, setSerialNumber] = useState<string>('KOMON-INIT');
  const [patternTitle, setPatternTitle] = useState<string>('月夜のピアノと黒猫');
  const [mockupSubmitting, setMockupSubmitting] = useState<boolean>(false);

  const [isNoticeOpen, setIsNoticeOpen] = useState<boolean>(false);
  const [isPolicyOpen, setIsPolicyOpen] = useState<boolean>(false);

  const [copiedPromptType, setCopiedPromptType] = useState<'seamless' | 'centered' | 'scarf' | null>(null);

  const previewRef = useRef<HTMLDivElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedCode = localStorage.getItem('komon_premium_code');
    if (savedCode) {
      setPremiumCode(savedCode);
    }
  }, []);

  // コードが空になったらステータスメッセージと残数表示もリセット
  const handleSetPremiumCode = (newCode: string) => {
    setPremiumCode(newCode);
    if (!newCode.trim()) {
      setPremiumStatusMsg('');
      setTicketRemaining(null);
    }
  };

  useEffect(() => {
    const today = getTodayJST();
    const storedDate = localStorage.getItem('komon_usage_date');
    if (storedDate !== today) {
      localStorage.setItem('komon_usage_date', today);
      localStorage.setItem('komon_count_flux', '0');
      localStorage.setItem('komon_count_openai', '0');
      setRemainingFlux(MAX_FLUX_PER_DAY);
      setRemainingOpenAI(MAX_OPENAI_PER_DAY);
    } else {
      const usedFlux = parseInt(localStorage.getItem('komon_count_flux') || '0', 10);
      const usedOpenAI = parseInt(localStorage.getItem('komon_count_openai') || '0', 10);
      setRemainingFlux(Math.max(0, MAX_FLUX_PER_DAY - usedFlux));
      setRemainingOpenAI(Math.max(0, MAX_OPENAI_PER_DAY - usedOpenAI));
    }

    if (CURRENT_NOTICE.enabled && localStorage.getItem('last_dismissed_notice_id') !== CURRENT_NOTICE.id) {
      setIsNoticeOpen(true);
    }
  }, []);

  // EscキーでAI・著作権ポリシーモーダルを閉じる
  useEffect(() => {
    if (!isPolicyOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPolicyOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPolicyOpen]);

  const handleCloseNotice = () => {
    setIsNoticeOpen(false);
    if (CURRENT_NOTICE?.id) {
      localStorage.setItem('last_dismissed_notice_id', CURRENT_NOTICE.id);
    }
  };

  useEffect(() => {
    if (motif.trim() === 'ぷっぴ') {
      localStorage.setItem('komon_count_flux', '0');
      localStorage.setItem('komon_count_openai', '0');
      setRemainingFlux(MAX_FLUX_PER_DAY);
      setRemainingOpenAI(MAX_OPENAI_PER_DAY);
      setMotif('');
      alert('【管理者モード】本日の生成回数を全回復しました。');
    }
  }, [motif]);

  useEffect(() => {
    const src = blobUrl || imageUrl;
    if (!src) {
      setRotatedPatternUrl('');
      return;
    }

    let cancelled = false;
    if (itemType === 'hanhaba') {
      rotateImage90Degrees(src)
        .then((rotated) => {
          if (!cancelled) setRotatedPatternUrl(rotated);
        })
        .catch((err) => {
          console.error('画像90度回転に失敗:', err);
          if (!cancelled) setRotatedPatternUrl(src);
        });
    } else {
      setRotatedPatternUrl(src);
    }

    return () => {
      cancelled = true;
    };
  }, [blobUrl, imageUrl, itemType]);

  const handleColorToggle = (colorObj: (typeof TRADITIONAL_COLORS)[0]) => {
    if (selectedColors.some((c) => c.hex === colorObj.hex)) {
      setSelectedColors(selectedColors.filter((c) => c.hex !== colorObj.hex));
    } else {
      if (selectedColors.length >= 3) {
        setErrorMsg('選択できる色は最大3色までです');
        return;
      }
      setSelectedColors([...selectedColors, colorObj]);
      setErrorMsg('');
    }
  };

  const handleCustomObiUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setCustomObiUrl(base64);
      try {
        const uploadRes = await fetch('/api/upload-blob', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Data: base64, filename: `custom_obi_${Date.now()}.png` }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.url) setCustomObiUrl(uploadData.url);
      } catch (err) {
        console.warn('帯画像のアップロード失敗:', err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCustomHaraUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setCustomHaraUrl(base64);
      try {
        const uploadRes = await fetch('/api/upload-blob', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Data: base64, filename: `custom_hara_${Date.now()}.png` }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.url) setCustomHaraUrl(uploadData.url);
      } catch (err) {
        console.warn('前腹画像のアップロード失敗:', err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUserImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setUploadingImage(true);

    const cleanFileName = file.name.replace(/\.[^/.]+$/, '');
    const newSerial = `USER-${Math.floor(1000 + Math.random() * 9000)}`;
    setPatternTitle(cleanFileName ? `${cleanFileName}（持ち込み）` : '持ち込み図案');
    setSerialNumber(newSerial);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Data = reader.result as string;
      setImageUrl(base64Data);
      setRotatedPatternUrl('');

      try {
        const uploadRes = await fetch('/api/upload-blob', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Data: base64Data, filename: `${newSerial}_original.png` }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.url) {
          setBlobUrl(uploadData.url);
          setImageUrl(uploadData.url);
        } else {
          setBlobUrl(base64Data);
        }
      } catch (uploadErr) {
        console.error('Blob upload error:', uploadErr);
        setBlobUrl(base64Data);
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExtractPrompt = async () => {
    const targetImg = blobUrl || imageUrl;
    if (!targetImg) return;

    setAnalyzingImage(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: targetImg }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || '画像の解析に失敗しました');
      }

      const { prompt, motif: extractedMotif, color, texture } = result.data;
      const combinedPrompt = prompt || `${extractedMotif}。配色：${color}。タッチ：${texture}`;

      setMotif(combinedPrompt);
      setCreationMode('ai');

      alert('写真から色・柄のエッセンスを抽出しました！「テーマから図案をつくる」タブで生成をお試しください。');
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : '写真の解析中にエラーが発生しました');
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleCopyPrompt = (text: string, type: 'seamless' | 'centered' | 'scarf') => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedPromptType(type);
        setTimeout(() => setCopiedPromptType(null), 2000);
      })
      .catch(() => {});
  };

  const handleGenerate = async (engineType: 'flux' | 'openai_free' | 'openai_premium') => {
    if (loading) return;

    if (!agreed) {
      setErrorMsg('生成図案の利用に関する確認事項への同意が必要です。');
      return;
    }

    if (referenceImageUrl && engineType !== 'openai_premium') {
      setErrorMsg('写真を参照して生成する場合はチケットコードを入力し、「チケットで本気デザインを生成」を押してください。');
      return;
    }

    if (engineType === 'flux' && remainingFlux <= 0) {
      setErrorMsg('本日のスケッチ作成上限に達しました。');
      return;
    }
    if (engineType === 'openai_free' && remainingOpenAI <= 0) {
      setErrorMsg('本日の無料枠は終了しました。');
      return;
    }

    setErrorMsg('');
    setPremiumStatusMsg('');
    if (!motif.trim() && !referenceImageUrl) {
      setErrorMsg('描きたいモチーフを入力してください。');
      return;
    }
    for (const forbidden of FORBIDDEN_WORDS) {
      if (motif.includes(forbidden)) {
        setErrorMsg(`禁止ワード「${forbidden}」が含まれています。`);
        return;
      }
    }

    if (engineType === 'openai_premium' && !premiumCode.trim()) {
      setErrorMsg('チケットコードを入力してください。');
      return;
    }

    if (engineType === 'openai_premium' && premiumCode.trim()) {
      localStorage.setItem('komon_premium_code', premiumCode.trim());
    }

    const actualEngine = engineType === 'flux' ? 'flux' : 'openai';
    setLoading(true);
    setGeneratingMode(engineType);
    setLoadingStep(0);

    const startTime = Date.now();
    const stepTimer = setInterval(() => setLoadingStep((prev) => (prev + 1) % 5), 4000);

    try {
      const colorNames = selectedColors.map((c) => getColorNameFromHex(c.hex)).join('、');
      const tagPrompt = selectedTags.length > 0 ? `。雰囲気・タッチ：${selectedTags.join('、')}` : '';

      const isPointOrFrame =
        density.includes('お太鼓') ||
        density.includes('ワンポイント') ||
        density.includes('額縁') ||
        density.includes('スクエア') ||
        (itemType === 'scarf' && !density.includes('四方'));

      const scalePromptMap = isPointOrFrame
        ? {
            small: '。柄の大きさ：控えめなワンポイントサイズ',
            medium: '。柄の大きさ：標準的なワンポイントサイズ',
            large: '。柄の大きさ：大胆で存在感のあるワンポイントサイズ',
          }
        : {
            small: '。柄の大きさ：細かい小紋調、小さなリピート柄 (tiny delicate repeating motifs, dense micro-pattern)',
            medium: '。柄の大きさ：標準的なサイズ (medium-scale repeating motifs)',
            large: '。柄の大きさ：大胆な大柄 (large bold prominent motifs, oversized pattern elements)',
          };
      const scalePrompt = scalePromptMap[patternScale];

      const combinedMotifText = motif.trim() ? motif.trim() + tagPrompt + scalePrompt : '';

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          motif: combinedMotifText,
          referenceImageUrl: referenceImageUrl || undefined,
          arrangeMode,
          color: colorNames || 'おまかせ',
          density,
          itemType,
          tasteMode,
          tags: selectedTags,
          engine: actualEngine,
          paymentMode: engineType === 'openai_premium' ? 'premium' : 'free',
          premiumCode: engineType === 'openai_premium' ? premiumCode.trim() : undefined,
          ticketCode: engineType === 'openai_premium' ? premiumCode.trim() : undefined,
          code: engineType === 'openai_premium' ? premiumCode.trim() : undefined,
          useTicket: engineType === 'openai_premium',
          patternScale,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || '画像生成に失敗しました');

      const elapsedTime = Date.now() - startTime;
      const MIN_WAIT_MS = actualEngine === 'openai' ? 5000 : 2500;
      if (elapsedTime < MIN_WAIT_MS) {
        await new Promise((resolve) => setTimeout(resolve, MIN_WAIT_MS - elapsedTime));
      }

      setImageUrl(data.imageUrl);
      setBlobUrl(data.blobUrl);

      const newSerial = `KOMON-${Math.floor(1000 + Math.random() * 9000)}`;
      setSerialNumber(newSerial);

      const colorPrefix = selectedColors.length > 0 ? `${getColorNameFromHex(selectedColors[0].hex)}の` : '';
      setPatternTitle(
        motif.trim()
          ? `${colorPrefix}${motif.trim().split('、')[0]}小紋`
          : referenceImageUrl
            ? `${colorPrefix}写真参照アレンジ図案`
            : '無題の小紋'
      );

      if (engineType === 'openai_premium') {
        const remaining = data.ticketRemaining ?? data.remaining ?? data.remainingCount ?? null;
        if (typeof remaining === 'number') {
          setTicketRemaining(remaining);
          setPremiumStatusMsg(`チケットを消費して生成しました（残り ${remaining} 回）`);
        } else {
          setPremiumStatusMsg('チケットを消費して高精度生成しました！');
        }
      } else if (engineType === 'openai_free') {
        const used = parseInt(localStorage.getItem('komon_count_openai') || '0', 10) + 1;
        localStorage.setItem('komon_count_openai', used.toString());
        setRemainingOpenAI(Math.max(0, MAX_OPENAI_PER_DAY - used));
      } else if (engineType === 'flux') {
        const used = parseInt(localStorage.getItem('komon_count_flux') || '0', 10) + 1;
        localStorage.setItem('komon_count_flux', used.toString());
        setRemainingFlux(Math.max(0, MAX_FLUX_PER_DAY - used));
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '通信エラーが発生しました');
    } finally {
      clearInterval(stepTimer);
      setLoading(false);
      setGeneratingMode(null);
    }
  };

  const handleDownloadOriginal = async () => {
    const downloadUrl = blobUrl || imageUrl;
    try {
      const response = await fetch(downloadUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${serialNumber || 'komon'}_original.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch {
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDownloadMapping = async () => {
    if (!previewContainerRef.current) return;
    try {
      setMockupSubmitting(true);
      const win = window as HtmlToImageWindow;
      if (!win.htmlToImage) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html-to-image/1.11.11/html-to-image.min.js';
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('スクリプトの読み込みに失敗しました'));
          document.head.appendChild(script);
        });
      }

      const htmlToImage = win.htmlToImage;
      if (!htmlToImage) throw new Error('画像変換ライブラリの初期化に失敗しました');
      const dataUrl = await htmlToImage.toPng(previewContainerRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });

      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${serialNumber || 'mapping'}_${itemType}_mockup.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      console.error('マッピング保存エラー:', e);
      alert('マッピング画像の保存に失敗しました。');
    } finally {
      setMockupSubmitting(false);
    }
  };

  const handleOrderClick = async (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
    e.preventDefault();
    if (isOrdering) return;

    setIsOrdering(true);
    setErrorMsg('');

    try {
      let finalImg = blobUrl || imageUrl;
      const validSerial = serialNumber || `KOMON-${Math.floor(1000 + Math.random() * 9000)}`;
      if (!serialNumber) setSerialNumber(validSerial);

      // メイン画像を事前にURL化（京袋帯の前腹カスタム画像と結合する前に確実にBlob保存）
      if (finalImg && finalImg.startsWith('data:')) {
        const uploadRes = await fetch('/api/upload-blob', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Data: finalImg, filename: `${validSerial}_${itemType}.png` }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.url) {
          finalImg = uploadData.url;
        } else {
          throw new Error('画像データのアップロードに失敗しました。');
        }
      } else if (finalImg && finalImg.startsWith('/')) {
        finalImg = `https://design.gofukuyasan.com${finalImg}`;
      }

      if (itemType === 'kyobukuro' && customHaraUrl) {
        let finalHaraUrl = customHaraUrl;
        if (finalHaraUrl.startsWith('data:')) {
          const haraRes = await fetch('/api/upload-blob', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ base64Data: finalHaraUrl, filename: `${validSerial}_hara.png` }),
          });
          const haraData = await haraRes.json();
          if (haraData.url) {
            finalHaraUrl = haraData.url;
          }
        }
        finalImg = `${finalImg}, ${finalHaraUrl}`;
      }

      const finalTitle = patternTitle.trim() || '（無題）';

      // トートバッグ持ち手カラーの日本語表記
      const handleColorObj = TRADITIONAL_COLORS.find(
        (c) => c.hex.toLowerCase() === toteHandleColor.toLowerCase()
      );
      const handleColorLabel =
        toteHandleColor === 'pattern'
          ? '共布(同じ柄)'
          : handleColorObj
            ? `${handleColorObj.name.split(' ')[0]}(${toteHandleColor})`
            : toteHandleColor;

      let orderTitle = finalTitle;
      if (itemType === 'scarf') orderTitle = `【スカーフ】${finalTitle}`;
      if (itemType === 'tote') orderTitle = `【トートキット｜持ち手:${handleColorLabel}】${finalTitle}`;

      // メール送信・クリップボードコピー・MakeShop商品URL生成は makeshop.ts に一本化
      const result = await submitOrder({
        title: orderTitle,
        serialNumber: validSerial,
        imageUrl: finalImg,
        itemType,
        handleColor: itemType === 'tote' ? handleColorLabel : undefined,
      });

      if (result.message) alert(result.message);
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : '注文画面への遷移中にエラーが発生しました');
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f4f5] text-zinc-900 flex flex-col font-sans">
      {/* リニューアル用スリムブランドヘッダー */}
      <header className="w-full bg-white border-b border-zinc-200 shadow-xs">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-bold tracking-[0.28em] text-zinc-400 uppercase">
                GOFUKUYASAN
              </span>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black tracking-wide text-zinc-950 truncate">
                  妄想きもの図案帳
                </h1>
                <span className="px-1.5 py-0.5 bg-[#8b1e2a] text-white text-[9px] font-black tracking-widest rounded-sm shrink-0">
                  RENEWED
                </span>
              </div>
            </div>
            <span className="hidden md:inline-block h-6 w-px bg-zinc-200 mx-1" />
            <span className="hidden md:inline-block text-[11px] font-medium text-zinc-500 tracking-wider">
              AI着物・帯・雑貨 図案スタジオ
            </span>
          </div>

          <nav className="flex items-center gap-3 sm:gap-5 shrink-0">
            <a
              href={IROLAB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-600 hover:text-zinc-950 transition-colors"
            >
              <span className="hidden sm:inline">イロラボ（色無地・格子・水玉）</span>
              <span className="sm:hidden">イロラボ</span>
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <path d="M7 17L17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </a>

            <a
              href="/gallery"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold tracking-[0.16em] text-zinc-900 hover:text-[#8b1e2a] border-b border-zinc-900 hover:border-[#8b1e2a] pb-0.5 transition-colors uppercase"
            >
              <span>VIEW GALLERY</span>
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <path d="M7 17L17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </a>
          </nav>
        </div>
      </header>

      {/* メインワークスペース */}
      <main className="w-full max-w-[1536px] mx-auto flex-1 flex flex-col lg:flex-row lg:gap-8 items-start justify-center px-3 sm:px-5 lg:px-8 pt-4 sm:pt-6 pb-8">
        {/* 左側：プレビューエリア */}
        <div className="w-full lg:w-[55%] shrink-0">
          <PreviewArea
            imageUrl={imageUrl}
            blobUrl={blobUrl}
            rotatedPatternUrl={rotatedPatternUrl}
            serialNumber={serialNumber}
            itemType={itemType}
            displayMode={displayMode}
            obiLiningColor={obiLiningColor}
            setObiLiningColor={setObiLiningColor}
            kimonoHaneriColor={kimonoHaneriColor}
            setKimonoHaneriColor={setKimonoHaneriColor}
            kimonoObiageColor={kimonoObiageColor}
            setKimonoObiageColor={setKimonoObiageColor}
            kimonoObiColor={kimonoObiColor}
            setKimonoObiColor={setKimonoObiColor}
            toteHandleColor={toteHandleColor}
            setToteHandleColor={setToteHandleColor}
            customObiUrl={customObiUrl}
            setCustomObiUrl={setCustomObiUrl}
            handleCustomObiUpload={handleCustomObiUpload}
            customHaraUrl={customHaraUrl}
            setCustomHaraUrl={setCustomHaraUrl}
            handleCustomHaraUpload={handleCustomHaraUpload}
            mockupSubmitting={mockupSubmitting}
            previewRef={previewRef}
            previewContainerRef={previewContainerRef}
            handleItemTypeChange={setItemType}
            setDisplayMode={setDisplayMode}
            handleDownloadMapping={handleDownloadMapping}
            UNIVERSAL_SCALE_FACTOR={UNIVERSAL_SCALE_FACTOR}
          />
        </div>

        {/* 右側：2モード切替タブ ＆ 操作パネル */}
        <div className="w-full lg:w-[45%] flex flex-col gap-3 mt-4 lg:mt-0">
          {/* 2モード切替タブ（見やすくゆとりのある設計） */}
          <div className="bg-white border border-zinc-200 shadow-sm p-1.5 grid grid-cols-2 gap-1.5 rounded-md">
            <button
              type="button"
              onClick={() => setCreationMode('ai')}
              className={`py-3 px-2 text-xs sm:text-sm font-black rounded transition-all inline-flex items-center justify-center gap-1.5 ${
                creationMode === 'ai'
                  ? 'bg-zinc-950 text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
              </svg>
              <span>テーマから図案をつくる</span>
            </button>
            <button
              type="button"
              onClick={() => setCreationMode('upload')}
              className={`py-3 px-2 text-xs sm:text-sm font-black rounded transition-all inline-flex items-center justify-center gap-1.5 ${
                creationMode === 'upload'
                  ? 'bg-zinc-950 text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span>手持ちの画像で作る</span>
            </button>
          </div>

          {creationMode === 'upload' ? (
            <div className="bg-white border border-zinc-200 shadow-md p-5 sm:p-7 flex flex-col gap-5 animate-fade-in rounded-md text-left">
              <div>
                <h2 className="text-sm font-black text-zinc-900 tracking-wider mb-1.5">
                  自作・外部AI画像の持ち込み
                </h2>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Midjourneyやお持ちの画像生成AI、手描きイラストの画像をアップロードして原寸でマッピングシミュレーションできます。
                </p>
              </div>

              <div className="border-2 border-dashed border-zinc-300 rounded-md p-7 bg-zinc-50 hover:bg-zinc-100/80 transition-colors flex flex-col items-center justify-center text-center">
                <label className="cursor-pointer flex flex-col items-center justify-center w-full">
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-zinc-600 mb-2.5"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span className="text-xs sm:text-sm font-bold text-zinc-900 mb-1">
                    {uploadingImage ? '画像をアップロード中...' : 'メイン図案を選択する'}
                  </span>
                  <span className="text-[11px] text-zinc-500">推奨形式：正方形 (1:1) / PNG または JPEG</span>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleUserImageUpload}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 text-red-700 border border-red-200 text-xs font-bold rounded-md">
                  {errorMsg}
                </div>
              )}

              {imageUrl && !imageUrl.includes('sample_piano_cat') && (
                <div className="flex flex-col gap-3">
                  <div className="p-3 bg-zinc-100 border border-zinc-200 rounded-md flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={imageUrl}
                        alt=""
                        className="w-11 h-11 object-cover rounded border border-zinc-300 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-900 truncate">{patternTitle}</p>
                        <p className="text-[10.5px] font-mono text-zinc-500">{serialNumber}</p>
                      </div>
                    </div>
                    <span className="text-[10.5px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded shrink-0">
                      反映中
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleExtractPrompt}
                    disabled={analyzingImage || uploadingImage}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-bold rounded-md shadow transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                    </svg>
                    <span>
                      {analyzingImage
                        ? '写真の色・柄をAI解析中...'
                        : 'この写真から特徴を抽出して図案づくりへ送る'}
                    </span>
                  </button>
                  <p className="text-[10.5px] text-zinc-500 text-center -mt-1.5">
                    ※写真から配色・タッチ・模様の特徴だけを抽出し、新しく図案化できます
                  </p>
                </div>
              )}

              {itemType === 'kyobukuro' && (
                <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-md flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-zinc-800 block">京袋帯：前腹（お腹正面）の個別画像</span>
                      <p className="text-[10.5px] text-zinc-500 mt-0.5">太鼓と別の柄を合わせたい場合のみ設定</p>
                    </div>
                    {customHaraUrl && (
                      <button
                        type="button"
                        onClick={() => setCustomHaraUrl(null)}
                        className="text-[11px] text-red-600 underline font-bold shrink-0"
                      >
                        解除
                      </button>
                    )}
                  </div>
                  <label className="py-2.5 text-[11px] font-bold text-center rounded border border-zinc-300 bg-white hover:bg-zinc-100 cursor-pointer transition-colors block">
                    {customHaraUrl ? '前腹の画像を変更する' : '＋ 前腹の個別画像をアップロード'}
                    <input type="file" accept="image/*" onChange={handleCustomHaraUpload} className="hidden" />
                  </label>
                </div>
              )}

              {itemType === 'kimono' && (
                <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-md flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-zinc-800 block">着物：帯の個別画像</span>
                      <p className="text-[10.5px] text-zinc-500 mt-0.5">自作の帯柄をコーディネートに重ねたい場合のみ設定</p>
                    </div>
                    {customObiUrl && (
                      <button
                        type="button"
                        onClick={() => setCustomObiUrl(null)}
                        className="text-[11px] text-red-600 underline font-bold shrink-0"
                      >
                        解除
                      </button>
                    )}
                  </div>
                  <label className="py-2.5 text-[11px] font-bold text-center rounded border border-zinc-300 bg-white hover:bg-zinc-100 cursor-pointer transition-colors block">
                    {customObiUrl ? '帯の画像を変更する' : '＋ 帯の個別画像をアップロード'}
                    <input type="file" accept="image/*" onChange={handleCustomObiUpload} className="hidden" />
                  </label>
                </div>
              )}

              <div className="border-t border-zinc-200 pt-4 flex flex-col gap-3">
                <div>
                  <h3 className="text-xs font-black text-zinc-900 mb-1">外部AI生成用・末尾プロンプト</h3>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    Midjourney等で思い通りの帯・着物データを作る際、プロンプトの末尾に足して出力してください。
                  </p>
                </div>

                {[
                  {
                    type: 'seamless' as const,
                    label: '小紋・総柄（半幅帯・着物向け：リピート柄）',
                    text: PROMPT_SEAMLESS,
                  },
                  {
                    type: 'centered' as const,
                    label: 'お太鼓・絵羽（京袋帯向け：センター主役）',
                    text: PROMPT_CENTERED,
                  },
                  {
                    type: 'scarf' as const,
                    label: 'スカーフ柄（100cmウールスカーフ向け：額縁構図）',
                    text: PROMPT_SCARF,
                  },
                ].map((item) => (
                  <div key={item.type} className="p-3 bg-zinc-50 border border-zinc-200 rounded-md flex flex-col gap-2">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-[11px] font-bold text-zinc-800">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(item.text, item.type)}
                        className={`text-[10.5px] font-bold px-3 py-1 rounded shrink-0 transition-colors ${
                          copiedPromptType === item.type
                            ? 'bg-emerald-600 text-white'
                            : 'bg-zinc-900 text-white hover:bg-zinc-800'
                        }`}
                      >
                        {copiedPromptType === item.type ? 'コピー完了' : 'コピー'}
                      </button>
                    </div>
                    <code className="text-[10.5px] font-mono bg-white p-2.5 rounded border border-zinc-200 text-zinc-700 break-all select-all leading-relaxed">
                      {item.text}
                    </code>
                  </div>
                ))}
              </div>

              {imageUrl && !imageUrl.includes('sample_piano_cat') && (
                <div className="border-t border-zinc-200 pt-4 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsPolicyOpen(true)}
                    className="text-[11px] font-bold text-zinc-500 hover:text-zinc-900 underline text-center inline-flex items-center justify-center gap-1 mb-1"
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-zinc-700"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <span>当店のAI・著作権ポリシーと安心への取り組み</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadOriginal}
                    className="w-full py-3 text-xs font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 rounded-md transition-colors"
                  >
                    ↓ アップロード原寸画像を保存
                  </button>
                  <button
                    type="button"
                    onClick={handleOrderClick}
                    disabled={uploadingImage || isOrdering}
                    className="w-full py-3.5 text-center text-xs sm:text-sm font-black text-white bg-[#8b1e2a] hover:bg-[#721822] rounded-md shadow-md transition-colors disabled:opacity-50"
                  >
                    {uploadingImage
                      ? '画像を準備中...'
                      : isOrdering
                        ? '注文画面へ移動中...'
                        : 'この持ち込み画像で仕立てる（注文へ）'}
                  </button>
                </div>
              )}

              {/* 姉妹サイト「イロラボ」への控えめな誘導リンク */}
              <div className="pt-3 border-t border-zinc-200 text-center">
                <a
                  href={IROLAB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-900 underline decoration-zinc-300 hover:decoration-zinc-900 transition-colors"
                >
                  <span>色無地・格子・水玉・縞などの柄カスタムは姉妹サイト「{IROLAB_NAME}」へ移行しました</span>
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                  >
                    <path d="M7 17L17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </a>
              </div>
            </div>
          ) : (
            <div className="w-full">
              <ControlPanel
                itemType={itemType}
                tasteMode={tasteMode}
                setTasteMode={setTasteMode}
                motif={motif}
                setMotif={setMotif}
                selectedTags={selectedTags}
                setSelectedTags={setSelectedTags}
                setImageUrl={setImageUrl}
                setBlobUrl={setBlobUrl}
                patternScale={patternScale}
                setPatternScale={setPatternScale}
                selectedColors={selectedColors}
                setSelectedColors={setSelectedColors}
                handleColorToggle={handleColorToggle}
                showColorPalette={showColorPalette}
                setShowColorPalette={setShowColorPalette}
                density={density}
                setDensity={setDensity}
                agreed={agreed}
                setAgreed={setAgreed}
                errorMsg={errorMsg}
                loading={loading}
                generatingMode={generatingMode}
                remainingFlux={remainingFlux}
                remainingOpenAI={remainingOpenAI}
                ticketRemaining={ticketRemaining}
                loadingStep={loadingStep}
                handleGenerate={handleGenerate}
                imageUrl={imageUrl}
                patternTitle={patternTitle}
                setPatternTitle={setPatternTitle}
                handleDownloadOriginal={handleDownloadOriginal}
                handleOrderClick={handleOrderClick}
                premiumCode={premiumCode}
                setPremiumCode={handleSetPremiumCode}
                premiumStatusMsg={premiumStatusMsg}
                referenceImageUrl={referenceImageUrl}
                setReferenceImageUrl={setReferenceImageUrl}
                arrangeMode={arrangeMode}
                setArrangeMode={setArrangeMode}
                onOpenPolicy={() => setIsPolicyOpen(true)}
              />
            </div>
          )}
        </div>
      </main>

      {/* フッター */}
      <footer className="w-full max-w-[1536px] mx-auto px-4 py-7 mt-4 border-t border-zinc-200 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs">
        {CURRENT_NOTICE.enabled && (
          <button
            type="button"
            onClick={() => setIsNoticeOpen(true)}
            className="font-bold text-zinc-600 hover:text-zinc-950 underline transition-colors"
          >
            {CURRENT_NOTICE.category}を確認する
          </button>
        )}
        <a
          href={IROLAB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-zinc-600 hover:text-zinc-950 underline inline-flex items-center gap-1 transition-colors"
        >
          <span>{IROLAB_NAME}（格子・水玉・縞）</span>
          <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>
        <button
          type="button"
          onClick={() => setIsPolicyOpen(true)}
          className="font-bold text-zinc-500 hover:text-zinc-900 underline transition-colors"
        >
          AI・著作権ポリシー
        </button>
      </footer>

      {/* AI・著作権ポリシー モーダル */}
      {isPolicyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="当店のAI・著作権ポリシーと安心への取り組み"
          className="fixed inset-0 z-[99999] bg-zinc-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsPolicyOpen(false)}
        >
          <div
            className="bg-white rounded-md shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 p-4 sticky top-0 z-10 flex justify-between items-center">
              <h3 className="text-sm font-bold text-white tracking-wider flex items-center gap-2">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-amber-400"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>当店のAI・著作権ポリシーと安心への取り組み</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPolicyOpen(false)}
                aria-label="閉じる"
                className="text-zinc-400 hover:text-white p-1"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-zinc-800">
              <p className="text-xs leading-relaxed text-zinc-600 mb-2">
                「妄想きもの図案帳」をご利用いただきありがとうございます。クリエイターの皆様、そしてすべての利用者の皆様に安心してお使いいただけるよう、当店の明確なポリシーをお約束いたします。
              </p>

              <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-md">
                <h4 className="font-bold text-xs sm:text-sm text-zinc-900 mb-2 flex items-center gap-2">
                  <span className="bg-zinc-900 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                    1
                  </span>
                  AI学習への無断利用は一切行いません
                </h4>
                <p className="text-xs leading-relaxed text-zinc-600">
                  お預かりした画像や入力されたプロンプトが、AIの学習データとして無断で使われることは絶対にありません。当ツールが連携しているAIシステム（API）は、入力データがモデル学習に利用されないセキュアな設計となっております。クリエイター様の権利と大切な作品データを固く守ります。
                </p>
              </div>

              <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-md">
                <h4 className="font-bold text-xs sm:text-sm text-zinc-900 mb-2 flex items-center gap-2">
                  <span className="bg-zinc-900 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                    2
                  </span>
                  セーフティ機能と「人の目」による厳格なチェック
                </h4>
                <p className="text-xs leading-relaxed text-zinc-600">
                  システム内部で「NGワードブロック」および「AI側の公序良俗フィルター」が常に稼働しております。さらに、お仕立てへ進むデータはすべて、
                  <strong>製作前に熟練スタッフが必ず目視確認</strong>
                  いたします。既存のキャラクターや著名な作品など、第三者の著作権や商標権を侵害する恐れがある図案につきましては、厳格に製作をお断りさせていただきます。
                </p>
              </div>

              <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-md">
                <h4 className="font-bold text-xs sm:text-sm text-zinc-900 mb-2 flex items-center gap-2">
                  <span className="bg-zinc-900 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                    3
                  </span>
                  「完全オリジナルデータ」でのご入稿も引き続き大歓迎です
                </h4>
                <p className="text-xs leading-relaxed text-zinc-600">
                  AIはあくまで「絵が描けない方・アイデアを広げたい方」のための補助ツールです。ご自身でイラストやデザインを描かれるクリエイター様向けの「完全オリジナルデータ入稿（AI非使用）」も、当店の主力サービスとして今後も大切に承ってまいります。
                </p>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-4">
              <div className="pt-4 border-t border-zinc-200 flex flex-col gap-2">
                <p className="text-xs text-zinc-600 leading-relaxed font-bold">なぜこのツールを作ったのか？</p>
                <p className="text-[11px] text-zinc-500 leading-relaxed mb-1">
                  AI活用に関する当店のスタンスや、クリエイター様への想い、そして過去の経緯につきましては、店主のnoteでも詳しくお話ししております。
                </p>
                <a
                  href="https://note.com/gofukuyasan/n/nefe580fa50f4"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800 hover:text-[#8b1e2a] underline transition-colors"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                  <span>note記事：ゴフクヤサンのAI活用とスタンスについて ＞</span>
                </a>
              </div>
            </div>

            <div className="p-4 bg-zinc-100 border-t border-zinc-200 text-center rounded-b-md">
              <button
                type="button"
                onClick={() => setIsPolicyOpen(false)}
                className="px-8 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded shadow-sm transition-colors"
              >
                確認して閉じる
              </button>
            </div>
          </div>
        </div>
      )}

      <NoticeModal isOpen={isNoticeOpen} onClose={handleCloseNotice} />
    </div>
  );
}
