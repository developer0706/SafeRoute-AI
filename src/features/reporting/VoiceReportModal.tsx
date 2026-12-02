import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Mic,
  MicOff,
  Sparkles,
  X,
} from 'lucide-react';
import { InteractiveMap } from '../../components/map/InteractiveMap';
import { analyzeHazardInput, type HazardExtractionResult } from '../../lib/hazardExtractor';
import { isDuplicateReport } from '../../lib/scoringEngine';
import type {
  HazardCategory,
  HazardReport,
  HazardSeverity,
  LatLng,
  MobilityProfile,
  UserSession,
} from '../../types';

const ALL_CATEGORIES: HazardCategory[] = [
  'Broken Footpath',
  'Pothole',
  'Blocked Ramp',
  'Missing Ramp',
  'Staircase Obstruction',
  'Road Construction',
  'Unsafe Crossing',
  'Poor Lighting',
  'Waterlogging',
  'Other',
];

const SEVERITIES: HazardSeverity[] = ['low', 'medium', 'high', 'critical'];

interface VoiceReportModalProps {
  open: boolean;
  initialCoords: LatLng;
  existingReports: HazardReport[];
  session: UserSession | null;
  anonymousDefault: boolean;
  activeProfile: MobilityProfile;
  rateLimitStatus: { allowed: boolean; waitSeconds: number };
  onClose: () => void;
  onSubmitReport: (report: HazardReport) => void;
  onConfirmExistingReport: (reportId: string) => void;
}

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
};

export const VoiceReportModal: React.FC<VoiceReportModalProps> = ({
  open,
  initialCoords,
  existingReports,
  session,
  anonymousDefault,
  activeProfile,
  rateLimitStatus,
  onClose,
  onSubmitReport,
  onConfirmExistingReport,
}) => {
  const [step, setStep] = useState<'input' | 'clarify' | 'confirm' | 'edit' | 'location'>('input');
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const [coords, setCoords] = useState<LatLng>(initialCoords);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [anonymous, setAnonymous] = useState(anonymousDefault);

  const [extraction, setExtraction] = useState<HazardExtractionResult | null>(null);
  const [category, setCategory] = useState<HazardCategory>('Other');
  const [locationPhrase, setLocationPhrase] = useState('Near current location');
  const [accessibilityImpact, setAccessibilityImpact] = useState('');
  const [severity, setSeverity] = useState<HazardSeverity>('medium');
  const [clarifyingReply, setClarifyingReply] = useState('');
  const [duplicateCandidate, setDuplicateCandidate] = useState<HazardReport | null>(null);
  const [error, setError] = useState('');

  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);

  if (!open) return null;

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor })
          .webkitSpeechRecognition,
    );

  const handleToggleMic = () => {
    setError('');
    setSpeechNotice('');

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      setSpeechNotice('Voice recognition is unavailable in this browser. Type your hazard description below.');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript ?? '';
        setTranscript((prev) => (prev ? `${prev} ${spoken}`.trim() : spoken));
      };
      rec.onerror = (event) => {
        setListening(false);
        setSpeechNotice(
          event.error === 'not-allowed'
            ? 'Microphone permission was denied — please type your report below.'
            : 'Could not capture audio clearly — please use the text box below.',
        );
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setSpeechNotice('Voice recognition could not start — please type your report below.');
    }
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setSpeechNotice('GPS unavailable — using current map pin.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSpeechNotice('Updated coordinates from GPS.');
      },
      () => {
        setSpeechNotice('GPS permission denied — tap "Change Location" to pin on the map.');
      },
      { timeout: 4000 },
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setError('Please choose an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const runAnalysis = async (inputText: string) => {
    setError('');
    if (!inputText.trim()) {
      setError('Please speak or type what hazard you noticed.');
      return;
    }
    if (!rateLimitStatus.allowed) {
      setError(`Rate limit reached. Please wait ${rateLimitStatus.waitSeconds}s before submitting another report.`);
      return;
    }

    setAnalyzing(true);
    const result = await analyzeHazardInput(inputText);
    setAnalyzing(false);

    setExtraction(result);
    setCategory(result.category);
    setLocationPhrase(result.locationPhrase);
    setAccessibilityImpact(result.accessibilityImpact);
    setSeverity(result.estimatedSeverity);

    const dup = isDuplicateReport(
      { category: result.category, coordinates: coords },
      existingReports,
    );
    setDuplicateCandidate(dup);

    if (result.confidence < 0.55 && result.clarifyingQuestion) {
      setStep('clarify');
    } else {
      setStep('confirm');
    }
  };

  const handleClarifyContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    const combined = `${transcript.trim()} ${clarifyingReply.trim()}`.trim();
    setTranscript(combined);
    await runAnalysis(combined);
  };

  const handleConfirmSubmit = () => {
    if (!rateLimitStatus.allowed) {
      setError(`Rate limit reached. Wait ${rateLimitStatus.waitSeconds}s before submitting.`);
      return;
    }

    const userId = session?.id ?? 'demo-explorer';
    const report: HazardReport = {
      id: `rep-${Date.now()}`,
      category,
      coordinates: coords,
      locationPhrase: locationPhrase.trim() || 'Near current location',
      description: transcript.trim(),
      accessibilityImpact:
        accessibilityImpact.trim() || 'May impede safe pedestrian passage.',
      photoDataUrl,
      timestamp: new Date().toISOString(),
      reporterId: userId,
      reporterName: anonymous ? 'Anonymous Explorer' : session?.name || 'Explorer',
      anonymous,
      severity,
      severitySource:
        extraction?.source === 'gemini' ? 'AI estimate' : 'Rule-based estimate',
      status: 'Submitted',
      confirmations: 1,
      disputes: 0,
      votedUserIds: [userId],
      affectedProfiles: [activeProfile, 'General Pedestrian'],
      isDemo: false,
    };

    onSubmitReport(report);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center bg-[#0F3D2E]/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-report-title"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FAF8F5] border border-[#E2DDD5] shadow-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="voice-report-title" className="font-display text-xl font-bold text-[#0F3D2E]">
              See something unsafe? Just tell us!
            </h2>
            <p className="text-xs text-[#4B635B] mt-0.5">
              Speak naturally. We&apos;ll take care of the details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hazard reporting modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white border border-[#E2DDD5] text-[#0F3D2E] hover:bg-[#ECFDF5]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        {step === 'input' && (
          <div className="space-y-4">
            {/* Large accessible microphone button */}
            <div className="flex flex-col items-center justify-center py-3 rounded-2xl bg-white border border-[#E2DDD5]">
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={listening ? 'Stop voice recording' : 'Start voice hazard report'}
                className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
                  listening
                    ? 'bg-[#EA580C] text-white ring-4 ring-orange-200'
                    : 'bg-[#0F3D2E] text-white hover:bg-[#157A54]'
                }`}
              >
                {listening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
              </button>
              <span className="text-xs font-semibold text-[#0F3D2E] mt-2.5">
                {listening
                  ? 'Listening... tap to stop'
                  : speechSupported
                    ? 'Tap microphone to speak'
                    : 'Voice unsupported — type below'}
              </span>
              {speechNotice && (
                <p className="text-xs text-[#B45309] mt-1 px-4 text-center">{speechNotice}</p>
              )}
            </div>

            {/* Always-available text input fallback */}
            <div>
              <label htmlFor="hazard-transcript" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                Describe the hazard (voice transcript or text input)
              </label>
              <textarea
                id="hazard-transcript"
                rows={3}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Example: Blocked ramp near 14th Cross, Kumaraswamy Layout — delivery crates blocking wheelchair access."
                className="w-full rounded-xl border border-[#E2DDD5] bg-white p-3 text-sm text-[#112A22] focus:border-[#157A54]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseGps}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2DDD5] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5]"
              >
                <LocateFixed className="w-4 h-4 text-[#2563EB]" />
                <span>Attach GPS</span>
              </button>

              <button
                type="button"
                onClick={() => setStep('location')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2DDD5] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5]"
              >
                <MapPin className="w-4 h-4 text-[#157A54]" />
                <span>Pin on Map</span>
              </button>

              <label className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E2DDD5] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5] cursor-pointer">
                <Camera className="w-4 h-4 text-[#0D9488]" />
                <span>{photoDataUrl ? 'Photo Attached' : 'Add Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#112A22] cursor-pointer min-h-[40px]">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="w-4 h-4 accent-[#0F3D2E]"
              />
              <span>Submit anonymously (hide my name from community feed)</span>
            </label>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-4 rounded-xl border border-[#E2DDD5] bg-white text-sm font-semibold text-[#4B635B] hover:text-[#0F3D2E]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => runAnalysis(transcript)}
                className="flex-1 min-h-[46px] px-5 rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#157A54] disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{analyzing ? 'Extracting details...' : 'Review Report Details'}</span>
              </button>
            </div>
          </div>
        )}

        {step === 'clarify' && extraction && (
          <form onSubmit={handleClarifyContinue} className="rounded-2xl bg-white border border-[#E2DDD5] p-4 space-y-3">
            <div className="text-sm font-bold text-[#0F3D2E]">Quick clarifying question</div>
            <p className="text-xs text-[#4B635B]">{extraction.clarifyingQuestion}</p>
            <input
              type="text"
              value={clarifyingReply}
              onChange={(e) => setClarifyingReply(e.target.value)}
              placeholder="e.g. Sidewalk tiles are cracked near 5th Main Rd, Kumaraswamy Layout"
              className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] px-3 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('confirm')}
                className="min-h-[44px] px-4 rounded-xl border border-[#E2DDD5] text-xs font-semibold text-[#4B635B]"
              >
                Skip & Review
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold"
              >
                Update Details
              </button>
            </div>
          </form>
        )}

        {step === 'location' && (
          <div className="space-y-3">
            <InteractiveMap
              center={coords}
              zoom={16}
              userLocation={coords}
              pickMode
              onMapPick={(picked) => {
                setCoords(picked);
                setLocationPhrase(`Pinned (${picked.lat.toFixed(4)}, ${picked.lng.toFixed(4)})`);
              }}
              className="h-64 w-full"
              testId="report-location-map"
            />
            <div className="text-xs text-[#4B635B] font-mono-tabular">
              Selected coordinates: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </div>
            <button
              type="button"
              onClick={() => setStep(extraction ? 'confirm' : 'input')}
              className="w-full min-h-[46px] rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold"
            >
              Use Selected Location
            </button>
          </div>
        )}

        {(step === 'confirm' || step === 'edit') && (
          <div className="space-y-4">
            {extraction?.fallbackReason && (
              <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2 text-xs text-[#0F3D2E]">
                Gemini API unavailable ({extraction.fallbackReason}) — used local rule-based keyword parser.
              </div>
            )}

            {duplicateCandidate && (
              <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-2">
                <div className="flex items-start gap-2 text-xs font-bold text-[#9A3412]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    A similar {duplicateCandidate.category} report already exists nearby ({duplicateCandidate.locationPhrase}).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onConfirmExistingReport(duplicateCandidate.id);
                    onClose();
                  }}
                  className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:bg-[#C2410C]"
                >
                  Confirm existing report instead
                </button>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-[#E2DDD5] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#0F3D2E]">
                  Here&apos;s what we understood!
                </h3>
                <span className="text-[11px] font-semibold text-[#0D9488]">
                  {extraction?.source === 'gemini' ? 'AI estimate' : 'Rule-based estimate'}
                </span>
              </div>

              {step === 'confirm' ? (
                <dl className="space-y-2.5 text-sm">
                  <div>
                    <dt className="text-xs font-semibold text-[#4B635B]">Hazard Category</dt>
                    <dd className="font-bold text-[#0F3D2E]">{category}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#4B635B]">Location</dt>
                    <dd className="text-[#112A22]">
                      {locationPhrase}{' '}
                      <span className="text-xs font-mono-tabular text-[#4B635B]">
                        ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#4B635B]">Accessibility Impact</dt>
                    <dd className="text-[#112A22]">{accessibilityImpact}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#4B635B]">
                      Severity ({extraction?.source === 'gemini' ? 'AI estimate' : 'Rule-based estimate'})
                    </dt>
                    <dd className="font-bold capitalize text-[#EA580C]">{severity}</dd>
                  </div>
                </dl>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="edit-cat" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                      Hazard Category
                    </label>
                    <select
                      id="edit-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as HazardCategory)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3 text-sm"
                    >
                      {ALL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-loc" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                      Location Phrase
                    </label>
                    <input
                      id="edit-loc"
                      type="text"
                      value={locationPhrase}
                      onChange={(e) => setLocationPhrase(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-impact" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                      Accessibility Impact
                    </label>
                    <input
                      id="edit-impact"
                      type="text"
                      value={accessibilityImpact}
                      onChange={(e) => setAccessibilityImpact(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-sev" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                      Severity Estimate
                    </label>
                    <select
                      id="edit-sev"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as HazardSeverity)}
                      className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3 text-sm capitalize"
                    >
                      {SEVERITIES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleConfirmSubmit}
                className="col-span-2 sm:col-span-2 min-h-[48px] px-4 rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#157A54]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Report</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(step === 'edit' ? 'confirm' : 'edit')}
                className="min-h-[48px] px-3 rounded-xl border border-[#E2DDD5] bg-white text-xs font-semibold text-[#0F3D2E] hover:bg-[#ECFDF5]"
              >
                {step === 'edit' ? 'Done Editing' : 'Edit Details'}
              </button>
              <button
                type="button"
                onClick={() => setStep('location')}
                className="min-h-[48px] px-3 rounded-xl border border-[#E2DDD5] bg-white text-xs font-semibold text-[#0F3D2E] hover:bg-[#ECFDF5]"
              >
                Change Location
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[40px] text-xs font-semibold text-[#4B635B] hover:text-[#0F3D2E]"
            >
              Cancel without submitting
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
