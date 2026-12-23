import { Settings, Terminal } from 'lucide-react';
import { BrandMark } from './BrandMark';

export function SetupScreen() {
  return (
    <main className="min-h-[100dvh] flex items-center justify-center p-4 sm:p-6 bg-[#F5F6F9]">
      <section className="w-full max-w-[480px] card-surface p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <BrandMark size="lg" />
          <div className="w-11 h-11 rounded-2xl bg-[#EBF1F6] text-[#375772] flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <h1 className="text-xl font-semibold text-[#1D2939] leading-snug">
          Connect your campus API to get started
        </h1>
        <p className="mt-2 text-sm text-[#526071] leading-relaxed">
          <code className="px-1.5 py-0.5 rounded-md bg-[#EBF1F6] text-[#375772] font-mono text-[13px]">
            VITE_API_URL
          </code>{' '}
          is not configured yet. This app connects directly to your deployed Google Apps Script web
          app (<code className="font-mono text-[13px] text-[#375772]">Code.gs</code>) with no mock
          data.
        </p>

        <ol className="mt-5 space-y-3 text-sm text-[#1D2939]">
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-[#EBF1F6] text-[#375772] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
              1
            </span>
            <span className="leading-relaxed">
              Deploy <code className="font-mono text-[13px]">Code.gs</code> as a Web app (Execute
              as: <strong>Me</strong>, Access: <strong>Anyone</strong>) and copy the Web app URL.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-[#EBF1F6] text-[#375772] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
              2
            </span>
            <span className="leading-relaxed">
              For local development, copy{' '}
              <code className="font-mono text-[13px]">.env.example</code> to{' '}
              <code className="font-mono text-[13px]">.env</code> and set{' '}
              <code className="font-mono text-[13px]">VITE_API_URL</code>.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-[#EBF1F6] text-[#375772] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
              3
            </span>
            <span className="leading-relaxed">
              On Vercel, add <code className="font-mono text-[13px]">VITE_API_URL</code> under
              Project Settings &rarr; Environment Variables, then redeploy.
            </span>
          </li>
        </ol>

        <div className="mt-6 rounded-2xl bg-[#F5F6F9] p-4 flex items-start gap-3">
          <Terminal className="w-4 h-4 text-[#4A6E8C] shrink-0 mt-0.5" aria-hidden="true" />
          <pre className="text-xs font-mono text-[#375772] overflow-x-auto whitespace-pre-wrap break-all">
            VITE_API_URL="https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec"
          </pre>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 w-full min-h-[46px] rounded-2xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold transition-colors"
        >
          Reload after setting variable
        </button>
      </section>
    </main>
  );
}
