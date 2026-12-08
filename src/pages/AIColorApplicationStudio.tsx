import React, { useState, useRef, useMemo } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useChromatica } from '../context/ChromaticaContext';
import { STITCH_IMAGES } from '../data/chromaticaData';
import {
  clamp,
  generateHarmonyNodes,
  hexToRgb,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
} from '../utils/colorScience';

interface DetectedObjectItem {
  id: string;
  name: string;
  confidence: number;
  visible: boolean;
  thumb: string;
  color: string;
  region: { x: number; y: number; width: number; height: number };
}

interface BrushPoint {
  x: number;
  y: number;
  mode: 'brush' | 'eraser';
}

const SAMPLE_SPECIMENS = [
  {
    id: 'interior',
    label: 'Interior',
    fileName: 'Interior_Lounge_04.jpg',
    dimensions: '3840×2880',
    size: '6.4 MB',
    src: STITCH_IMAGES.recolorInterior,
    defaultObj: 'Wall',
  },
  {
    id: 'vehicle',
    label: 'Vehicle',
    fileName: 'Electric_Coupe_02.jpg',
    dimensions: '4096×2730',
    size: '8.1 MB',
    src: STITCH_IMAGES.recolorVehicle,
    defaultObj: 'Vehicle',
  },
  {
    id: 'apparel',
    label: 'Apparel',
    fileName: 'Tailored_Coat_09.jpg',
    dimensions: '3200×4000',
    size: '5.2 MB',
    src: STITCH_IMAGES.recolorFashion,
    defaultObj: 'Clothing',
  },
];

const INITIAL_OBJECTS: DetectedObjectItem[] = [
  {
    id: 'obj_wall',
    name: 'Wall',
    confidence: 98,
    visible: true,
    thumb: STITCH_IMAGES.recolorInterior,
    color: '#8B5CF6',
    region: { x: 0, y: 0, width: 100, height: 72 },
  },
  {
    id: 'obj_door',
    name: 'Door',
    confidence: 95,
    visible: true,
    thumb: STITCH_IMAGES.recolorInterior,
    color: '#22D3EE',
    region: { x: 65, y: 12, width: 26, height: 68 },
  },
  {
    id: 'obj_furniture',
    name: 'Furniture',
    confidence: 94,
    visible: true,
    thumb: STITCH_IMAGES.recolorInterior,
    color: '#EC4899',
    region: { x: 18, y: 45, width: 58, height: 42 },
  },
  {
    id: 'obj_clothing',
    name: 'Clothing',
    confidence: 88,
    visible: true,
    thumb: STITCH_IMAGES.recolorFashion,
    color: '#3B82F6',
    region: { x: 24, y: 18, width: 52, height: 70 },
  },
  {
    id: 'obj_vehicle',
    name: 'Vehicle',
    confidence: 91,
    visible: true,
    thumb: STITCH_IMAGES.recolorVehicle,
    color: '#10B981',
    region: { x: 12, y: 28, width: 76, height: 54 },
  },
  {
    id: 'obj_product',
    name: 'Product',
    confidence: 96,
    visible: true,
    thumb: STITCH_IMAGES.recolorInterior,
    color: '#F59E0B',
    region: { x: 32, y: 35, width: 36, height: 38 },
  },
  {
    id: 'obj_other',
    name: 'Other',
    confidence: 84,
    visible: false,
    thumb: STITCH_IMAGES.featAiRecolor,
    color: '#A078FF',
    region: { x: 5, y: 5, width: 90, height: 90 },
  },
];

const SUGGESTED_SWATCHES = ['#8B5CF6', '#22D3EE', '#EC4899', '#3B82F6', '#10B981', '#F59E0B'];

export const AIColorApplicationStudio: React.FC = () => {
  const {
    savedPalettes,
    addColor,
    logAiRequest,
    promptTemplates,
    showToast,
    aiConfigured,
  } = useChromatica();

  const [activeImageSrc, setActiveImageSrc] = useState<string>(STITCH_IMAGES.recolorInterior);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>('image/jpeg');
  const [fileName, setFileName] = useState<string>('Interior_Lounge_04.jpg');
  const [dimensions, setDimensions] = useState<string>('3840×2880');
  const [fileSize, setFileSize] = useState<string>('6.4 MB');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [objects, setObjects] = useState<DetectedObjectItem[]>(INITIAL_OBJECTS);
  const [selectedObjId, setSelectedObjId] = useState<string>('obj_wall');
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);

  const [activeColor, setActiveColor] = useState<string>('#8B5CF6');
  const [hexDraft, setHexDraft] = useState<string>('#8B5CF6');
  const [selectedPaletteId, setSelectedPaletteId] = useState<string>(
    savedPalettes[0]?.id || 'p1'
  );

  const [temperature, setTemperature] = useState<number>(-12);
  const [saturation, setSaturation] = useState<number>(76);
  const [brightness, setBrightness] = useState<number>(62);
  const [opacity, setOpacity] = useState<number>(65);
  const [blendStrength, setBlendStrength] = useState<number>(84);

  const [preserveShadows, setPreserveShadows] = useState(true);
  const [preserveHighlights, setPreserveHighlights] = useState(true);
  const [preserveTexture, setPreserveTexture] = useState(true);
  const [materialChars, setMaterialChars] = useState(true);
  const [preserveReflections, setPreserveReflections] = useState(true);
  const [realisticLighting, setRealisticLighting] = useState(true);
  const [finish, setFinish] = useState<'Matte' | 'Glossy'>('Matte');

  const [splitPercent, setSplitPercent] = useState<number>(48);
  const [compareEnabled, setCompareEnabled] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(100);
  const [panMode, setPanMode] = useState<boolean>(false);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panDragging = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  const [maskTool, setMaskTool] = useState<'auto' | 'brush' | 'eraser' | 'add' | 'remove'>('auto');
  const [maskPreview, setMaskPreview] = useState<boolean>(false);
  const [edgeRefinement, setEdgeRefinement] = useState<number>(86);
  const [featherPx, setFeatherPx] = useState<number>(4);
  const [brushPoints, setBrushPoints] = useState<BrushPoint[]>([]);

  const [undoStack, setUndoStack] = useState<
    { objId: string; color: string; opacity: number }[]
  >([]);
  const [redoStack, setRedoStack] = useState<
    { objId: string; color: string; opacity: number }[]
  >([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);

  const selectedObj = useMemo(
    () => objects.find((o) => o.id === selectedObjId) ?? objects[0],
    [objects, selectedObjId]
  );

  const activeRgb = useMemo(() => hexToRgb(activeColor), [activeColor]);
  const selectedPalette = useMemo(
    () => savedPalettes.find((p) => p.id === selectedPaletteId) ?? savedPalettes[0],
    [savedPalettes, selectedPaletteId]
  );

  const updateTargetColor = (hex: string, pushUndo = false) => {
    const norm = normalizeHex(hex);
    if (pushUndo && selectedObj) {
      setUndoStack((prev) => [
        ...prev.slice(-14),
        { objId: selectedObj.id, color: activeColor, opacity },
      ]);
      setRedoStack([]);
    }
    setActiveColor(norm);
    setHexDraft(norm);
    setObjects((prev) =>
      prev.map((o) => (o.id === selectedObjId ? { ...o, color: norm } : o))
    );
  };

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a JPG, PNG, or WEBP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      if (comma === -1) return;

      setActiveImageSrc(dataUrl);
      setUploadedBase64(dataUrl.slice(comma + 1));
      setUploadedMime(file.type || 'image/jpeg');
      setFileName(file.name);
      setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      setBrushPoints([]);
      setDetectError(null);

      const probe = new Image();
      probe.onload = () => {
        setDimensions(`${probe.naturalWidth}×${probe.naturalHeight}`);
      };
      probe.src = dataUrl;
      showToast(`Loaded "${file.name}" into canvas`);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSample = (sample: (typeof SAMPLE_SPECIMENS)[number]) => {
    setActiveImageSrc(sample.src);
    setUploadedBase64(null);
    setFileName(sample.fileName);
    setDimensions(sample.dimensions);
    setFileSize(sample.size);
    setBrushPoints([]);
    setDetectError(null);
    const matchingObj = objects.find((o) => o.name === sample.defaultObj);
    if (matchingObj) setSelectedObjId(matchingObj.id);
    showToast(`Loaded sample specimen: ${sample.fileName}`);
  };

  const handleRunAiDetection = async () => {
    if (!uploadedBase64) {
      showToast('Drop or browse a local image file to run live Gemini Vision object detection.');
      return;
    }

    setIsDetecting(true);
    setDetectError(null);

    try {
      const res = await fetch('/api/ai/detect-objects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: uploadedBase64,
          mimeType: uploadedMime,
          systemPrompt: promptTemplates[1]?.content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Gemini Vision detection failed.';
        setDetectError(msg);
        logAiRequest({
          provider: 'Google Gemini',
          feature: 'Object Detection',
          latencyMs: data.latencyMs || 0,
          status: 'Error',
        });
        return;
      }

      const detected = Array.isArray(data.objects) ? data.objects : [];
      if (detected.length === 0) {
        setDetectError('No distinct recolorable objects were detected in this image.');
        return;
      }

      const mapped: DetectedObjectItem[] = detected.map(
        (
          item: {
            name?: string;
            confidence?: number;
            currentHex?: string;
            region?: { x?: number; y?: number; width?: number; height?: number };
          },
          idx: number
        ) => ({
          id: `ai_obj_${Date.now()}_${idx}`,
          name: item.name || `Surface ${idx + 1}`,
          confidence: clamp(Math.round(item.confidence || 92), 50, 99),
          visible: true,
          thumb: activeImageSrc,
          color: normalizeHex(item.currentHex || '#8B5CF6'),
          region: {
            x: clamp(item.region?.x ?? 10, 0, 85),
            y: clamp(item.region?.y ?? 10, 0, 85),
            width: clamp(item.region?.width ?? 60, 10, 100),
            height: clamp(item.region?.height ?? 60, 10, 100),
          },
        })
      );

      setObjects(mapped);
      setSelectedObjId(mapped[0].id);
      updateTargetColor(mapped[0].color);
      logAiRequest({
        provider: 'Google Gemini',
        feature: 'Object Detection',
        latencyMs: data.latencyMs || 680,
        status: 'Success',
      });
      showToast(`Segmented ${mapped.length} objects via Gemini Vision (${data.latencyMs}ms)`);
    } catch (err) {
      setDetectError(err instanceof Error ? err.message : 'Network error running detection.');
    } finally {
      setIsDetecting(false);
    }
  };

  const handleApplyColor = () => {
    updateTargetColor(activeColor, true);
    showToast(`Applied ${activeColor} to ${selectedObj.name}`);
  };

  const handleAlternatives = () => {
    const hsl = rgbToHsl(activeRgb.r, activeRgb.g, activeRgb.b);
    const nodes = generateHarmonyNodes(hsl.h, hsl.s, hsl.l, 'Split Complementary');
    const nextHex = nodes[1]?.hex || '#22D3EE';
    updateTargetColor(nextHex, true);
    showToast(`Applied complementary alternative ${nextHex}`);
  };

  const handleResetObject = () => {
    setOpacity(65);
    setBlendStrength(84);
    setTemperature(-12);
    setSaturation(76);
    setBrightness(62);
    setBrushPoints([]);
    updateTargetColor('#8B5CF6', true);
    showToast(`Reset ${selectedObj.name} parameters`);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) {
      showToast('Nothing to undo');
      return;
    }
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { objId: selectedObj.id, color: activeColor, opacity }]);
    setUndoStack((u) => u.slice(0, -1));
    setSelectedObjId(prev.objId);
    setActiveColor(prev.color);
    setHexDraft(prev.color);
    setOpacity(prev.opacity);
    showToast('Reverted last color application');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) {
      showToast('Nothing to redo');
      return;
    }
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { objId: selectedObj.id, color: activeColor, opacity }]);
    setRedoStack((r) => r.slice(0, -1));
    setSelectedObjId(next.objId);
    setActiveColor(next.color);
    setHexDraft(next.color);
    setOpacity(next.opacity);
    showToast('Redid color application');
  };

  const handleExportImage = (format: 'png' | 'jpeg') => {
    if (!uploadedBase64) {
      const payload = {
        specimen: fileName,
        targetObject: selectedObj.name,
        appliedColor: activeColor,
        finish,
        opacity,
        blendStrength,
        temperature,
        saturation,
        brightness,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName.replace(/\.[^.]+$/, '')}-recolor-spec.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported recolor specification for remote sample (${format.toUpperCase()})`);
      return;
    }

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1200;
      canvas.height = img.naturalHeight || 900;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const reg = selectedObj.region;
      const rx = (reg.x / 100) * canvas.width;
      const ry = (reg.y / 100) * canvas.height;
      const rw = (reg.width / 100) * canvas.width;
      const rh = (reg.height / 100) * canvas.height;

      ctx.save();
      ctx.globalCompositeOperation = preserveTexture ? 'color' : 'multiply';
      ctx.globalAlpha = clamp((opacity / 100) * (blendStrength / 100), 0.1, 0.9);
      ctx.fillStyle = activeColor;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.restore();

      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(mime, 0.92);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `chromatica-${selectedObj.name.toLowerCase()}.${format === 'png' ? 'png' : 'jpg'}`;
      a.click();
      showToast(`Exported ${format.toUpperCase()} render`);
    };
    img.src = activeImageSrc;
  };

  const handleSaveToLibrary = () => {
    addColor({
      name: `${selectedObj.name} · ${activeColor}`,
      hex: activeColor,
      collection: 'Recolor Studio',
      tags: ['ai-recolor', selectedObj.name.toLowerCase(), finish.toLowerCase()],
      favorite: true,
    });
    showToast(`Saved ${activeColor} (${selectedObj.name}) to Color Library`);
  };

  const handleExportColorInfo = () => {
    const info = {
      specimen: fileName,
      dimensions,
      targetObject: selectedObj.name,
      confidence: `${selectedObj.confidence}%`,
      hex: activeColor,
      rgb: activeRgb,
      finish,
      materialPreservation: {
        preserveShadows,
        preserveHighlights,
        preserveTexture,
        materialChars,
        preserveReflections,
        realisticLighting,
      },
      adjustments: { temperature, saturation, brightness, opacity, blendStrength },
    };
    const blob = new Blob([JSON.stringify(info, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chromatica-color-info-${selectedObj.name.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Color Information JSON');
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panMode) {
      panDragging.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: panOffset.x,
        origY: panOffset.y,
      };
      return;
    }
    if (maskTool === 'brush' || maskTool === 'eraser') {
      const box = canvasBoxRef.current?.getBoundingClientRect();
      if (!box) return;
      const x = clamp(((e.clientX - box.left) / box.width) * 100, 0, 100);
      const y = clamp(((e.clientY - box.top) / box.height) * 100, 0, 100);
      setBrushPoints((prev) => [...prev.slice(-60), { x, y, mode: maskTool }]);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panMode && panDragging.current) {
      setPanOffset({
        x: panDragging.current.origX + (e.clientX - panDragging.current.startX),
        y: panDragging.current.origY + (e.clientY - panDragging.current.startY),
      });
    }
  };

  const handleCanvasPointerUp = () => {
    panDragging.current = null;
  };

  const effectiveAlpha = clamp((opacity / 100) * (blendStrength / 100) * 0.72, 0.08, 0.85);
  const blendModeCss: React.CSSProperties['mixBlendMode'] = preserveTexture
    ? 'color'
    : preserveShadows
      ? 'multiply'
      : 'normal';

  const swatchStrip = selectedPalette?.colors ?? SUGGESTED_SWATCHES;

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
      {/* STUDIO TITLE BAR */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 px-panel-pad py-gutter-md shadow-[0_18px_45px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.1)]">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-label text-label-sm uppercase text-cyan">
              NEURAL RECOLORING LABORATORY
            </span>
            <span
              className={`px-gutter-sm py-0.5 rounded-full border font-mono text-mono-sm ${
                aiConfigured
                  ? 'bg-success/15 border-success/35 text-success'
                  : 'bg-electric-violet/20 border-electric-violet/35 text-violet-80'
              }`}
            >
              {aiConfigured ? 'Gemini Vision Active' : 'Sample Specimen Mode'}
            </span>
          </div>
          <h1 className="font-headline text-headline-md md:text-headline-lg text-pure-white text-balance">
            AI Color <span className="font-editorial italic font-normal text-cyan">Application Studio</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/80 border border-pure-white/10 font-mono text-mono-sm text-text-secondary tabular-nums">
            {objects.length} Objects Segmented · {uploadedBase64 ? 'Custom Upload' : 'Preset Sample'}
          </span>
        </div>
      </section>

      {detectError && (
        <div
          role="alert"
          className="rounded-lg bg-error/10 border border-error/45 px-panel-pad py-gutter-sm flex items-center justify-between gap-gutter-md"
        >
          <span className="font-body text-body-md text-pure-white">{detectError}</span>
          <button
            type="button"
            onClick={() => setDetectError(null)}
            className="font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* THREE-PANEL WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* LEFT PANEL: IMAGE UPLOAD */}
        <aside className="lg:col-span-3 flex flex-col gap-gutter-lg rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-pure-white">Image Upload</span>
            <span className="font-mono text-mono-sm text-cyan">JPG · PNG · WEBP</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
          />

          {/* Drag & Drop Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileUpload(f);
            }}
            className={`rounded-lg border border-dashed p-gutter-lg flex flex-col items-center text-center gap-gutter-sm transition-colors cursor-pointer ${
              isDraggingFile
                ? 'border-cyan bg-cyan/10'
                : 'border-electric-violet/50 bg-deep-black/65 hover:border-cyan'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-primary/20 border border-electric-violet/40 flex items-center justify-center text-cyan">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                cloud_upload
              </span>
            </div>
            <p className="font-title text-title-md text-pure-white">Drop photograph here</p>
            <p className="font-body text-body-md text-text-secondary">
              Supports JPG, PNG, and WEBP up to 25 MB
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="mt-gutter-xs inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-glass border border-pure-white/15 text-pure-white hover:border-cyan transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                folder_open
              </span>
              <span className="font-label text-label-sm uppercase">Browse Image</span>
            </button>
          </div>

          {/* Upload Status & Image Info */}
          <div className="rounded-md bg-surface-glass/60 border border-pure-white/10 p-gutter-md flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Active Specimen
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-success">
                <span className="w-2 h-2 rounded-full bg-success" />
                Ready
              </span>
            </div>
            <p className="font-mono text-mono-sm text-pure-white truncate">{fileName}</p>
            <div className="grid grid-cols-3 gap-gutter-xs pt-gutter-xs border-t border-pure-white/10 font-mono text-mono-sm text-text-muted tabular-nums">
              <span>{dimensions}</span>
              <span>{fileSize}</span>
              <span>sRGB</span>
            </div>
          </div>

          {/* Example Image Thumbnails */}
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm uppercase text-text-secondary">
              Example Images
            </span>
            <div className="grid grid-cols-3 gap-gutter-sm">
              {SAMPLE_SPECIMENS.map((sample) => {
                const isActive = activeImageSrc === sample.src;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`group relative rounded-md overflow-hidden transition-colors ${
                      isActive
                        ? 'border-2 border-cyan'
                        : 'border border-pure-white/15 hover:border-electric-violet'
                    }`}
                  >
                    <SafeImage
                      src={sample.src}
                      alt={sample.label}
                      className="w-full h-16 object-cover"
                    />
                    <span
                      className={`block py-1 bg-deep-black/80 font-label text-label-sm text-center ${
                        isActive ? 'text-pure-white' : 'text-text-secondary'
                      }`}
                    >
                      {sample.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Image Projects */}
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm uppercase text-text-secondary">
              Recent Image Projects
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={() => handleSelectSample(SAMPLE_SPECIMENS[0])}
                className="flex items-center gap-gutter-sm p-gutter-sm rounded-md bg-surface-glass/50 border border-pure-white/10 hover:border-cyan/40 text-left transition-colors"
              >
                <SafeImage
                  src={STITCH_IMAGES.recolorInterior}
                  alt="Atrium Wall Study"
                  className="w-10 h-10 rounded object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-body text-body-md text-pure-white">Atrium Wall Study</p>
                  <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                    7 masks · 14m ago
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleSelectSample(SAMPLE_SPECIMENS[1])}
                className="flex items-center gap-gutter-sm p-gutter-sm rounded-md bg-surface-glass/50 border border-pure-white/10 hover:border-cyan/40 text-left transition-colors"
              >
                <SafeImage
                  src={STITCH_IMAGES.recolorVehicle}
                  alt="Obsidian GT Wrap"
                  className="w-10 h-10 rounded object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-body text-body-md text-pure-white">Obsidian GT Wrap</p>
                  <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                    4 masks · 2h ago
                  </p>
                </div>
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER PANEL: IMAGE WORKSPACE + AI OBJECT DETECTION + MASK REFINEMENT */}
        <section className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-gutter-md shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
            {/* Canvas Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-pure-white/10">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => clamp(z - 15, 50, 200))}
                  aria-label="Zoom out"
                  className="p-gutter-xs rounded bg-surface-glass border border-pure-white/10 text-text-secondary hover:text-pure-white"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    zoom_out
                  </span>
                </button>
                <span className="px-gutter-sm font-mono text-mono-sm text-pure-white tabular-nums">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => clamp(z + 15, 50, 200))}
                  aria-label="Zoom in"
                  className="p-gutter-xs rounded bg-surface-glass border border-pure-white/10 text-text-secondary hover:text-pure-white"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    zoom_in
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(100);
                    setPanOffset({ x: 0, y: 0 });
                  }}
                  aria-label="Fit to screen"
                  className="ml-1 px-gutter-sm py-gutter-xs rounded bg-surface-glass border border-pure-white/10 text-text-secondary hover:text-pure-white inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    fit_screen
                  </span>
                  <span className="font-label text-label-sm uppercase">Fit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPanMode((p) => !p)}
                  aria-label="Pan and move"
                  className={`p-gutter-xs rounded border transition-colors ${
                    panMode
                      ? 'bg-primary text-on-primary border-cyan'
                      : 'bg-surface-glass border-pure-white/10 text-text-secondary hover:text-pure-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    pan_tool
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={handleUndo}
                  aria-label="Undo"
                  className="p-gutter-xs rounded bg-surface-glass border border-pure-white/10 text-text-secondary hover:text-pure-white"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    undo
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  aria-label="Redo"
                  className="p-gutter-xs rounded bg-surface-glass border border-pure-white/10 text-text-secondary hover:text-pure-white"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    redo
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setCompareEnabled((c) => !c)}
                  className={`ml-1 px-gutter-sm py-gutter-xs rounded border inline-flex items-center gap-1 ${
                    compareEnabled
                      ? 'bg-primary/25 border-electric-violet/45 text-pure-white'
                      : 'bg-surface-glass border-pure-white/10 text-text-secondary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    compare
                  </span>
                  <span className="font-label text-label-sm uppercase">Before / After</span>
                </button>
              </div>
            </div>

            {/* Main Interactive Image Canvas */}
            <div
              ref={canvasBoxRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              className={`relative rounded-md overflow-hidden bg-deep-black border border-pure-white/10 aspect-[4/3] select-none ${
                panMode ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              <div
                className="w-full h-full transition-transform duration-75"
                style={{
                  transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom / 100})`,
                }}
              >
                {/* Original Image */}
                <SafeImage
                  src={activeImageSrc}
                  alt="Original photograph in studio canvas"
                  className="w-full h-full object-cover"
                />

                {/* Edited Layer */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{
                    clipPath: compareEnabled ? `inset(0 0 0 ${splitPercent}%)` : 'inset(0 0 0 0)',
                  }}
                >
                  <SafeImage
                    src={activeImageSrc}
                    alt="Recolored preview photograph"
                    className="w-full h-full object-cover"
                    style={{
                      filter: `saturate(${saturation / 75}) brightness(${
                        0.75 + (brightness / 100) * 0.45
                      }) hue-rotate(${Math.round(temperature * 0.4)}deg)`,
                    }}
                  />

                  {selectedObj.visible && (
                    <div
                      className="absolute pointer-events-none transition-all duration-150"
                      style={{
                        left: `${selectedObj.region.x}%`,
                        top: `${selectedObj.region.y}%`,
                        width: `${selectedObj.region.width}%`,
                        height: `${selectedObj.region.height}%`,
                        backgroundColor: activeColor,
                        opacity: effectiveAlpha,
                        mixBlendMode: blendModeCss,
                        filter: `blur(${Math.max(0, featherPx * 0.5)}px)`,
                        boxShadow: maskPreview
                          ? 'inset 0 0 0 2px #22D3EE, 0 0 24px rgba(34,211,238,0.45)'
                          : undefined,
                      }}
                    />
                  )}

                  {finish === 'Glossy' && preserveHighlights && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(125deg, rgba(255,255,255,0.22) 0%, transparent 35%, rgba(255,255,255,0.14) 65%, transparent 100%)',
                        mixBlendMode: 'screen',
                      }}
                    />
                  )}

                  {preserveReflections && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle at 60% 35%, rgba(255,255,255,0.12), transparent 55%)',
                        mixBlendMode: 'soft-light',
                      }}
                    />
                  )}

                  {/* Manual brush preview strokes */}
                  {brushPoints.map((pt, i) => (
                    <div
                      key={i}
                      className="absolute w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                      style={{
                        left: `${pt.x}%`,
                        top: `${pt.y}%`,
                        background: pt.mode === 'brush' ? activeColor : 'rgba(5,5,5,0.45)',
                        opacity: pt.mode === 'brush' ? 0.55 : 0.4,
                        mixBlendMode: pt.mode === 'brush' ? 'color' : 'normal',
                        filter: `blur(${Math.max(2, featherPx)}px)`,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Split Divider Line */}
              {compareEnabled && (
                <div
                  className="absolute inset-y-0 w-0.5 bg-cyan shadow-[0_0_16px_rgba(34,211,238,0.9)] pointer-events-none"
                  style={{ left: `${splitPercent}%` }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-deep-black/90 border-2 border-cyan flex items-center justify-center text-cyan shadow-[0_0_20px_rgba(34,211,238,0.7)]">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      unfold_more
                    </span>
                  </div>
                </div>
              )}

              {/* Labels */}
              {compareEnabled && (
                <span className="absolute top-gutter-sm left-gutter-sm px-gutter-sm py-1 rounded bg-deep-black/80 backdrop-blur-md border border-pure-white/15 font-label text-label-sm uppercase text-pure-white">
                  Original
                </span>
              )}
              <span className="absolute top-gutter-sm right-gutter-sm px-gutter-sm py-1 rounded bg-deep-black/80 backdrop-blur-md border border-cyan/40 font-label text-label-sm uppercase text-cyan">
                Edited · {selectedObj.name} ({activeColor})
              </span>

              <div className="absolute bottom-gutter-md right-gutter-md px-gutter-md py-gutter-xs rounded-full bg-deep-black/80 backdrop-blur-md border border-electric-violet/45 flex items-center gap-gutter-xs pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-cyan" />
                <span className="font-mono text-mono-sm text-pure-white">
                  Target: {selectedObj.name} · {selectedObj.confidence}% AI Confidence
                </span>
              </div>

              {compareEnabled && !panMode && maskTool !== 'brush' && maskTool !== 'eraser' && (
                <input
                  type="range"
                  min="5"
                  max="95"
                  value={splitPercent}
                  onChange={(e) => setSplitPercent(Number(e.target.value))}
                  aria-label="Before and after comparison slider"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-text-secondary">
                Drag across the canvas to compare original lighting against recolored output
              </span>
              <span className="font-mono text-mono-sm text-cyan tabular-nums">
                Split {splitPercent}%
              </span>
            </div>
          </div>

          {/* AI OBJECT DETECTION PANEL */}
          <div className="rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-cyan text-[20px]" aria-hidden="true">
                  center_focus_strong
                </span>
                <span className="font-label text-label-md uppercase text-pure-white">
                  AI Object Detection Panel
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                  {objects.length} Objects Segmented
                </span>
                <button
                  type="button"
                  disabled={isDetecting}
                  onClick={handleRunAiDetection}
                  className="px-gutter-sm py-1 rounded bg-primary text-on-primary font-label text-label-sm uppercase hover:brightness-110 disabled:opacity-60"
                >
                  {isDetecting ? 'Detecting...' : 'AI Detect'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
              {objects.map((obj) => {
                const isSelected = obj.id === selectedObjId;
                return (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => {
                      setSelectedObjId(obj.id);
                      setActiveColor(obj.color);
                      setHexDraft(obj.color);
                    }}
                    className={`flex flex-col gap-gutter-xs p-gutter-sm rounded-md text-left transition-colors ${
                      isSelected
                        ? 'bg-primary/25 border-2 border-cyan'
                        : 'bg-surface-glass/60 border border-pure-white/10 hover:border-electric-violet'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <SafeImage
                        src={obj.thumb}
                        alt={obj.name}
                        className="w-8 h-8 rounded object-cover"
                      />
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setObjects((prev) =>
                            prev.map((item) =>
                              item.id === obj.id ? { ...item, visible: !item.visible } : item
                            )
                          );
                        }}
                        className={`material-symbols-outlined text-[16px] ${
                          obj.visible
                            ? isSelected
                              ? 'text-cyan'
                              : 'text-text-secondary'
                            : 'text-text-muted'
                        }`}
                        title="Toggle layer visibility"
                      >
                        {obj.visible ? 'visibility' : 'visibility_off'}
                      </span>
                    </div>
                    <span className="font-title text-title-md text-pure-white truncate w-full">
                      {obj.name}
                    </span>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        isSelected ? 'text-cyan' : 'text-text-secondary'
                      }`}
                    >
                      {obj.confidence}% · {isSelected ? 'Selected' : 'Match'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* OBJECT MASK REFINEMENT */}
          <div className="rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md uppercase text-pure-white">
                Object Mask Refinement
              </span>
              <button
                type="button"
                onClick={() => setMaskPreview((m) => !m)}
                className={`px-gutter-sm py-1 rounded border font-label text-label-sm uppercase transition-colors ${
                  maskPreview
                    ? 'bg-cyan/20 border-cyan text-cyan'
                    : 'bg-surface-glass border-pure-white/15 text-text-secondary hover:text-cyan'
                }`}
              >
                {maskPreview ? 'Mask Preview: On' : 'Mask Preview'}
              </button>
            </div>

            <div className="flex flex-wrap gap-gutter-xs">
              {(
                [
                  ['auto', 'auto_fix_high', 'AI Auto Select'],
                  ['brush', 'brush', 'Brush'],
                  ['eraser', 'ink_eraser', 'Eraser'],
                  ['add', 'add_circle', 'Add'],
                  ['remove', 'do_not_disturb_on', 'Remove'],
                ] as const
              ).map(([toolId, icon, label]) => (
                <button
                  key={toolId}
                  type="button"
                  onClick={() => {
                    setMaskTool(toolId);
                    if (toolId === 'auto') handleRunAiDetection();
                    if (toolId === 'add') {
                      setObjects((prev) =>
                        prev.map((o) =>
                          o.id === selectedObjId
                            ? {
                                ...o,
                                region: {
                                  x: Math.max(0, o.region.x - 4),
                                  y: Math.max(0, o.region.y - 4),
                                  width: Math.min(100, o.region.width + 8),
                                  height: Math.min(100, o.region.height + 8),
                                },
                              }
                            : o
                        )
                      );
                      showToast('Expanded object mask boundary');
                    }
                    if (toolId === 'remove') {
                      setObjects((prev) =>
                        prev.map((o) =>
                          o.id === selectedObjId
                            ? {
                                ...o,
                                region: {
                                  x: Math.min(80, o.region.x + 4),
                                  y: Math.min(80, o.region.y + 4),
                                  width: Math.max(16, o.region.width - 8),
                                  height: Math.max(16, o.region.height - 8),
                                },
                              }
                            : o
                        )
                      );
                      showToast('Contracted object mask boundary');
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border font-label text-label-sm uppercase transition-colors ${
                    maskTool === toolId
                      ? 'bg-primary text-on-primary border-cyan/60'
                      : 'bg-surface-glass border-pure-white/10 text-text-secondary hover:text-pure-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {icon}
                  </span>
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                  <span>Edge Refinement</span>
                  <span className="font-mono text-mono-sm text-cyan tabular-nums">
                    {edgeRefinement}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={edgeRefinement}
                  onChange={(e) => setEdgeRefinement(Number(e.target.value))}
                  style={{
                    background: 'linear-gradient(90deg, #434653, #22D3EE)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                  <span>Feather Adjustment</span>
                  <span className="font-mono text-mono-sm text-cyan tabular-nums">
                    {featherPx.toFixed(1)} px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={featherPx}
                  onChange={(e) => setFeatherPx(Number(e.target.value))}
                  style={{
                    background: 'linear-gradient(90deg, #434653, #8B5CF6)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: COLOR APPLICATION, MATERIAL PRESERVATION, CONTROLS & EXPORT */}
        <aside className="lg:col-span-3 flex flex-col gap-gutter-lg rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]">
          {/* COLOR APPLICATION */}
          <div className="flex flex-col gap-gutter-md">
            <span className="font-label text-label-md uppercase text-pure-white">
              Color Application
            </span>

            <div
              className="rounded-md p-gutter-md border border-pure-white/15 flex items-center justify-between gap-gutter-sm"
              style={{
                background: `linear-gradient(135deg, #090D18 0%, ${activeColor} 100%)`,
              }}
            >
              <div className="flex flex-col">
                <span className="font-label text-label-sm uppercase text-pure-white">
                  Target Pigment
                </span>
                <span className="font-mono text-mono-md text-pure-white tabular-nums">
                  {activeColor}
                </span>
              </div>
              <input
                type="color"
                value={activeColor}
                onChange={(e) => updateTargetColor(e.target.value)}
                aria-label="Pick target color"
                className="w-10 h-10 rounded border border-pure-white/30 bg-transparent cursor-pointer"
              />
            </div>

            {/* HEX & RGB Inputs */}
            <div className="grid grid-cols-4 gap-gutter-xs">
              <label className="col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-text-secondary">HEX</span>
                <input
                  type="text"
                  value={hexDraft}
                  onChange={(e) => {
                    const v = e.target.value;
                    setHexDraft(v);
                    if (/^#?[0-9A-Fa-f]{6}$/.test(v.trim())) {
                      updateTargetColor(v);
                    }
                  }}
                  className="w-full rounded bg-deep-black/80 border border-outline-subtle font-mono text-mono-sm text-pure-white px-gutter-sm py-1.5 tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-text-secondary">R</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={activeRgb.r}
                  onChange={(e) =>
                    updateTargetColor(
                      rgbToHex({ ...activeRgb, r: clamp(Number(e.target.value), 0, 255) })
                    )
                  }
                  className="w-full rounded bg-deep-black/80 border border-outline-subtle font-mono text-mono-sm text-pure-white px-1.5 py-1.5 tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-text-secondary">
                  G / B
                </span>
                <input
                  type="text"
                  readOnly
                  value={`${activeRgb.g},${activeRgb.b}`}
                  className="w-full rounded bg-deep-black/80 border border-outline-subtle font-mono text-mono-sm text-pure-white px-1.5 py-1.5 tabular-nums"
                />
              </label>
            </div>

            {/* Palette Selector */}
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Color Palette Selector
              </span>
              <select
                value={selectedPaletteId}
                onChange={(e) => setSelectedPaletteId(e.target.value)}
                className="w-full rounded bg-deep-black/80 border border-outline-subtle font-body text-body-md text-pure-white px-gutter-sm py-1.5"
              >
                {savedPalettes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Suggested Swatches */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Suggested &amp; Recent Colors
              </span>
              <div className="grid grid-cols-6 gap-gutter-xs">
                {swatchStrip.slice(0, 6).map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => updateTargetColor(sw, true)}
                    className={`h-7 rounded ${
                      activeColor === normalizeHex(sw)
                        ? 'border-2 border-pure-white'
                        : 'border border-pure-white/20'
                    }`}
                    style={{ backgroundColor: sw }}
                    aria-label={`Select ${sw}`}
                  />
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                  <span>Temperature</span>
                  <span className="font-mono text-mono-sm text-cyan tabular-nums">
                    {temperature} {temperature < 0 ? 'Cool' : temperature > 0 ? 'Warm' : 'Neut'}
                  </span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="50"
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  style={{
                    background: 'linear-gradient(90deg, #22D3EE, #F59E0B)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                  <span>Saturation</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                    {saturation}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={saturation}
                  onChange={(e) => setSaturation(Number(e.target.value))}
                  style={{
                    background: 'linear-gradient(90deg, #434653, #8B5CF6)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                  <span>Brightness</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                    {brightness}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  style={{
                    background: 'linear-gradient(90deg, #050505, #FFFFFF)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-text-secondary">
                    Opacity ({opacity}%)
                  </span>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    style={{
                      background: 'linear-gradient(90deg, #2C303C, #22D3EE)',
                      borderRadius: '9999px',
                      height: '6px',
                    }}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-text-secondary">
                    Blend ({blendStrength}%)
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={blendStrength}
                    onChange={(e) => setBlendStrength(Number(e.target.value))}
                    style={{
                      background: 'linear-gradient(90deg, #2C303C, #EC4899)',
                      borderRadius: '9999px',
                      height: '6px',
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* MATERIAL PRESERVATION */}
          <div className="pt-gutter-md border-t border-pure-white/10 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md uppercase text-pure-white">
              Material Preservation
            </span>
            <div className="grid grid-cols-1 gap-1.5 font-body text-body-md text-on-surface-glass">
              {(
                [
                  ['Preserve natural shadows', preserveShadows, setPreserveShadows],
                  ['Preserve highlights', preserveHighlights, setPreserveHighlights],
                  ['Preserve surface texture', preserveTexture, setPreserveTexture],
                  ['Material characteristics', materialChars, setMaterialChars],
                  ['Preserve reflections', preserveReflections, setPreserveReflections],
                  ['Realistic lighting adaptation', realisticLighting, setRealisticLighting],
                ] as const
              ).map(([label, checked, setter]) => (
                <label key={label} className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setter(e.target.checked)}
                    className="rounded bg-deep-black border-outline text-cyan focus:ring-cyan"
                  />
                </label>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1 pt-gutter-xs">
              {(['Matte', 'Glossy'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFinish(f)}
                  className={`py-1.5 rounded font-label text-label-sm uppercase transition-colors ${
                    finish === f
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-glass border border-pure-white/10 text-text-secondary hover:text-pure-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* APPLICATION CONTROLS */}
          <div className="pt-gutter-md border-t border-pure-white/10 flex flex-col gap-gutter-xs">
            <button
              type="button"
              onClick={handleApplyColor}
              className="w-full inline-flex items-center justify-center gap-gutter-sm py-gutter-md px-gutter-md rounded text-on-primary shadow-[0_0_24px_rgba(139,92,246,0.4)] hover:brightness-110 transition-all"
              style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                format_paint
              </span>
              <span className="font-label text-label-md uppercase">Apply Color to Object</span>
            </button>
            <div className="grid grid-cols-2 gap-gutter-xs">
              <button
                type="button"
                onClick={() => setSplitPercent(12)}
                className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
              >
                Preview Changes
              </button>
              <button
                type="button"
                onClick={handleAlternatives}
                className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
              >
                Alternatives
              </button>
              <button
                type="button"
                onClick={handleResetObject}
                className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
              >
                Reset Object
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompareEnabled(true);
                  setSplitPercent((s) => (s === 50 ? 25 : 50));
                }}
                className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
              >
                Compare
              </button>
            </div>
          </div>

          {/* EXPORT PANEL */}
          <div className="pt-gutter-md border-t border-pure-white/10 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md uppercase text-pure-white">Export Panel</span>
            <div className="grid grid-cols-2 gap-gutter-xs">
              <button
                type="button"
                onClick={() => handleExportImage('png')}
                className="py-gutter-xs px-gutter-sm rounded bg-cyan/15 border border-cyan/40 font-label text-label-sm uppercase text-cyan hover:bg-cyan/25"
              >
                Export PNG
              </button>
              <button
                type="button"
                onClick={() => handleExportImage('jpeg')}
                className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
              >
                Export JPG
              </button>
            </div>
            <button
              type="button"
              onClick={handleSaveToLibrary}
              className="w-full py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-pure-white hover:border-electric-violet"
            >
              Save Project &amp; Color to Library
            </button>
            <button
              type="button"
              onClick={handleExportColorInfo}
              className="w-full py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
            >
              Export Color Information
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
};
