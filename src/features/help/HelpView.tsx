import React from 'react';
import { HelpCircle, ShieldCheck, Volume2 } from 'lucide-react';

export const HelpView: React.FC = () => (
  <div className="space-y-5 max-w-3xl">
    <div>
      <h2 className="font-display text-xl font-bold text-[#0F3D2E]">Help & Support</h2>
      <p className="text-xs text-[#4B635B]">
        How SafeRoute AI calculates accessible walking paths and protects community trust.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F3D2E]">
          <ShieldCheck className="w-4 h-4 text-[#157A54]" />
          <span>How SafeRoute Scoring Works</span>
        </div>
        <p className="text-xs text-[#4B635B] leading-relaxed">
          Every route is evaluated across 11 accessibility factors weighted for your active mobility profile — including step-free continuity, curb ramps, maximum slope, surface smoothness, crossing signals, lighting, and nearby hazard reports decayed exponentially over time.
        </p>
      </section>

      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F3D2E]">
          <Volume2 className="w-4 h-4 text-[#0D9488]" />
          <span>Voice & Text Fallbacks</span>
        </div>
        <p className="text-xs text-[#4B635B] leading-relaxed">
          Voice hazard reporting uses your browser&apos;s Web Speech API with an always-available text box fallback. Hazard classification uses Gemini AI when configured, or a transparent rule-based keyword parser offline.
        </p>
      </section>
    </div>

    <section className="rounded-2xl bg-white border border-[#E2DDD5] p-5 space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-[#0F3D2E]">
        <HelpCircle className="w-4 h-4 text-[#157A54]" />
        <span>Frequently Asked Questions</span>
      </div>
      <dl className="space-y-3 text-xs">
        <div>
          <dt className="font-bold text-[#0F3D2E]">Why is the shortest route not always recommended?</dt>
          <dd className="text-[#4B635B] mt-0.5">
            Because getting there safely matters more than getting there first. A slightly longer route with smooth pavements, wide curb cuts, and signalized crossings protects wheelchair users, older adults, and walkers recovering from injury.
          </dd>
        </div>
        <div>
          <dt className="font-bold text-[#0F3D2E]">What does &ldquo;Unverified report&rdquo; mean?</dt>
          <dd className="text-[#4B635B] mt-0.5">
            Newly submitted reports carry reduced scoring weight until confirmed by additional community members. Confirming or disputing a report updates route scores immediately.
          </dd>
        </div>
        <div>
          <dt className="font-bold text-[#0F3D2E]">Notice for Visually Impaired Pedestrians</dt>
          <dd className="text-[#4B635B] mt-0.5">
            SafeRoute AI highlights routes that are more suitable based on available data and displays a coverage percentage. Always verify live traffic and tactile cues at street crossings.
          </dd>
        </div>
      </dl>
    </section>
  </div>
);
