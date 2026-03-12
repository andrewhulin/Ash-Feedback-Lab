import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Figma, Loader2, AlertTriangle, Layout, CheckCircle2 } from 'lucide-react';
import { useAgencyStore } from '../store/agencyStore';
import { parseFigmaUrl, discoverScreens, fetchImageAsBase64, loadPreFetchedScreens } from '../services/figmaService';
import type { FigmaScreen } from '../services/figmaService';

interface FigmaLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FigmaLinkModal: React.FC<FigmaLinkModalProps> = ({ isOpen, onClose }) => {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [discoveredScreens, setDiscoveredScreens] = useState<FigmaScreen[] | null>(null);
  const [preFetchedAvailable, setPreFetchedAvailable] = useState(false);
  const [preFetchedUrl, setPreFetchedUrl] = useState<string | null>(null);
  const { setFigmaConfig, setFigmaScreens, setFigmaLoading, setPhase } = useAgencyStore();

  // Reset state and check for pre-fetched screens on open
  useEffect(() => {
    if (!isOpen) return;

    // Reset state on every open
    setUrl('');
    setError(null);
    setDiscoveredScreens(null);
    setPreFetchedAvailable(false);
    setPreFetchedUrl(null);
    setLoading(false);

    // Then check for pre-fetched screens
    loadPreFetchedScreens().then(data => {
      if (data && data.screens.length > 0) {
        setPreFetchedAvailable(true);
        setPreFetchedUrl(data.figmaUrl);
        setDiscoveredScreens(data.screens);
      }
    });
  }, [isOpen]);

  const handleDiscover = async () => {
    setError(null);
    setDiscoveredScreens(null);
    setPreFetchedAvailable(false);

    const hasFigmaToken = !!localStorage.getItem('figma-token');
    if (!hasFigmaToken) {
      setError('No Figma token set. Add your Figma personal access token in the API Key modal first.');
      return;
    }

    const parsed = parseFigmaUrl(url.trim());
    if (!parsed) {
      setError('Invalid Figma URL. Paste a link like: https://www.figma.com/design/abc123/My-File?node-id=0-1');
      return;
    }

    setLoading(true);
    try {
      const screens = await discoverScreens(parsed.fileKey, parsed.nodeId);
      setDiscoveredScreens(screens);
      setFigmaConfig(parsed.fileKey, parsed.nodeId, url.trim());
    } catch (err: any) {
      setError(err.message || 'Failed to fetch Figma file.');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    if (!discoveredScreens) return;
    setFigmaLoading(true);
    onClose();

    // If screens already have base64 (pre-fetched), use them directly
    const needsFetch = discoveredScreens.some(s => !s.imageBase64 && s.imageUrl);

    if (needsFetch) {
      const screensWithImages: FigmaScreen[] = [];
      for (const screen of discoveredScreens) {
        try {
          if (!screen.imageBase64 && screen.imageUrl) {
            const base64 = await fetchImageAsBase64(screen.imageUrl);
            screensWithImages.push({ ...screen, imageBase64: base64 });
          } else {
            screensWithImages.push(screen);
          }
        } catch {
          screensWithImages.push(screen);
        }
      }
      setFigmaScreens(screensWithImages);
    } else {
      setFigmaScreens(discoveredScreens);
    }

    setFigmaLoading(false);
    setPhase('working');
  };

  const handleClose = () => {
    setUrl('');
    setError(null);
    setDiscoveredScreens(null);
    setPreFetchedAvailable(false);
    setLoading(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl overflow-hidden border border-zinc-100 max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="px-8 pt-8 pb-5 shrink-0">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-600 flex items-center justify-center text-white">
                  <Figma size={22} />
                </div>
                <button
                  onClick={handleClose}
                  className="p-2 hover:bg-zinc-100 rounded-full text-zinc-400 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <h3 className="text-2xl font-black text-zinc-900 mb-1 leading-tight">
                {preFetchedAvailable ? 'Screens Ready' : 'Paste Figma Link'}
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed">
                {preFetchedAvailable
                  ? 'Pre-fetched screens are loaded and ready for review.'
                  : 'Drop a link to a Figma page or frame. We\'ll auto-discover all screens for your characters to review.'}
              </p>
            </div>

            {/* Content */}
            <div className="px-8 pb-6 flex-1 overflow-y-auto">
              {/* Pre-fetched banner */}
              {preFetchedAvailable && (
                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold text-emerald-700 leading-tight">
                      {discoveredScreens?.length} screens pre-fetched
                    </p>
                    {preFetchedUrl && (
                      <p className="text-[10px] text-emerald-600/70 mt-0.5 font-mono truncate max-w-[320px]">
                        {preFetchedUrl}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* URL Input — only show if no pre-fetched data, or user wants to override */}
              {!preFetchedAvailable && (
                <div className="mb-4">
                  <label className="block text-[10px] font-black uppercase tracking-[0.15em] text-zinc-400 mb-2">
                    Figma Page URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => { setUrl(e.target.value); setError(null); setDiscoveredScreens(null); }}
                      placeholder="https://www.figma.com/design/..."
                      className="flex-1 bg-zinc-50 border border-zinc-200 rounded-2xl px-4 py-3 text-sm text-zinc-900 font-mono placeholder:text-zinc-300 placeholder:font-sans focus:outline-none focus:border-violet-300 transition-colors"
                      onKeyDown={(e) => e.key === 'Enter' && handleDiscover()}
                    />
                    <button
                      onClick={handleDiscover}
                      disabled={!url.trim() || loading}
                      className="px-5 py-3 bg-violet-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-violet-700 transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 flex items-center gap-2"
                    >
                      {loading ? <Loader2 size={14} className="animate-spin" /> : <Layout size={14} />}
                      {loading ? 'Loading' : 'Discover'}
                    </button>
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-2">
                  <AlertTriangle size={14} className="text-red-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] font-medium text-red-600 leading-tight">{error}</p>
                </div>
              )}

              {/* Discovered screens preview */}
              {discoveredScreens && discoveredScreens.length > 0 && (
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.15em] text-zinc-400 mb-3">
                    {discoveredScreens.length} Screen{discoveredScreens.length !== 1 ? 's' : ''} Found
                  </p>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {discoveredScreens.slice(0, 9).map((screen) => (
                      <div
                        key={screen.id}
                        className="relative bg-zinc-50 rounded-xl border border-zinc-100 overflow-hidden aspect-[3/4]"
                      >
                        {(screen.imageBase64 || screen.imageUrl) && (
                          <img
                            src={screen.imageBase64
                              ? `data:image/png;base64,${screen.imageBase64}`
                              : screen.imageUrl}
                            alt={screen.name}
                            className="w-full h-full object-cover object-top"
                          />
                        )}
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                          <p className="text-[9px] font-bold text-white truncate">{screen.name}</p>
                          <p className="text-[8px] text-white/60">{screen.width}x{screen.height}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {discoveredScreens.length > 9 && (
                    <p className="text-[10px] text-zinc-400 font-medium text-center mb-2">
                      +{discoveredScreens.length - 9} more screens
                    </p>
                  )}
                </div>
              )}

              {/* Option to use a different Figma file when pre-fetched is available */}
              {preFetchedAvailable && (
                <button
                  onClick={() => { setPreFetchedAvailable(false); setDiscoveredScreens(null); }}
                  className="text-[10px] font-bold text-violet-500 hover:text-violet-700 transition-colors cursor-pointer"
                >
                  Use a different Figma file instead →
                </button>
              )}
            </div>

            {/* Footer */}
            <div className="px-8 pb-8 shrink-0 border-t border-zinc-100 pt-5">
              <button
                onClick={handleStart}
                disabled={!discoveredScreens || discoveredScreens.length === 0}
                className="w-full py-4 bg-violet-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Figma size={14} />
                Start Review ({discoveredScreens?.length || 0} screens)
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default FigmaLinkModal;
