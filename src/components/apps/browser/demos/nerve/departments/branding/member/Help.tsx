"use client";
import { type ElementType, useState } from "react";
import { Award, BarChart2, BookOpen, ChevronDown, ClipboardList, Keyboard, LayoutGrid, MessageCircle } from "lucide-react";
import { useNavigate } from "../../../main/host";
import { Card, cx, type Hue, IconTile, L } from "../parts/member";

export default function Help() {
  const go = useNavigate();
  const onNavigate = (tab: string) => go(`/branding/user?tab=${tab}`);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const faqs = [
    {
      q: 'How do I submit my daily report?',
      a: 'Go to Daily Reports from the left sidebar. Fill in your work rows (type of work, specific task, time taken, and any collaborators), then choose Submit report. Reports lock once submitted.',
    },
    { q: 'Can I edit a submitted report?', a: 'No. Once submitted (locked), reports cannot be edited. Make sure all entries are correct before submitting.' },
    { q: 'When is the self-appraisal window?', a: 'From the 20th to the last day of each month you can submit your KRA self-appraisal. It can only be submitted once per month per year.' },
    { q: 'How does peer marking work?', a: 'When your admin enables peer marking, you can rate colleagues on KRA parameters. Submissions are anonymous, so no one can see who gave which score.' },
    { q: 'How do I log collaboration work?', a: 'From the Dashboard, choose "Add Log" in the Team Collaboration card. This creates an entry in today\'s draft report tagged to your colleague.' },
    {
      q: 'How do I upload designs to the gallery?',
      a: 'Go to Design Gallery from the sidebar. Click "Upload Design", fill in the title, category, and tags, then attach your image. The whole team sees it straight away, and you can delete it yourself for an hour.',
    },
    {
      q: 'What does the Work Analytics chart show?',
      a: "Your hours for each day, or for each month of the year. The highlighted bar is today, or your longest day. Choose a bar to open that day's full report.",
    },
  ];
  const shortcuts = [{ keys: 'Esc', desc: 'Close any open dialog or panel' }, { keys: 'Tab', desc: 'Move between fields and buttons' }, { keys: 'Enter', desc: 'Open the link or button you are on' }];
  const quickLinks: { icon: ElementType; title: string; desc: string; page: string; hue: Hue }[] = [
    { icon: ClipboardList, title: 'Submit Daily Report', desc: 'Log your work for today', page: 'daily-reports', hue: 'blue' },
    { icon: BarChart2, title: 'View Analytics', desc: 'See your hours & trends', page: 'analytics', hue: 'green' },
    { icon: Award, title: 'Self Appraisal', desc: 'Submit your KRA scores', page: 'self-appraisal', hue: 'violet' },
    { icon: LayoutGrid, title: 'Design Gallery', desc: 'Browse & upload designs', page: 'gallery', hue: 'amber' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-4 gap-4">
        {quickLinks.map(item => (
          <button key={item.title} type="button" onClick={() => onNavigate(item.page)} className={cx(L.card, L.cardPad, 'flex items-start gap-3 transition-colors text-left cursor-pointer')}>
            <IconTile icon={item.icon} hue={item.hue} />
            <div className="min-w-0"><p className="text-[13px] font-semibold text-(--nv-ink)">{item.title}</p><p className="text-[12px] text-(--nv-sub) mt-0.5">{item.desc}</p></div>
          </button>
        ))}
      </div>

      <Card icon={BookOpen} title="Frequently Asked Questions" padded={false}>
        <div className="divide-y divide-(--nv-border)">
          {faqs.map((faq, i) => (
            <div key={i}>
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                aria-expanded={openFaq === i}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-(--nv-canvas) transition-colors gap-4 cursor-pointer">
                <span className="text-[13px] font-semibold text-(--nv-ink)">{faq.q}</span>
                <ChevronDown className={cx('w-4 h-4 text-(--nv-faint) shrink-0 transition-transform duration-200', openFaq === i && 'rotate-180 text-(--nv-ink)')} strokeWidth={1.75} />
              </button>
              {openFaq === i && (<div className="px-4 pb-4"><p className="text-[13px] text-(--nv-sub) leading-relaxed">{faq.a}</p></div>)}
            </div>
          ))}
        </div>
      </Card>

      <Card icon={Keyboard} title="Keyboard Shortcuts">
        <div className="space-y-2.5">
          {shortcuts.map(sc => (
            <div key={sc.keys} className="flex items-center justify-between gap-3">
              <span className="text-[13px] text-(--nv-body)">{sc.desc}</span>
              <kbd className="px-2 py-1 rounded-[5px] bg-(--nv-raised) text-[11px] font-mono font-medium text-(--nv-body) border border-(--nv-border)">{sc.keys}</kbd>
            </div>
          ))}
        </div>
      </Card>

      <Card icon={MessageCircle} title="Portal Features">
        <div className="grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-3 gap-3">
          {[
            { title: 'Daily Reports', desc: 'Log work hours with type, task, time, and collaborators.' },
            { title: 'Work Analytics', desc: 'Visual charts of your weekly/monthly productivity.' },
            { title: 'Design Gallery', desc: 'Upload, browse, and vote on team design work.' },
            { title: 'KRA Appraisal', desc: 'Self-assess and peer-mark on performance parameters.' },
            { title: 'Project Tracker', desc: 'View and manage active team projects.' },
            { title: 'Team Collaboration', desc: 'Tag colleagues in your daily reports.' },
          ].map(f => (
            <div key={f.title} className="rounded-[6px] bg-(--nv-canvas) border border-(--nv-border) px-3.5 py-3">
              <p className="text-[13px] font-semibold text-(--nv-ink)">{f.title}</p>
              <p className="text-[12px] text-(--nv-sub) mt-0.5 leading-snug">{f.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className={cx(L.card, L.cardPad, 'flex items-center justify-between flex-wrap gap-3')}>
        <div>
          <p className="text-[13px] font-semibold text-(--nv-ink)">Nerve Branding Portal</p>
          <p className="text-[12px] text-(--nv-sub) mt-0.5">Riverside University Knowledge Hub · v1.0</p>
        </div>
        <div className="text-[12px] text-(--nv-sub)">Need help? <span className="font-semibold text-(--nv-ink)">branding@nerve.demo</span></div>
      </div>
    </div>
  );
}
