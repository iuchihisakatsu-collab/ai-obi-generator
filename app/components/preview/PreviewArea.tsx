// app/components/preview/PreviewArea.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TRADITIONAL_COLORS } from '../../lib/constants';

export type ItemType = 'hanhaba' | 'kyobukuro' | 'kimono' | 'scarf' | 'tote' | 'textile';

export interface PreviewAreaProps {
  imageUrl: string;
  blobUrl: string;
  rotatedPatternUrl: string;
  serialNumber: string;
  itemType: ItemType;
  displayMode: 'mockup' | 'trim' | 'data';
  obiLiningColor: string;
  setObiLiningColor: (c: string) => void;
  kimonoHaneriColor: string;
  setKimonoHaneriColor: (c: string) => void;
  kimonoObiageColor: string;
  setKimonoObiageColor: (c: string) => void;
  kimonoObiColor: string;
  setKimonoObiColor: (c: string) => void;
  toteHandleColor: string;
  setToteHandleColor: (c: string) => void;
  customObiUrl: string | null;
  setCustomObiUrl?: (url: string | null) => void;
  handleCustomObiUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  customHaraUrl?: string | null;
  setCustomHaraUrl?: (url: string | null) => void;
  handleCustomHaraUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  mockupSubmitting: boolean;
  previewRef: React.RefObject<HTMLDivElement | null>;
  previewContainerRef: React.RefObject<HTMLDivElement | null>;
  handleItemTypeChange: (type: ItemType) => void;
  setDisplayMode: (mode: 'mockup' | 'trim' | 'data') => void;
  handleDownloadMapping: () => void;
  UNIVERSAL_SCALE_FACTOR: number;
}

export default function PreviewArea(props: PreviewAreaProps) {
  const {
    imageUrl,
    blobUrl,
    rotatedPatternUrl,
    serialNumber,
    itemType,
    displayMode,
    obiLiningColor,
    setObiLiningColor,
    kimonoHaneriColor,
    setKimonoHaneriColor,
    kimonoObiageColor,
    setKimonoObiageColor,
    kimonoObiColor,
    setKimonoObiColor,
    toteHandleColor,
    setToteHandleColor,
    customObiUrl,
    setCustomObiUrl,
    handleCustomObiUpload,
    customHaraUrl,
    setCustomHaraUrl,
    handleCustomHaraUpload,
    mockupSubmitting,
    previewRef,
    previewContainerRef,
    handleItemTypeChange,
    setDisplayMode,
    handleDownloadMapping,
    UNIVERSAL_SCALE_FACTOR,
  } = props;

  const [activeFloatPalette, setActiveFloatPalette] = useState<
    'lining' | 'haneri' | 'obiage' | 'obi' | 'hara' | 'toteHandle' | null
  >(null);
  const [isZoomModalOpen, setIsZoomModalOpen] = useState<boolean>(false);
  const [showTuningPanel, setShowTuningPanel] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Escキーで拡大モーダル・フロートパレットを閉じる
  useEffect(() => {
    if (!isZoomModalOpen && !activeFloatPalette) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomModalOpen) {
          setIsZoomModalOpen(false);
        } else {
          setActiveFloatPalette(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomModalOpen, activeFloatPalette]);

  // ★ 1. 半幅帯パーツ定義（確定数値を初期値に完全焼き付け）
  const [hanhabaOffsets, setHanhabaOffsets] = useState([
    { id: '01_a', name: 'Layer01_a（奥羽・右側）', file: 'hanhaba_Layer01_a.png', z: 10, rot: 1, scale: 111, x: 69, y: 50 },
    { id: '01_b', name: 'Layer01_b（奥羽・左下）', file: 'hanhaba_Layer01_b.png', z: 15, rot: 3, scale: 100, x: 33, y: 50 },
    { id: '02', name: 'Layer02（奥羽・右）', file: 'hanhaba_Layer02.png', z: 20, rot: 5, scale: 108, x: 63, y: 56 },
    { id: '03', name: 'Layer03（奥垂れ）', file: 'hanhaba_Layer03.png', z: 30, rot: 13, scale: 100, x: 32, y: 40 },
    { id: '04', name: 'Layer04（手前羽・左）', file: 'hanhaba_Layer04.png', z: 40, rot: 3, scale: 109, x: 59, y: 58 },
    { id: '05', name: 'Layer05（手前羽・右）', file: 'hanhaba_Layer05.png', z: 50, rot: -8, scale: 100, x: 22, y: 35 },
    { id: '06', name: 'Layer06（手前垂れ・基準）', file: 'hanhaba_Layer06.png', z: 60, rot: -93, scale: 107, x: 74, y: 43 },
  ]);

  // ★ 2. 京袋帯パーツ定義（確定数値を初期値に反映）
  const [kyobukuroOffsets, setKyobukuroOffsets] = useState([
    { id: 'hara', name: '前腹（胴回り）', file: 'kyoubukurohara.png', z: 30, rot: 90, scale: 85, x: 50, y: 50 },
    { id: 'tare', name: '垂れ先', file: 'kyoubukurotare.png', z: 40, rot: -1, scale: 100, x: 76.5, y: 47 },
    { id: 'taiko', name: 'お太鼓', file: 'kyoubukurotakio.png', z: 50, rot: 1, scale: 100, x: 75.5, y: 47 },
  ]);

  // ★ 3. 着物パーツ定義（確定数値を初期値に反映）
  const [kimonoOffsets, setKimonoOffsets] = useState([
    { id: 'usiromigoro', name: '後ろ身頃', file: 'usiromigoro_75.png', z: 2, rot: -15, scale: 100, x: 50, y: 50 },
    { id: 'hidarisode2', name: '左袖（奥）', file: 'hidarisode2_175.png', z: 3, rot: 85, scale: 100, x: 49, y: 50 },
    { id: 'hidarisode', name: '左袖（手前）', file: 'hidarisode_150.png', z: 4, rot: 60, scale: 100, x: 49.5, y: 50 },
    { id: 'migisode', name: '右袖', file: 'migisode_165.png', z: 5, rot: 75, scale: 100, x: 49, y: 50 },
    { id: 'maemigoro2', name: '前身頃（下）', file: 'maemigoro2_140.png', z: 6, rot: 75, scale: 100, x: 45.5, y: 50 },
    { id: 'maemigoro', name: '前身頃（上）', file: 'maemigoro_105.png', z: 7, rot: 15, scale: 100, x: 50, y: 50 },
    { id: 'maeokumi', name: '前衽（おくみ）', file: 'maeokumi_110.png', z: 8, rot: 20, scale: 100, x: 50, y: 50 },
    { id: 'migieri', name: '右衿', file: 'migieri_65.png', z: 9, rot: -25, scale: 100, x: 47.5, y: 50 },
    { id: 'hidarieri', name: '左衿', file: 'hidarieri_117.png', z: 10, rot: 31, scale: 100, x: 52, y: 50 },
  ]);

  // ★ 4. トートバッグパーツ定義（撮影PNGマスク使用・確定数値反映済み）
  const [toteOffsets, setToteOffsets] = useState([
    { id: 'body', name: 'バッグ本体', file: 'tote_mask_body.png', z: 20, rot: 3, scale: 100, x: 46, y: 69.5 },
    { id: 'handle', name: '持ち手', file: 'tote_mask_handle.png', z: 30, rot: -12, scale: 100, x: 58, y: 49.5 },
  ]);

  // アイテム別のスライダー変更ハンドラ
  const handleOffsetChange = (index: number, axis: 'x' | 'y' | 'rot' | 'scale', value: number) => {
    if (itemType === 'hanhaba') {
      setHanhabaOffsets((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], [axis]: value };
        return next;
      });
    } else if (itemType === 'kyobukuro') {
      setKyobukuroOffsets((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], [axis]: value };
        return next;
      });
    } else if (itemType === 'kimono') {
      setKimonoOffsets((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], [axis]: value };
        return next;
      });
    } else if (itemType === 'tote') {
      setToteOffsets((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], [axis]: value };
        return next;
      });
    }
  };

  // アイテム別の確定コードコピーハンドラ
  const handleCopyCode = () => {
    let code = '';
    if (itemType === 'hanhaba') {
      code =
        `  const hanhabaLayers = [\n` +
        hanhabaOffsets
          .map(
            (l) =>
              `    { id: '${l.id}', file: '${l.file}', z: ${l.z}, rot: ${l.rot}, scale: ${l.scale}, bgX: '${l.x}%', bgY: '${l.y}%' },`
          )
          .join('\n') +
        `\n  ];`;
    } else if (itemType === 'kyobukuro') {
      code =
        `  const kyobukuroLayers = [\n` +
        kyobukuroOffsets
          .map(
            (l) =>
              `    { id: '${l.id}', file: '${l.file}', z: ${l.z}, rot: ${l.rot}, scale: ${l.scale}, bgX: '${l.x}%', bgY: '${l.y}%' },`
          )
          .join('\n') +
        `\n  ];`;
    } else if (itemType === 'kimono') {
      code =
        `  const kimonoParts = [\n` +
        kimonoOffsets
          .map(
            (l) =>
              `    { id: '${l.id}', file: '${l.file}', z: ${l.z}, rot: ${l.rot}, scale: ${l.scale}, bgX: '${l.x}%', bgY: '${l.y}%' },`
          )
          .join('\n') +
        `\n  ];`;
    } else if (itemType === 'tote') {
      code =
        `  const toteLayers = [\n` +
        toteOffsets
          .map(
            (l) =>
              `    { id: '${l.id}', file: '${l.file}', z: ${l.z}, rot: ${l.rot}, scale: ${l.scale}, bgX: '${l.x}%', bgY: '${l.y}%' },`
          )
          .join('\n') +
        `\n  ];`;
    }
    const label =
      itemType === 'hanhaba'
        ? '半幅帯'
        : itemType === 'kyobukuro'
          ? '京袋帯'
          : itemType === 'tote'
            ? 'トートバッグ'
            : '着物';
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard
        .writeText(code)
        .then(() => {
          alert(`【${label}】の確定コードをコピーしました！チャットに貼り付けてください。`);
        })
        .catch(() => {
          alert('クリップボードへのコピーに失敗しました。');
        });
    }
  };

  if (!imageUrl) return null;

  const effectivePatternUrl = rotatedPatternUrl || blobUrl || imageUrl;

  // ★ 全アイテム共通・実寸ロック黄金比率（マスター400mm角基準）
  const baseScale = 400 * UNIVERSAL_SCALE_FACTOR;

  const v = '35';

  // 半幅帯マッピングのレイヤー描画
  const renderHanhabaLayers = () => (
    <div className="relative w-full h-full overflow-hidden">
      {hanhabaOffsets.map((layer) => (
        <div
          key={layer.id}
          className="absolute inset-0 pointer-events-none"
          style={{
            zIndex: layer.z,
            maskImage: `url('/${layer.file}?v=${v}')`,
            WebkitMaskImage: `url('/${layer.file}?v=${v}')`,
            maskSize: 'contain',
            WebkitMaskSize: 'contain',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-25%',
              left: '-25%',
              width: '150%',
              height: '150%',
              backgroundImage: `url(${effectivePatternUrl})`,
              backgroundSize: `${baseScale * (layer.scale / 100)}% auto`,
              backgroundRepeat: 'repeat',
              backgroundPosition: `${layer.x}% ${layer.y}%`,
              transform: `rotate(${layer.rot}deg)`,
              transformOrigin: 'center center',
              backgroundColor: 'transparent',
              filter: 'brightness(1.06) contrast(1.05)',
              transition: 'background-position 0.05s ease-out, transform 0.05s ease-out, background-size 0.05s ease-out',
            }}
          />
        </div>
      ))}

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 65,
          maskImage: `url('/hanhaba_Layer07.png?v=${v}')`,
          WebkitMaskImage: `url('/hanhaba_Layer07.png?v=${v}')`,
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      >
        <div className="w-full h-full" style={{ backgroundColor: obiLiningColor }} />
      </div>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 70,
          backgroundImage: `url('/hanhaba_Layer_kage.png?v=${v}')`,
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          mixBlendMode: 'multiply',
          opacity: 0.35,
        }}
      />
    </div>
  );

  // 京袋帯マッピングのレイヤー描画（スライダー連動）
  const renderKyobukuroLayers = () => (
    <div className="relative w-full h-full overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 10 }}>
        <img src={`/kyoubukurogrand.png?v=${v}`} alt="" className="w-full h-full object-contain" />
      </div>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 20,
          maskImage: `url('/kyoubukurouraji.png?v=${v}')`,
          WebkitMaskImage: `url('/kyoubukurouraji.png?v=${v}')`,
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      >
        <div className="w-full h-full" style={{ backgroundColor: obiLiningColor }} />
      </div>

      {kyobukuroOffsets.map((layer) => {
        const isHara = layer.id === 'hara';
        const useIndividualHara = isHara && !!customHaraUrl;

        const layerPatternUrl = useIndividualHara ? customHaraUrl : effectivePatternUrl;
        const layerRot = useIndividualHara ? 0 : layer.rot;
        const layerBgPos = useIndividualHara ? 'center center' : `${layer.x}% ${layer.y}%`;
        const layerBgSize = useIndividualHara ? 'cover' : `${baseScale * (layer.scale / 100)}% auto`;
        const layerRepeat = useIndividualHara ? 'no-repeat' : 'repeat';

        return (
          <div
            key={layer.id}
            className="absolute inset-0 pointer-events-none"
            style={{
              zIndex: layer.z,
              maskImage: `url('/${layer.file}?v=${v}')`,
              WebkitMaskImage: `url('/${layer.file}?v=${v}')`,
              maskSize: 'contain',
              WebkitMaskSize: 'contain',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskPosition: 'center',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-25%',
                left: '-25%',
                width: '150%',
                height: '150%',
                backgroundImage: `url(${layerPatternUrl})`,
                backgroundSize: layerBgSize,
                backgroundRepeat: layerRepeat,
                backgroundPosition: layerBgPos,
                transform: `rotate(${layerRot}deg)`,
                transformOrigin: 'center center',
                backgroundColor: 'transparent',
                filter: 'brightness(1.06) contrast(1.05)',
                transition: 'background-position 0.05s ease-out, transform 0.05s ease-out, background-size 0.05s ease-out',
              }}
            />
          </div>
        );
      })}

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 60,
          backgroundImage: `url('/kyoubukuromask.png?v=${v}')`,
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          mixBlendMode: 'multiply',
          opacity: 0.35,
        }}
      />
    </div>
  );

  // 着物マッピングのレイヤー描画（スライダー連動）
  const renderKimonoLayers = () => (
    <div className="relative w-full h-full overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 1 }}>
        <img src={`/haikei.png?v=${v}`} alt="" className="w-full h-full object-contain" />
      </div>

      {kimonoOffsets.map((part) => (
        <div
          key={part.id}
          className="absolute inset-0 pointer-events-none"
          style={{
            zIndex: part.z,
            maskImage: `url('/${part.file}?v=${v}')`,
            WebkitMaskImage: `url('/${part.file}?v=${v}')`,
            maskSize: 'contain',
            WebkitMaskSize: 'contain',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-25%',
              left: '-25%',
              width: '150%',
              height: '150%',
              backgroundImage: `url(${effectivePatternUrl})`,
              backgroundSize: `${baseScale * (part.scale / 100)}% auto`,
              backgroundRepeat: 'repeat',
              backgroundPosition: `${part.x}% ${part.y}%`,
              transform: `rotate(${part.rot}deg)`,
              transformOrigin: 'center center',
              backgroundColor: 'transparent',
              filter: 'brightness(1.06) contrast(1.05)',
              transition: 'background-position 0.05s ease-out, transform 0.05s ease-out, background-size 0.05s ease-out',
            }}
          />
        </div>
      ))}

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 11,
          maskImage: `url('/haneri.png?v=${v}')`,
          WebkitMaskImage: `url('/haneri.png?v=${v}')`,
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      >
        <div className="w-full h-full" style={{ backgroundColor: kimonoHaneriColor }} />
      </div>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 12,
          maskImage: `url('/obiage.png?v=${v}')`,
          WebkitMaskImage: `url('/obiage.png?v=${v}')`,
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      >
        <div className="w-full h-full" style={{ backgroundColor: kimonoObiageColor }} />
      </div>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 13,
          maskImage: `url('/obi_2.png?v=${v}')`,
          WebkitMaskImage: `url('/obi_2.png?v=${v}')`,
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      >
        {customObiUrl ? (
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `url(${customObiUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          />
        ) : (
          <div className="w-full h-full" style={{ backgroundColor: kimonoObiColor }} />
        )}
      </div>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 14,
          backgroundImage: `url('/jyouzan.png?v=${v}')`,
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          mixBlendMode: 'multiply',
          opacity: 0.35,
        }}
      />
    </div>
  );

  // スカーフマッピング
  const renderScarfLayers = () => (
    <div className="relative w-full h-full flex items-center justify-center p-4 bg-[#f4f4f5]">
      <div
        className="w-full h-full shadow-lg border border-zinc-300 relative overflow-hidden"
        style={{
          backgroundImage: `url(${effectivePatternUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundColor: '#ffffff',
          filter: 'brightness(1.06) contrast(1.05)',
        }}
      >
        <div className="absolute inset-2 border border-dashed border-black/15 pointer-events-none" />
      </div>
    </div>
  );

  // トートバッグマッピング（撮影PNGマスク3枚を使用：tote_mask_body.png / tote_mask_handle.png / tote_shadow.png）
  const renderToteLayers = () => {
    const bodyLayer = toteOffsets[0];
    const handleLayer = toteOffsets[1];
    const isPatternHandle = toteHandleColor === 'pattern';

    return (
      <div className="relative w-full h-full overflow-hidden bg-white">
        {/* 1. バッグ本体（tote_mask_body.png） */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            zIndex: bodyLayer.z,
            maskImage: `url('/${bodyLayer.file}?v=${v}')`,
            WebkitMaskImage: `url('/${bodyLayer.file}?v=${v}')`,
            maskSize: 'contain',
            WebkitMaskSize: 'contain',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-25%',
              left: '-25%',
              width: '150%',
              height: '150%',
              backgroundImage: `url(${effectivePatternUrl})`,
              backgroundSize: `${baseScale * (bodyLayer.scale / 100)}% auto`,
              backgroundRepeat: 'repeat',
              backgroundPosition: `${bodyLayer.x}% ${bodyLayer.y}%`,
              transform: `rotate(${bodyLayer.rot}deg)`,
              transformOrigin: 'center center',
              backgroundColor: 'transparent',
              filter: 'brightness(1.06) contrast(1.05)',
              transition: 'background-position 0.05s ease-out, transform 0.05s ease-out, background-size 0.05s ease-out',
            }}
          />
        </div>

        {/* 2. 持ち手（tote_mask_handle.png） */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            zIndex: handleLayer.z,
            maskImage: `url('/${handleLayer.file}?v=${v}')`,
            WebkitMaskImage: `url('/${handleLayer.file}?v=${v}')`,
            maskSize: 'contain',
            WebkitMaskSize: 'contain',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }}
        >
          {isPatternHandle ? (
            <div
              style={{
                position: 'absolute',
                top: '-25%',
                left: '-25%',
                width: '150%',
                height: '150%',
                backgroundImage: `url(${effectivePatternUrl})`,
                backgroundSize: `${baseScale * (handleLayer.scale / 100)}% auto`,
                backgroundRepeat: 'repeat',
                backgroundPosition: `${handleLayer.x}% ${handleLayer.y}%`,
                transform: `rotate(${handleLayer.rot}deg)`,
                transformOrigin: 'center center',
                backgroundColor: 'transparent',
                filter: 'brightness(1.06) contrast(1.05)',
                transition: 'background-position 0.05s ease-out, transform 0.05s ease-out, background-size 0.05s ease-out',
              }}
            />
          ) : (
            <div className="w-full h-full transition-colors duration-150" style={{ backgroundColor: toteHandleColor }} />
          )}
        </div>

        {/* 3. 陰影・立体感オーバーレイ（tote_shadow.png） */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            zIndex: 40,
            backgroundImage: `url('/tote_shadow.png?v=${v}')`,
            backgroundSize: 'contain',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            mixBlendMode: 'multiply',
            opacity: 0.35,
          }}
        />
      </div>
    );
  };

  // テキスタイル反物マッピング（40cm物理スケール＋定規目盛り）
  const renderTextileLayers = () => (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-4 bg-[#f4f4f5]">
      <div className="w-full flex justify-between text-[10px] font-mono text-zinc-500 px-1 mb-1">
        <span>0cm</span>
        <span>10cm</span>
        <span>20cm</span>
        <span>30cm</span>
        <span>40cm</span>
      </div>
      <div
        className="w-full flex-1 border border-zinc-400 shadow-md relative overflow-hidden bg-white"
        style={{
          backgroundImage: `url(${effectivePatternUrl})`,
          backgroundSize: '50% auto',
          backgroundRepeat: 'repeat',
          backgroundPosition: 'center center',
          backgroundColor: '#ffffff',
          filter: 'brightness(1.06) contrast(1.05)',
        }}
      >
        <div className="absolute bottom-2 right-2 bg-black/75 text-white text-[10px] font-mono px-2 py-0.5 rounded-sm">
          1 REPEAT = 40cm × 40cm
        </div>
      </div>
    </div>
  );

  const currentOffsets =
    itemType === 'hanhaba'
      ? hanhabaOffsets
      : itemType === 'kyobukuro'
        ? kyobukuroOffsets
        : itemType === 'kimono'
          ? kimonoOffsets
          : toteOffsets;

  const selectedHandleColorObj = TRADITIONAL_COLORS.find(
    (c) => c.hex.toLowerCase() === toteHandleColor.toLowerCase()
  );

  const itemLabel =
    itemType === 'hanhaba'
      ? '半幅帯'
      : itemType === 'kyobukuro'
        ? '京袋帯'
        : itemType === 'tote'
          ? 'トートバッグ'
          : itemType === 'scarf'
            ? 'スカーフ'
            : itemType === 'textile'
              ? 'テキスタイル'
              : '着物';

  return (
    <div ref={previewRef} className="w-full shrink-0 lg:sticky lg:top-6 z-30 flex flex-col gap-3">
      <div className="bg-white border border-zinc-200 rounded-md shadow-lg overflow-hidden animate-fade-in">
        {/* アイテム切替（3列×2行グリッド） */}
        <div className="p-3 bg-zinc-950 text-white">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-[11px] font-bold text-zinc-300 tracking-wider">仕立てアイテムを選択</span>
            <div className="flex items-center gap-3">
              <span className="text-[10px] text-zinc-500 font-mono hidden sm:inline">40cm MASTER SCALE</span>
              <a
                href="/gallery"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.18em] text-zinc-200 hover:text-white border-b border-zinc-600 hover:border-white pb-0.5 transition-colors uppercase"
              >
                <span>GALLERY</span>
                <svg
                  width="10"
                  height="10"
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
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'hanhaba', label: '半幅帯' },
              { id: 'kyobukuro', label: '京袋帯' },
              { id: 'kimono', label: '着物' },
              { id: 'scarf', label: 'スカーフ' },
              { id: 'tote', label: 'トートバッグ' },
              { id: 'textile', label: 'テキスタイル' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  handleItemTypeChange(item.id as ItemType);
                  setActiveFloatPalette(null);
                  setDisplayMode('mockup');
                }}
                className={`py-2 px-2 text-xs font-bold rounded transition-all text-center ${
                  itemType === item.id
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 表示タブ */}
        <div className="px-3 py-2 border-b border-zinc-200 bg-zinc-50 flex gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setDisplayMode('mockup')}
            className={`flex-1 px-3 py-2 text-[11px] sm:text-xs font-bold tracking-wider transition-all border rounded whitespace-nowrap ${
              displayMode === 'mockup'
                ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                : 'bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-100'
            }`}
          >
            {itemLabel}プレビュー
          </button>

          {itemType === 'kyobukuro' && (
            <button
              type="button"
              onClick={() => setDisplayMode('trim')}
              className={`flex-1 px-3 py-2 text-[11px] sm:text-xs font-bold tracking-wider transition-all border rounded whitespace-nowrap ${
                displayMode === 'trim'
                  ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                  : 'bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-100'
              }`}
            >
              34cm 裁断イメージ
            </button>
          )}

          <button
            type="button"
            onClick={() => setDisplayMode('data')}
            className={`flex-1 px-3 py-2 text-[11px] sm:text-xs font-bold tracking-wider transition-all border rounded whitespace-nowrap ${
              displayMode === 'data'
                ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                : 'bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-100'
            }`}
          >
            {itemType === 'hanhaba' ? '18cm プリントデータ' : '40cm 原画データ'}
          </button>
        </div>

        {/* 描画エリア */}
        <div className="bg-[#e8e8eb] flex flex-col items-center justify-center p-3 sm:p-5 relative shadow-inner min-h-[320px]">
          {displayMode === 'mockup' && (
            <div className="w-full flex flex-col items-center animate-fade-in relative">
              {/* 全アイテム共通枠サイズ（幅いっぱい拡大表示） */}
              <div className="relative mx-auto w-full max-w-[640px] aspect-square isolate">
                {/* 1. マッピング画像（背面に描画） */}
                <div ref={previewContainerRef} className="w-full h-full relative overflow-hidden shadow-xl rounded-sm">
                  {itemType === 'hanhaba' && renderHanhabaLayers()}
                  {itemType === 'kyobukuro' && renderKyobukuroLayers()}
                  {itemType === 'kimono' && renderKimonoLayers()}
                  {itemType === 'scarf' && renderScarfLayers()}
                  {itemType === 'tote' && renderToteLayers()}
                  {itemType === 'textile' && renderTextileLayers()}
                </div>

                {/* 2. 最前面オーバーレイ層 */}
                <div className="absolute inset-0 pointer-events-none z-50">
                  {/* 拡大フロートボタン（右上） */}
                  <button
                    type="button"
                    onClick={() => setIsZoomModalOpen(true)}
                    className="pointer-events-auto absolute top-2.5 right-2.5 z-50 flex items-center gap-1.5 bg-zinc-950/90 hover:bg-black text-white px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wider shadow-lg transition-transform hover:scale-105 active:scale-95 border border-white/25"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      <line x1="11" y1="8" x2="11" y2="14" />
                      <line x1="8" y1="11" x2="14" y2="11" />
                    </svg>
                    <span>拡大</span>
                  </button>

                  {/* コーディネート・裏地・パーツ個別指定ボタンバー（左上） */}
                  {(itemType === 'kimono' || itemType === 'kyobukuro' || itemType === 'hanhaba' || itemType === 'tote') && (
                    <div className="pointer-events-auto absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded border border-zinc-300 shadow-lg max-w-[calc(100%-86px)]">
                      {itemType === 'tote' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveFloatPalette(activeFloatPalette === 'toteHandle' ? null : 'toteHandle')
                          }
                          className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-sm border transition-all ${
                            activeFloatPalette === 'toteHandle'
                              ? 'bg-zinc-950 text-white border-zinc-950'
                              : 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                          }`}
                        >
                          {toteHandleColor === 'pattern' ? (
                            <span
                              className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block bg-cover bg-center"
                              style={{ backgroundImage: `url(${effectivePatternUrl})` }}
                            />
                          ) : (
                            <span
                              className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block"
                              style={{ backgroundColor: toteHandleColor }}
                            />
                          )}
                          <span>
                            持ち手の色:{' '}
                            {toteHandleColor === 'pattern'
                              ? '共布(同じ柄)'
                              : selectedHandleColorObj
                                ? selectedHandleColorObj.name.split(' ')[0]
                                : '無地'}
                          </span>
                        </button>
                      ) : itemType === 'kimono' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveFloatPalette(activeFloatPalette === 'haneri' ? null : 'haneri')}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-sm border transition-all ${
                              activeFloatPalette === 'haneri'
                                ? 'bg-zinc-950 text-white border-zinc-950'
                                : 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block"
                              style={{ backgroundColor: kimonoHaneriColor }}
                            />
                            <span>半衿</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveFloatPalette(activeFloatPalette === 'obiage' ? null : 'obiage')}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-sm border transition-all ${
                              activeFloatPalette === 'obiage'
                                ? 'bg-zinc-950 text-white border-zinc-950'
                                : 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block"
                              style={{ backgroundColor: kimonoObiageColor }}
                            />
                            <span>帯揚</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveFloatPalette(activeFloatPalette === 'obi' ? null : 'obi')}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-sm border transition-all ${
                              activeFloatPalette === 'obi'
                                ? 'bg-zinc-950 text-white border-zinc-950'
                                : 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                            }`}
                          >
                            {customObiUrl ? (
                              <span
                                className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block bg-cover bg-center"
                                style={{ backgroundImage: `url(${customObiUrl})` }}
                              />
                            ) : (
                              <span
                                className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block"
                                style={{ backgroundColor: kimonoObiColor }}
                              />
                            )}
                            <span>帯{customObiUrl ? '(画像)' : ''}</span>
                          </button>
                        </>
                      ) : itemType === 'kyobukuro' ? (
                        <>
                          <button
                            type="button"
                            title="実際のお仕立てではストック20色の裏地から近似色を使用します"
                            onClick={() => setActiveFloatPalette(activeFloatPalette === 'lining' ? null : 'lining')}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-sm border transition-all ${
                              activeFloatPalette === 'lining'
                                ? 'bg-zinc-950 text-white border-zinc-950'
                                : 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block"
                              style={{ backgroundColor: obiLiningColor }}
                            />
                            <span>裏地の色</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveFloatPalette(activeFloatPalette === 'hara' ? null : 'hara')}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-sm border transition-all ${
                              activeFloatPalette === 'hara'
                                ? 'bg-zinc-950 text-white border-zinc-950'
                                : 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block bg-cover bg-center"
                              style={{ backgroundImage: `url(${customHaraUrl || effectivePatternUrl})` }}
                            />
                            <span>前腹{customHaraUrl ? '(画像)' : ''}</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          title="実際のお仕立てではストック20色の裏地から近似色を使用します"
                          onClick={() => setActiveFloatPalette(activeFloatPalette === 'lining' ? null : 'lining')}
                          className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-sm border transition-all ${
                            activeFloatPalette === 'lining'
                              ? 'bg-zinc-950 text-white border-zinc-950'
                              : 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-zinc-400 shrink-0 inline-block"
                            style={{ backgroundColor: obiLiningColor }}
                          />
                          <span>裏地の色</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* 展開パレット */}
                  {activeFloatPalette && (
                    <div className="pointer-events-auto absolute top-12 left-2.5 right-2.5 bg-white border-2 border-zinc-900 p-3 rounded shadow-2xl animate-fade-in max-w-[360px] max-h-[75%] overflow-y-auto z-50">
                      <div className="flex justify-between items-center mb-2 pb-1.5 border-b border-zinc-200">
                        <span className="text-[11px] font-black text-zinc-900">
                          {activeFloatPalette === 'toteHandle' && '持ち手の色を選択'}
                          {activeFloatPalette === 'lining' && '帯の裏地色を選択'}
                          {activeFloatPalette === 'haneri' && '半衿の色を選択'}
                          {activeFloatPalette === 'obiage' && '帯揚の色を選択'}
                          {activeFloatPalette === 'obi' && '着物の帯を指定'}
                          {activeFloatPalette === 'hara' && '京袋帯の前腹（胴回り）を指定'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveFloatPalette(null)}
                          className="text-[11px] font-bold text-zinc-500 hover:text-zinc-950 px-1.5 py-0.5 rounded hover:bg-zinc-100"
                        >
                          閉じる
                        </button>
                      </div>

                      {activeFloatPalette === 'lining' && (
                        <div className="mb-2.5 p-2.5 bg-amber-50 border border-amber-200 rounded-sm text-[10.5px] text-amber-950 font-medium leading-relaxed text-left">
                          ※実際のお仕立てでは、当店ストックの裏地20色の中から近似色を使用します。
                        </div>
                      )}

                      {activeFloatPalette === 'toteHandle' && (
                        <div className="mb-2.5 pb-2 border-b border-zinc-200">
                          <button
                            type="button"
                            onClick={() => {
                              setToteHandleColor('pattern');
                              setActiveFloatPalette(null);
                            }}
                            className={`w-full py-2 px-2.5 text-[11px] font-black rounded-sm border flex items-center justify-center gap-2 transition-all ${
                              toteHandleColor === 'pattern'
                                ? 'bg-zinc-900 text-white border-zinc-900'
                                : 'bg-zinc-100 text-zinc-800 border-zinc-300 hover:bg-zinc-200'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/50 bg-cover bg-center inline-block"
                              style={{ backgroundImage: `url(${effectivePatternUrl})` }}
                            />
                            <span>本体と同じ柄（共布）にする</span>
                          </button>
                        </div>
                      )}

                      {activeFloatPalette === 'hara' && (
                        <div className="flex flex-col gap-2.5 text-left">
                          <p className="text-[10.5px] text-zinc-600 leading-relaxed">
                            太鼓柄と別のデザインを前腹（お腹正面）に出したい場合に画像を個別設定できます。（回転せずそのまま配置されます）
                          </p>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCustomHaraUrl?.(null);
                                setActiveFloatPalette(null);
                              }}
                              className={`flex-1 py-2 text-[11px] font-bold rounded border transition-colors ${
                                !customHaraUrl
                                  ? 'bg-zinc-900 text-white border-zinc-900'
                                  : 'bg-zinc-100 text-zinc-700 border-zinc-300 hover:bg-zinc-200'
                              }`}
                            >
                              太鼓柄と連動（自動）
                            </button>
                            <label
                              className={`flex-1 py-2 text-[11px] font-bold text-center rounded border cursor-pointer transition-colors ${
                                customHaraUrl
                                  ? 'bg-zinc-900 text-white border-zinc-900'
                                  : 'bg-zinc-100 text-zinc-700 border-zinc-300 hover:bg-zinc-200'
                              }`}
                            >
                              画像アップロード
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  handleCustomHaraUpload?.(e);
                                  setActiveFloatPalette(null);
                                }}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      {activeFloatPalette === 'obi' && (
                        <div className="flex gap-1.5 mb-2.5 pb-2 border-b border-zinc-100">
                          <button
                            type="button"
                            onClick={() => setCustomObiUrl?.(null)}
                            className={`flex-1 py-1.5 text-[11px] font-bold rounded border transition-colors ${
                              !customObiUrl
                                ? 'bg-zinc-900 text-white border-zinc-900'
                                : 'bg-zinc-100 text-zinc-700 border-zinc-300 hover:bg-zinc-200'
                            }`}
                          >
                            伝統色無地
                          </button>
                          <label
                            className={`flex-1 py-1.5 text-[11px] font-bold text-center rounded border cursor-pointer transition-colors ${
                              customObiUrl
                                ? 'bg-zinc-900 text-white border-zinc-900'
                                : 'bg-zinc-100 text-zinc-700 border-zinc-300 hover:bg-zinc-200'
                            }`}
                          >
                            画像アップロード
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                handleCustomObiUpload?.(e);
                                setActiveFloatPalette(null);
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}

                      {!(activeFloatPalette === 'hara' || (activeFloatPalette === 'obi' && customObiUrl)) && (
                        <div className="max-h-[170px] overflow-y-auto pr-1 grid grid-cols-4 sm:grid-cols-6 gap-1">
                          {TRADITIONAL_COLORS.map((col) => (
                            <button
                              key={col.name}
                              type="button"
                              onClick={() => {
                                if (activeFloatPalette === 'toteHandle') setToteHandleColor(col.hex);
                                if (activeFloatPalette === 'lining') setObiLiningColor(col.hex);
                                if (activeFloatPalette === 'haneri') setKimonoHaneriColor(col.hex);
                                if (activeFloatPalette === 'obiage') setKimonoObiageColor(col.hex);
                                if (activeFloatPalette === 'obi') {
                                  setKimonoObiColor(col.hex);
                                  setCustomObiUrl?.(null);
                                }
                                setActiveFloatPalette(null);
                              }}
                              className="relative h-9 p-1 flex flex-col justify-end text-left border border-zinc-300/80 rounded-sm shadow-sm hover:scale-95 transition-transform"
                              style={{ backgroundColor: col.hex }}
                            >
                              <span
                                className={`text-[8px] font-bold truncate leading-none ${
                                  col.isDark ? 'text-white' : 'text-zinc-900'
                                }`}
                              >
                                {col.name.split(' ')[0]}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 作品ID ＆ マッピング画像保存バー */}
              <div className="mt-3.5 w-full max-w-[640px] flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-[11px] font-mono text-zinc-500">
                  ID: {serialNumber}
                </span>
                <button
                  type="button"
                  onClick={handleDownloadMapping}
                  disabled={mockupSubmitting}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-[11px] sm:text-xs font-bold tracking-wider rounded shadow-sm transition-colors ${
                    mockupSubmitting
                      ? 'bg-zinc-400 text-zinc-100 cursor-not-allowed'
                      : 'bg-zinc-900 text-white hover:bg-zinc-800'
                  }`}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>{mockupSubmitting ? '画像を作成中...' : 'マッピング画像を保存'}</span>
                </button>
              </div>
            </div>
          )}

          {/* トリム表示（京袋帯 34cm 裁断イメージ） */}
          {displayMode === 'trim' && itemType === 'kyobukuro' && (
            <div className="w-full flex flex-col items-center gap-2.5 animate-fade-in">
              <div
                className="relative w-full max-w-[520px] mx-auto border border-zinc-300 bg-white shadow-md overflow-hidden rounded-sm"
                style={{ aspectRatio: '34 / 40' }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `url(${effectivePatternUrl})`,
                    backgroundSize: `${(400 / 340) * 100}% auto`,
                    backgroundPosition: 'center center',
                    backgroundRepeat: 'repeat',
                    backgroundColor: '#fff',
                  }}
                />
              </div>
              <p className="text-[11px] font-medium text-zinc-600">
                京袋帯 34cm 裁断イメージ（40cm原画の中央を左右3cmずつトリミング）
              </p>
            </div>
          )}

          {/* 反物・プリントデータ表示 */}
          {displayMode === 'data' && (
            <div className="flex flex-col items-center gap-2.5 w-full animate-fade-in">
              {itemType === 'hanhaba' ? (
                <>
                  <div
                    className="relative w-full max-w-[260px] mx-auto border border-zinc-300 bg-white shadow-md overflow-hidden rounded-sm"
                    style={{ aspectRatio: '18 / 40' }}
                  >
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundImage: `url(${effectivePatternUrl})`,
                        backgroundSize: `${(400 / 180) * 100}% auto`,
                        backgroundPosition: 'center top',
                        backgroundRepeat: 'repeat',
                        backgroundColor: '#fff',
                      }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-zinc-600">
                    半幅帯 18cm プリントイメージ（40cm原画の中央18cmを裁断）
                  </p>
                </>
              ) : (
                <>
                  <div className="relative w-full max-w-[600px] aspect-square mx-auto border border-zinc-300 bg-white shadow-md overflow-hidden rounded-sm">
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundImage: `url(${effectivePatternUrl})`,
                        backgroundSize: '100% auto',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'repeat',
                        backgroundColor: '#fff',
                      }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-zinc-600">
                    40cm × 40cm マスター原画データ（1リピート基準）
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ★★★ 【工房スタッフ専用】全アイテム連動 4軸調整ツール（最下部リンク） ★★★ */}
      {(itemType === 'hanhaba' || itemType === 'kyobukuro' || itemType === 'kimono' || itemType === 'tote') && (
        <div className="mt-1 text-right">
          <button
            type="button"
            onClick={() => setShowTuningPanel(!showTuningPanel)}
            className="text-[11px] text-zinc-400 hover:text-zinc-700 tracking-wider inline-flex items-center gap-1 transition-colors"
          >
            {showTuningPanel ? '調整ツールを閉じる' : '柄あわせ調整（スタッフ用）'}
          </button>

          {showTuningPanel && (
            <div className="mt-2 bg-white border-2 border-zinc-900 rounded-md p-4 shadow-2xl text-left animate-fade-in">
              <div className="mb-3 pb-2 border-b border-zinc-200">
                <h4 className="text-xs font-black text-zinc-900 mb-1 flex items-center gap-1.5">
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
                    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                  </svg>
                  <span>工房スタッフ専用：柄あわせ調整ツール（{itemLabel}）</span>
                </h4>
                <p className="text-[10px] text-zinc-500 leading-relaxed">
                  生地を裁断する前に、柄（送り）が美しく繋がるかを確認・微調整するためのシミュレーターです。お客様が操作されても注文データには影響しません。
                </p>
              </div>

              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-zinc-300">
                {currentOffsets.map((layer, idx) => (
                  <div key={layer.id} className="p-3 bg-zinc-50 border border-zinc-300 rounded shadow-sm">
                    <div className="flex justify-between items-center mb-2 pb-1 border-b border-zinc-200">
                      <span className="text-[11px] font-black text-zinc-800">{layer.name}</span>
                      <span className="font-mono text-zinc-400 text-[9.5px]">{layer.file}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                      <div>
                        <div className="flex justify-between text-[10px] text-zinc-600 mb-1">
                          <span>X（横位置）</span>
                          <span className="font-mono font-bold text-zinc-900">{layer.x}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="0.5"
                          value={layer.x}
                          onChange={(e) => handleOffsetChange(idx, 'x', Number(e.target.value))}
                          className="w-full accent-zinc-900 cursor-pointer h-1.5 bg-zinc-300 rounded"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] text-zinc-600 mb-1">
                          <span>Y（縦位置）</span>
                          <span className="font-mono font-bold text-zinc-900">{layer.y}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="0.5"
                          value={layer.y}
                          onChange={(e) => handleOffsetChange(idx, 'y', Number(e.target.value))}
                          className="w-full accent-zinc-900 cursor-pointer h-1.5 bg-zinc-300 rounded"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] text-zinc-600 mb-1">
                          <span>角度（rot）</span>
                          <span className="font-mono font-bold text-zinc-900">{layer.rot}°</span>
                        </div>
                        <input
                          type="range"
                          min="-180"
                          max="180"
                          step="1"
                          value={layer.rot}
                          onChange={(e) => handleOffsetChange(idx, 'rot', Number(e.target.value))}
                          className="w-full accent-zinc-900 cursor-pointer h-1.5 bg-zinc-300 rounded"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] text-zinc-600 mb-1">
                          <span>倍率（scale）</span>
                          <span className="font-mono font-bold text-zinc-900">{layer.scale}%</span>
                        </div>
                        <input
                          type="range"
                          min="50"
                          max="150"
                          step="1"
                          value={layer.scale}
                          onChange={(e) => handleOffsetChange(idx, 'scale', Number(e.target.value))}
                          className="w-full accent-zinc-900 cursor-pointer h-1.5 bg-zinc-300 rounded"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 mt-2 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded shadow transition-colors flex items-center justify-center gap-1.5"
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
                    className="shrink-0"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>【{itemLabel}】の確定数値をコピー</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 全画面拡大モーダル（Portalで最前面に描画） */}
      {mounted &&
        isZoomModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${itemLabel} 拡大プレビュー`}
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setIsZoomModalOpen(false)}
          >
            <div
              className="relative bg-white p-4 sm:p-6 rounded-lg max-w-[95vw] max-h-[95vh] overflow-auto shadow-2xl flex flex-col items-center border border-zinc-300"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsZoomModalOpen(false)}
                aria-label="閉じる"
                className="absolute top-3 right-3 text-zinc-500 hover:text-zinc-950 w-9 h-9 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center transition-colors"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <h3 className="text-xs sm:text-sm font-black text-zinc-900 mb-4 tracking-widest">
                【原寸拡大プレビュー】{itemLabel}
              </h3>
              <div className="w-[min(86vw,640px)] aspect-square bg-[#e4e4e7] relative overflow-hidden shadow-inner border border-zinc-300 rounded-sm">
                {itemType === 'hanhaba' && renderHanhabaLayers()}
                {itemType === 'kyobukuro' && renderKyobukuroLayers()}
                {itemType === 'kimono' && renderKimonoLayers()}
                {itemType === 'scarf' && renderScarfLayers()}
                {itemType === 'tote' && renderToteLayers()}
                {itemType === 'textile' && renderTextileLayers()}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
