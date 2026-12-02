import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Home, Mic, Star } from 'lucide-react';
import type { JourneyFeedback, PlacePoint, ScoredRoute } from '../../types';

interface JourneyCompleteScreenProps {
  route: ScoredRoute;
  start: PlacePoint;
  destination: PlacePoint;
  onSubmitFeedback: (feedback: JourneyFeedback) => void;
  onSkipToDashboard: () => void;
}

export const JourneyCompleteScreen: React.FC<JourneyCompleteScreenProps> = ({
  route,
  start,
  destination,
  onSubmitFeedback,
  onSkipToDashboard,
}) => {
  const [rating, setRating] = useState(5);
  const [comfortable, setComfortable] = useState<boolean | undefined>(true);
  const [accessibilityAccurate, setAccessibilityAccurate] = useState<boolean | undefined>(true);
  const [unexpectedObstacles, setUnexpectedObstacles] = useState<boolean | undefined>(false);
  const [wouldRecommend, setWouldRecommend] = useState<boolean | undefined>(true);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleVoiceComment = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        start: () => void;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      };
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.onresult = (e) => {
        const spoken = e.results?.[0]?.[0]?.transcript ?? '';
        setComment((prev) => (prev ? `${prev} ${spoken}` : spoken));
      };
      rec.start();
    } catch {
      // fallback: user types comment
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitFeedback({
      rating,
      comfortable,
      accessibilityAccurate,
      unexpectedObstacles,
      wouldRecommend,
      comment: comment.trim() || undefined,
      submittedAt: new Date().toISOString(),
    });
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4 py-8">
      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl rounded-3xl bg-white border border-[#E2DDD5] shadow-lg p-6 sm:p-8 space-y-6"
      >
        {submitted ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 rounded-full bg-[#ECFDF5] text-[#157A54] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0F3D2E]">
              Thank you, Explorer!
            </h1>
            <p className="text-sm text-[#4B635B] max-w-md mx-auto">
              Your journey was saved to History and your accuracy feedback updated SafeRoute&apos;s route confidence for future walkers.
            </p>
            <button
              type="button"
              onClick={onSkipToDashboard}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#157A54]"
            >
              <Home className="w-4 h-4" />
              <span>Return to Dashboard</span>
            </button>
          </div>
        ) : (
          <>
            <div className="text-center space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3D2E] text-balance">
                You made it, Explorer! 🎉 Another journey completed. Together, we&apos;re making every step safer.
              </h1>
              <p className="text-xs text-[#4B635B]">
                {start.name} → {destination.name} · {route.candidate.label} ({route.candidate.metrics.durationMinutes} min)
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Five-star rating */}
              <div className="text-center">
                <div className="text-sm font-semibold text-[#0F3D2E] mb-2">
                  How was your journey?
                </div>
                <div className="inline-flex items-center gap-1.5" role="group" aria-label="Journey star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                      aria-pressed={rating >= star}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#ECFDF5] transition-colors"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          rating >= star
                            ? 'text-[#EAB308] fill-[#EAB308]'
                            : 'text-[#E2DDD5]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional accuracy questions */}
              <div className="space-y-3 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] p-4">
                <YesNoRow
                  label="Did this route feel comfortable?"
                  value={comfortable}
                  onChange={setComfortable}
                />
                <YesNoRow
                  label="Was the accessibility info accurate?"
                  value={accessibilityAccurate}
                  onChange={setAccessibilityAccurate}
                />
                <YesNoRow
                  label="Did you run into unexpected obstacles?"
                  value={unexpectedObstacles}
                  onChange={setUnexpectedObstacles}
                />
                <YesNoRow
                  label="Would you recommend this route?"
                  value={wouldRecommend}
                  onChange={setWouldRecommend}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="journey-feedback-text" className="text-xs font-semibold text-[#0F3D2E]">
                    Optional notes (voice or text)
                  </label>
                  <button
                    type="button"
                    onClick={handleVoiceComment}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#0D9488] hover:bg-[#ECFDF5] inline-flex items-center gap-1"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Dictate</span>
                  </button>
                </div>
                <textarea
                  id="journey-feedback-text"
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share curb cut quality, crossing wait times, or helpful tips..."
                  className="w-full rounded-xl border border-[#E2DDD5] bg-white p-3 text-sm text-[#112A22]"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onSkipToDashboard}
                  className="min-h-[48px] px-4 rounded-xl border border-[#E2DDD5] bg-white text-sm font-semibold text-[#4B635B] hover:text-[#0F3D2E]"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold hover:bg-[#157A54] transition-colors"
                >
                  Share My Feedback
                </button>
              </div>
            </form>
          </>
        )}
      </motion.main>
    </div>
  );
};

const YesNoRow: React.FC<{
  label: string;
  value: boolean | undefined;
  onChange: (val: boolean) => void;
}> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-xs sm:text-sm font-medium text-[#112A22]">{label}</span>
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={() => onChange(true)}
        aria-pressed={value === true}
        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
          value === true
            ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
            : 'bg-white text-[#4B635B] border-[#E2DDD5]'
        }`}
      >
        Yes
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        aria-pressed={value === false}
        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
          value === false
            ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
            : 'bg-white text-[#4B635B] border-[#E2DDD5]'
        }`}
      >
        No
      </button>
    </div>
  </div>
);
